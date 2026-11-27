#!/usr/bin/env node
/* test-sitemap.mjs -- the red of scripts/build-sitemap.mjs.
   (2026-11-27, PND-063)

   The sitemap generator had no behaviour tests, and the acceptance of
   PND-063 asked for a lock over the decision it executes: the nine
   complete translations of the normative text are INDEXED, as a
   reciprocal hreflang cluster with the English.

   Two of the cases below are about the generator's old guards (a
   named file that does not exist, a duplicate URL) and the rest are
   about the cluster, where the failure mode is nasty: a cluster that
   is not reciprocal, or that has two members in one language, is not
   half-honoured by a search engine -- it is ignored whole, silently.
   That is the same shape as every defect this repository keeps
   finding in its own locks, so it gets a lock.

   The last case is the regression for the premise that went false:
   the published map must never again tell a reader that the
   translations are partial.

   The sandbox is built from the generator's own PAGES list, so a page
   added to the sitemap tomorrow is stubbed here automatically and
   this suite does not become a second list to maintain.            */

import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GEN = 'scripts/build-sitemap.mjs';

let passed = 0;
const failures = [];

console.log('sitemap generator -- behaviour\n');

if (!existsSync(join(ROOT, GEN))) {
  console.log('FAILED   ' + GEN + ' does not exist');
  process.exit(1);
}

const SRC = readFileSync(join(ROOT, GEN), 'utf8');

/** Every path the generator declares, read from the generator. */
function declaredPaths() {
  const block = SRC.slice(SRC.indexOf('const PAGES = ['), SRC.indexOf('\n];'));
  return [...block.matchAll(/\['[a-z0-9]+',\s*'([^']*)'/g)].map((m) => m[1]);
}

/** The cluster, read from the generator too. */
function clusterPaths() {
  const block = SRC.slice(SRC.indexOf('const CLUSTER = ['), SRC.indexOf('];', SRC.indexOf('const CLUSTER = [')));
  return [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

const PATHS = declaredPaths();
const CLUSTER = clusterPaths();
const LANG_OF = {
  'SPEC.html': 'en', 'i18n/ar/SPEC.html': 'ar', 'i18n/de/SPEC.html': 'de',
  'i18n/es/SPEC.html': 'es', 'i18n/fr/SPEC.html': 'fr', 'i18n/hi/SPEC.html': 'hi',
  'i18n/it/SPEC.html': 'it', 'i18n/ja/SPEC.html': 'ja', 'i18n/pt/SPEC.html': 'pt',
  'i18n/zh/SPEC.html': 'zh',
};

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-sitemap-'));
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  copyFileSync(join(ROOT, GEN), join(dir, GEN));
  for (const p of PATHS) {
    const rel = p === '' ? 'index.html' : p;
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    const lang = LANG_OF[rel];
    writeFileSync(join(dir, rel),
      lang ? '<!doctype html><html lang="' + lang + '"><title>stub</title></html>' : 'stub',
      'utf8');
  }
  /* a cluster member that is not in PAGES still has to exist */
  for (const p of CLUSTER) {
    if (PATHS.includes(p)) continue;
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p),
      '<!doctype html><html lang="' + (LANG_OF[p] || 'xx') + '"><title>stub</title></html>', 'utf8');
  }
  /* The COMMITTED artefact, seeded: since 2026-11-27 --check compares
     the generator against the sitemap.xml on disk, so a sandbox
     without one is not a clean tree -- it is the tree where nobody
     ever ran the generator, which is its own case below. */
  spawnSync(process.execPath, [join(dir, GEN)], { encoding: 'utf8', cwd: dir });
  return dir;
}

function run(dir, args = []) {
  const r = spawnSync(process.execPath, [join(dir, GEN), ...args], { encoding: 'utf8', cwd: dir });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patch(dir, file, from, to) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) < 0) throw new Error('mutation anchor gone from ' + file + ': ' + String(from).slice(0, 60));
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function red(label, mutate, names) {
  const dir = sandbox();
  try {
    mutate(dir);
    const { code, out } = run(dir, ['--check']);
    if (code === 0) {
      failures.push(label + ': the generator EMITTED. A guard that does not refuse is not a guard.');
      console.log('FAILED   ' + label + ' -- passed');
      return;
    }
    const missing = names.filter((n) => out.indexOf(n) < 0);
    if (missing.length) {
      failures.push(label + ': refused without naming ' + missing.join(' / '));
      console.log('FAILED   ' + label + ' -- refused without naming ' + missing.join(' / '));
      return;
    }
    passed++;
    console.log('ok       ' + label);
  } catch (e) {
    failures.push(label + ': ' + e.message);
    console.log('FAILED   ' + label + ' -- ' + e.message);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* -- 0. the control ------------------------------------------------ */
{
  const dir = sandbox();
  const { code, out } = run(dir, ['--check']);
  if (code !== 0) {
    failures.push('control: a stub tree of the declared pages is RED (' + out.trim().split('\n').pop() + ')');
    console.log('FAILED   control -- stub tree is red');
  } else if (out.indexOf('10 in the hreflang cluster') < 0) {
    failures.push('control: the check does not report the cluster it built (' + out.trim() + ')');
    console.log('FAILED   control -- cluster not reported');
  } else {
    passed++;
    console.log('ok       control: the declared tree emits, and the check names the cluster');
  }
  rmSync(dir, { recursive: true, force: true });
}

/* -- 1. the guards that already existed ---------------------------- */
red('an indexed page is gone from disk',
  (d) => rmSync(join(d, 'SECURITY.html')),
  ['refusing to emit', 'SECURITY.html', 'do not exist']);

red('two entries resolve to the same URL',
  (d) => patch(d, GEN, "['site', 'SECURITY.html', 'monthly', '0.5'],",
    "['site', 'SECURITY.html', 'monthly', '0.5'],\n  ['site', 'SECURITY.html', 'monthly', '0.4'],"),
  ['refusing to emit', 'duplicate']);

/* -- 2. the cluster, which is the decision of PND-063 -------------- */
red('a cluster member does not exist',
  (d) => rmSync(join(d, 'i18n/ja/SPEC.html')),
  ['refusing to emit', 'i18n/ja/SPEC.html']);

red('a cluster member declares no language',
  (d) => writeFileSync(join(d, 'i18n/de/SPEC.html'), '<!doctype html><html><title>no lang</title></html>', 'utf8'),
  ['refusing to emit', 'i18n/de/SPEC.html', 'declares no <html lang>']);

red('two cluster members declare the same language',
  (d) => writeFileSync(join(d, 'i18n/pt/SPEC.html'),
    '<!doctype html><html lang="es"><title>stub</title></html>', 'utf8'),
  ['refusing to emit', 'i18n/pt/SPEC.html', 'ignored whole']);

/* -- 3. what the emitted map has to SAY ---------------------------- */
{
  const label = 'the emitted cluster is reciprocal, and the English is the x-default';
  const dir = sandbox();
  try {
    const { code } = run(dir);
    const xml = code === 0 ? readFileSync(join(dir, 'sitemap.xml'), 'utf8') : '';
    const urls = xml.split('<url>').slice(1);
    const members = urls.filter((u) => CLUSTER.some((c) => u.includes('<loc>') && u.includes('/' + c + '<') || u.includes('nac-spec/' + c + '<')));
    const bad = [];
    for (const u of members) {
      for (const c of CLUSTER) {
        if (!u.includes('href="https://yujin.app/nac-spec/' + c + '"')) bad.push('a member does not name ' + c);
      }
      if (!u.includes('hreflang="x-default" href="https://yujin.app/nac-spec/SPEC.html"')) {
        bad.push('a member does not declare the English as x-default');
      }
    }
    if (code !== 0) {
      failures.push(label + ': the generator refused the control tree');
      console.log('FAILED   ' + label + ' -- generator refused');
    } else if (members.length !== CLUSTER.length) {
      failures.push(label + ': found ' + members.length + ' cluster entries, expected ' + CLUSTER.length);
      console.log('FAILED   ' + label + ' -- ' + members.length + ' of ' + CLUSTER.length + ' entries');
    } else if (bad.length) {
      failures.push(label + ': ' + [...new Set(bad)].join('; '));
      console.log('FAILED   ' + label + ' -- ' + [...new Set(bad)][0]);
    } else {
      passed++;
      console.log('ok       ' + label + ' (' + members.length + ' entries x ' + (CLUSTER.length + 1) + ' links)');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

{
  /* THE REGRESSION OF PND-063. The published map carried, for a month,
     a premise that completing the translations had made false. */
  const label = 'the published map no longer says the translations are partial';
  const dir = sandbox();
  try {
    run(dir);
    const xml = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
    const liar = /remain partial|not indexed|30-38/.test(xml);
    if (liar) {
      failures.push(label + ': the emitted map still carries the premise of PND-063');
      console.log('FAILED   ' + label);
    } else if (!/hreflang cluster/.test(xml)) {
      failures.push(label + ': the emitted map does not say what it now does with them');
      console.log('FAILED   ' + label + ' -- the map does not declare the cluster');
    } else {
      passed++;
      console.log('ok       ' + label);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* -- 4. the COMMITTED artefact, which --check could not see before -- */
red('the committed map is missing a url the generator declares',
  (d) => {
    const p = join(d, 'sitemap.xml');
    const xml = readFileSync(p, 'utf8');
    /* drop one <url> block: the shape of "somebody added a page and
       never regenerated the map". */
    const i = xml.indexOf('<url>', xml.indexOf('SECURITY.html') - 200);
    const j = xml.indexOf('</url>', i) + '</url>'.length;
    writeFileSync(p, xml.slice(0, i) + xml.slice(j), 'utf8');
  },
  ['refusing', 'disagrees with this generator', 'NOT in the file']);

red('the committed map carries a url the generator does not declare',
  (d) => {
    const p = join(d, 'sitemap.xml');
    const xml = readFileSync(p, 'utf8');
    writeFileSync(p, xml.replace('</urlset>',
      '  <url><loc>https://yujin.app/nac-spec/ghost.html</loc></url>\n</urlset>'), 'utf8');
  },
  ['refusing', 'ghost.html', 'NOT declared here']);

red('nobody ever wrote the map',
  (d) => rmSync(join(d, 'sitemap.xml')),
  ['refusing', 'does not exist on disk']);

red('the committed cluster is not reciprocal any more',
  (d) => {
    const p = join(d, 'sitemap.xml');
    const xml = readFileSync(p, 'utf8');
    /* one alternate link removed: a crawler ignores the whole
       cluster for that, and in silence. */
    const i = xml.indexOf('<xhtml:link ');
    const j = xml.indexOf('\n', i) + 1;
    writeFileSync(p, xml.slice(0, i) + xml.slice(j), 'utf8');
  },
  ['refusing', 'hreflang link', 'ignored whole']);

/* -- summary -------------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log('sitemap generator: ' + passed + ' passed, ' + failures.length + ' FAILED');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('sitemap generator: ' + passed + ' behaviours verified (9 refusals, 2 assertions on what it emits, 1 control)');
