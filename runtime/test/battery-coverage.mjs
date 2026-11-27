/**
 * battery-coverage.mjs -- refuse a test directory with a suite in it
 * that the battery does not run.
 *
 * WHY IT EXISTS. Measured 2026-11-24: test/ held 20 suites and the
 * `test` script named 15. The five it did not name --
 * stage1-audio, stage3-backend, stage4-calls, stage6-ack,
 * stage6b-longtail -- were 96 assertions that nothing executed, and
 * they were the only coverage in the project of half a dozen verbs.
 * Run by hand that day, four of them passed and one could not start at
 * all, which is the whole problem: nobody knew either way.
 *
 * The risk is not the missing coverage, it is the SHAPE of it. An
 * unnamed suite looks like dead code. Someone tidying up deletes it,
 * the battery stays green, and the verbs it covered have no witness
 * left. That is a one-way door, so the gate goes here rather than in
 * anyone's memory.
 *
 * It also checks the reverse: a suite the battery names that no longer
 * exists would make `npm test` die on a missing file halfway through,
 * with the suites behind it never running -- which is exactly how the
 * demos/ dependency used to take fourteen suites down with it.
 *
 * A suite can legitimately sit out, but it has to SAY SO here, in
 * writing, with a reason. The empty map below is the honest state
 * today: nothing is excluded.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const PKG_DIR   = path.resolve(__dirname, '..');

/* Suites deliberately left out of `npm test`, each with the reason it
   is out. A name in here is a decision on the record, not an
   oversight. Keep it empty if you can. */
const EXCLUDED = {
  // 'example.mjs': 'why this one does not belong in the battery',
};

/* Scripts in package.json that CANNOT run from the published tarball,
   each with the reason -- and the reason is read, not decoration.

   This is TF-C03 / TF-C04 made checkable. The package publishes
   `dist/` and six documents; it does not publish build.mjs, test/, or
   the repository's scripts/ directory. So four of its scripts only
   work from a checkout:

     build, test        reach ./build.mjs and ./test/
     prepublishOnly     reaches ../scripts/check-version-coherence.mjs
     postpublish        reaches ../scripts/verify-npm-publication.mjs

   None of that is a defect in itself -- a dist-only tarball is the
   normal shape and rebuilding needs the sources. The defect was that
   NOTHING SAID SO, so a consumer who ran `npm run build` inside
   node_modules learned it from a module-not-found stack, and a reader
   of the two lifecycle hooks could reasonably think publishing from an
   installed copy would work.

   What this list buys: a NEW script that quietly reaches outside the
   published file set now has to be declared here, in writing, instead
   of becoming a fifth surprise. The contract is stated for humans in
   runtime/README.md, under "What the tarball contains". */
const REPO_ONLY_SCRIPTS = {
  build:
    'reaches ./build.mjs, and the build also reads ../js/nac.js, ../SPEC.md and ../scripts/; none of them are published, because the tarball ships the BUILT artefacts rather than the means to rebuild them',
  test:
    'reaches ./test/, which is not in files[]: the battery runs from a checkout of this repository, not from an install',
  prepublishOnly:
    'reaches ../scripts/check-version-coherence.mjs; it only ever runs on `npm publish`, which only happens from the repository, so it is correct where it runs and impossible anywhere else',
  postpublish:
    'reaches ../scripts/verify-npm-publication.mjs, for the same reason: it is the publisher side of the delivery contract and the publisher is always in the repository',
};

/* Whole FAMILIES of scripts that share one reason. The 22 per-suite
   shortcuts (test:smoke, test:stage1, ...) all reach ./test/ for
   exactly the reason `test` does, and 22 copies of one sentence is not
   a declaration, it is noise that nobody re-reads. */
const REPO_ONLY_PREFIXES = {
  'test:':
    'every per-suite shortcut reaches ./test/, which is not in files[], for the same reason the `test` script does: the battery runs from a checkout, not from an install',
};

/* The file patterns package.json declares as published, as a predicate.
   A script is "self-contained" when every local path it names resolves
   inside that set. */
function publishedPrefixes(pkg) {
  return (pkg.files || []).map((f) => f.replace(/\/+$/, ''));
}
function reachesOutside(cmd, prefixes) {
  const paths = [...cmd.matchAll(/(?:^|\s)(\.{1,2}\/[^\s"']+)/g)].map((m) => m[1]);
  const outside = [];
  for (const raw of paths) {
    if (raw.startsWith('../')) { outside.push(raw); continue; }
    const rel = raw.replace(/^\.\//, '');
    if (!prefixes.some((p) => rel === p || rel.indexOf(p + '/') === 0)) outside.push(raw);
  }
  return outside;
}

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

const pkg = JSON.parse(fs.readFileSync(path.join(PKG_DIR, 'package.json'), 'utf8'));
const testScript = pkg.scripts && pkg.scripts.test ? pkg.scripts.test : '';

/* What the battery runs, read out of the script rather than assumed. */
const named = [...testScript.matchAll(/\.\/test\/([A-Za-z0-9._-]+\.mjs)/g)].map((m) => m[1]);
/* What is on disk. Directories (fixtures/) are not suites. */
const onDisk = fs.readdirSync(__dirname, { withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.mjs'))
  .map((e) => e.name)
  .sort();

console.log('battery coverage -- ' + onDisk.length + ' suite(s) on disk, '
  + named.length + ' named by `npm test`');

const orphans = onDisk.filter((f) => named.indexOf(f) < 0 && !(f in EXCLUDED));
check('every suite on disk is run by the battery or declared excluded',
  orphans.length === 0,
  'not run and not declared: ' + orphans.join(', '));

const ghosts = named.filter((f) => onDisk.indexOf(f) < 0);
check('every suite the battery names exists on disk',
  ghosts.length === 0,
  'named but missing: ' + ghosts.join(', '));

const dupes = named.filter((f, i) => named.indexOf(f) !== i);
check('no suite is run twice in the same battery',
  dupes.length === 0, dupes.join(', '));

/* Every suite also reachable on its own, which is how anyone debugs
   one: a battery you can only run whole is a battery people skip. */
const shortcutTargets = Object.entries(pkg.scripts || {})
  .filter(([k]) => k.startsWith('test:'))
  .map(([, v]) => {
    const m = /\.\/test\/([A-Za-z0-9._-]+\.mjs)/.exec(v);
    return m ? m[1] : null;
  })
  .filter(Boolean);
const noShortcut = named.filter((f) => shortcutTargets.indexOf(f) < 0);
check('every suite in the battery has its own npm shortcut',
  noShortcut.length === 0,
  'no test:<name> script for: ' + noShortcut.join(', '));

/* And the excluded map cannot name something that is gone, or the
   reason outlives the file it was about. */
const staleExclusions = Object.keys(EXCLUDED).filter((f) => onDisk.indexOf(f) < 0);
check('no exclusion names a suite that no longer exists',
  staleExclusions.length === 0, staleExclusions.join(', '));

for (const [f, why] of Object.entries(EXCLUDED)) {
  check('exclusion of ' + f + ' carries a real reason',
    typeof why === 'string' && why.trim().length >= 15, JSON.stringify(why));
}

/* ------------------------------------------------------------------
   THE ARTEFACT SET. The invariant of TF-B04, written down so the
   decision that moved the lint out of a template string cannot
   silently grow or shrink what the build emits.

   Why it matters: dist/cli-lint.mjs was produced from a literal inside
   runtime/build.mjs, and the tempting fix -- make it a real file --
   carried one real risk, that the set of emitted artefacts changes.
   The package declares `dist/` wholesale in files[], so an extra or
   missing artefact ships without anything noticing, and the first
   suite of this battery only checks that FOURTEEN specific names
   exist, not that there are no others.
   ------------------------------------------------------------------ */
const EXPECTED_ARTEFACTS = [
  'cli-harness.mjs',
  'cli-levels.json',
  'cli-lint.mjs',
  'cli-url.mjs',
  'cli.js',
  /* 2026-11-27 (PLAN_LUNES): the document stub the battery mounts the
     runtime in, published because the third CLI mode needs it and an
     installed package does not ship test/. ONE implementation with two
     consumers -- a second stub written for the CLI would be a second
     answer to what the runtime needs from a document. */
  'dom-harness.mjs',
  'nac-chat-client.browser.js',
  'nac-chat-client.cjs',
  'nac-chat-client.d.ts',
  'nac-chat-client.mjs',
  /* D-31 (PND-137): until 2.9.0 the build emitted three bundles and the
     cross-app interop, which was in main, reached no adopter. */
  'nac-mcp-interop.browser.js',
  'nac-mcp-interop.cjs',
  'nac-mcp-interop.d.ts',
  'nac-mcp-interop.mjs',
  'nac-v2-extensions.browser.js',
  'nac-v2-extensions.cjs',
  'nac-v2-extensions.d.ts',
  'nac-v2-extensions.mjs',
  'nac.browser.js',
  'nac.cjs',
  'nac.d.ts',
  'nac.mjs',
];
{
  const distDir = path.join(PKG_DIR, 'dist');
  const present = fs.existsSync(distDir)
    ? fs.readdirSync(distDir).filter((f) => !f.startsWith('.')).sort()
    : [];
  check('the build emits exactly the ' + EXPECTED_ARTEFACTS.length + ' declared artefacts',
    JSON.stringify(present) === JSON.stringify(EXPECTED_ARTEFACTS),
    'extra: [' + present.filter((f) => EXPECTED_ARTEFACTS.indexOf(f) < 0).join(', ') + ']'
    + '  missing: [' + EXPECTED_ARTEFACTS.filter((f) => present.indexOf(f) < 0).join(', ') + ']');

  /* And the lint really is built from the source file, not from a
     literal that happens to produce the same thing: the source has to
     exist, and the emitted copy must carry the DERIVED role set rather
     than the placeholder. */
  const lintSrc = path.join(PKG_DIR, 'src', 'cli-lint.mjs');
  if (fs.existsSync(lintSrc)) {
    const src = fs.readFileSync(lintSrc, 'utf8');
    check('the lint source carries the roles placeholder, not a typed list',
      src.includes('__NAC_CANONICAL_ROLES__'),
      'runtime/src/cli-lint.mjs must not hard-code the canonical roles');
    const out = fs.readFileSync(path.join(distDir, 'cli-lint.mjs'), 'utf8');
    check('the emitted lint had the placeholder substituted',
      !out.includes('__NAC_CANONICAL_ROLES__') && /CANONICAL_ROLES = new Set\(\[/.test(out),
      out.slice(out.indexOf('CANONICAL_ROLES'), out.indexOf('CANONICAL_ROLES') + 80));
  } else {
    console.log('SKIP the lint source assertions -- runtime/src/ is not in the package, only in the repository');
  }
}

/* ------------------------------------------------------------------
   Every script that reaches outside the published file set is
   declared, and every declaration still holds.
   ------------------------------------------------------------------ */
{
  const prefixes = publishedPrefixes(pkg);
  const scripts = pkg.scripts || {};
  const undeclared = [];
  for (const [name, cmd] of Object.entries(scripts)) {
    const outside = reachesOutside(String(cmd), prefixes);
    const byFamily = Object.keys(REPO_ONLY_PREFIXES).some((pre) => name.indexOf(pre) === 0);
    if (outside.length && !(name in REPO_ONLY_SCRIPTS) && !byFamily) {
      undeclared.push(name + ' -> ' + outside.join(' '));
    }
  }
  check('every script reaching outside the published files is declared repo-only',
    undeclared.length === 0,
    undeclared.join('; '));

  const stale = Object.keys(REPO_ONLY_SCRIPTS).filter((n) => !(n in scripts));
  check('no repo-only declaration names a script that no longer exists',
    stale.length === 0, stale.join(', '));

  const selfContained = Object.keys(REPO_ONLY_SCRIPTS)
    .filter((n) => scripts[n] && reachesOutside(String(scripts[n]), prefixes).length === 0);
  check('no script is declared repo-only when it would in fact run from the tarball',
    selfContained.length === 0, selfContained.join(', '));

  for (const [name, why] of Object.entries(REPO_ONLY_SCRIPTS)) {
    check('the repo-only declaration of ' + name + ' carries a real reason',
      typeof why === 'string' && why.trim().length >= 40, JSON.stringify(why));
  }
  for (const [pre, why] of Object.entries(REPO_ONLY_PREFIXES)) {
    check('the repo-only declaration of the ' + pre + '* family carries a real reason',
      typeof why === 'string' && why.trim().length >= 40, JSON.stringify(why));
    check('the ' + pre + '* family declaration still covers at least one script',
      Object.keys(scripts).some((n) => n.indexOf(pre) === 0), 'nothing matches ' + pre);
  }

  /* And the human-readable half: the package has to SAY this where a
     consumer would look, which is its README. */
  const readme = path.join(PKG_DIR, 'README.md');
  if (fs.existsSync(readme)) {
    const text = fs.readFileSync(readme, 'utf8');
    check('runtime/README.md states what the tarball contains',
      /What the tarball contains/i.test(text),
      'a consumer who runs `npm run build` inside node_modules should not learn the answer from a stack trace');
  } else {
    check('runtime/README.md exists', false, readme);
  }
}

console.log('');
if (failures === 0) console.log('BATTERY-COVERAGE PASS');
else console.error('BATTERY-COVERAGE FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
