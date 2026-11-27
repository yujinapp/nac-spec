#!/usr/bin/env node
/**
 * build-sitemap.mjs -- generates sitemap.xml for the public NAC3 site.
 *
 * WHY A GENERATOR AND NOT A HAND-WRITTEN FILE
 * -------------------------------------------
 * The sitemap has to stay in sync with what is actually deployed. A
 * hand-written list drifts silently; this one refuses to emit an entry
 * whose file does not exist on disk, and takes every <lastmod> from git,
 * so no date is ever invented.
 *
 * INCLUSION CRITERIA (curated -- this is not "everything on disk")
 * ---------------------------------------------------------------
 *   - the specification itself (HTML for humans, .md for tools)
 *   - the public site pages (about, security, contributing, demos, peer reviews)
 *   - benchmark and case studies (the evidence pages)
 *   - every runnable demo: demos/, the reference .php demos, ads-demo
 *   - the guides
 *   - the nine published translations of the normative text, as an hreflang
 *     cluster with the English (PND-063, see THE PREMISE THAT WENT FALSE)
 *   - reference docs (accessibility, interop/MCP, test manual, coverage, RFC)
 *
 * EXCLUDED ON PURPOSE (tracked as N-10 in PENDING_AUDITORIA_2026-10.md)
 * --------------------------------------------------------------------
 *   - i18n/<loc>/docs/**  the SECONDARY translated documents. Frozen as they
 *                        are by owner decision D-04 (2026-11-27): 59 of 90
 *                        boxes exist and no page OFFERS one that does not,
 *                        so they are not debt -- but they are not a thing to
 *                        hand a crawler either.
 *   - operativo/interno  launch plans, launch posts, diffusion kit, gif scripts,
 *                        tester checklists and the tester admin tool
 *   - PENDING_*.md       not deployed at all (excluded by the deploy workflow)
 *
 * THE PREMISE THAT WENT FALSE (PND-063, closed 2026-11-27)
 * -------------------------------------------------------
 * Until today this file said, and wrote into the published sitemap:
 * "Translations under i18n/ are deliberately not indexed while they remain
 * partial". That was TRUE when it was written -- the nine were a May 2026
 * pass frozen at 34 of 83 sections. It was made false by something going
 * RIGHT: owner decision D-05 option B completed them and gave them a
 * producer, and they have been complete and regenerated per release since
 * 2.5.2. Measured today by their own producer: 503/503 units and 107/107
 * sections in all nine, no orphans.
 *
 * So nine complete translations of the normative document were published
 * and deliberately invisible to a search engine, which is the opposite of
 * what completing them bought. They are indexed from here on.
 *
 * WHAT IS NOT DONE, and why, because this is the part a comment usually
 * lies about:
 *   - hreflang is declared HERE, in the sitemap, and not as <link> tags in
 *     the ten pages. Both are supported ways to declare it; this one keeps
 *     the declaration in the single producer that already knows the cluster
 *     and does not touch 526 generated pages to say something about ten.
 *   - there is NO cross-language canonical. A canonical pointing at the
 *     English would de-index the nine, which is the exact outcome this
 *     change exists to undo. Nine translations are not nine duplicates.
 *   - each hreflang is READ from the page's own <html lang>, not typed
 *     again here. A second hand-typed copy of a fact this repository
 *     already has is how the premise above went stale in the first place.
 *
 * The root map at https://yujin.app/sitemap.xml repeats the same false
 * premise in prose and lives in ANOTHER repository (pkuschnirof/rpaforce).
 * It is not touched from here and is named in the close of PND-063.
 *
Usage:
 *   node scripts/build-sitemap.mjs          # write sitemap.xml
 *   node scripts/build-sitemap.mjs --check  # validate only, write nothing
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://yujin.app/nac-spec/';

/** group, path (relative, '' = site root), changefreq, priority */
const PAGES = [
  // -- the contract ------------------------------------------------------
  ['core', '', 'weekly', '1.0'],
  ['core', 'SPEC.html', 'weekly', '0.9'],
  ['core', 'SPEC.md', 'weekly', '0.5'],
  // The machine-readable contract (audit N-04, owner decision D-02).
  // Only the two stable entry points are listed: api/index.json names
  // every published version and api/latest.json says which one `latest`
  // is handing over. The frozen per-version directories are reachable
  // from the index and do not belong in a crawler's queue -- they never
  // change, and there will be one more of them per release forever.
  ['core', 'api/index.json', 'weekly', '0.8'],
  ['core', 'api/latest.json', 'weekly', '0.8'],
  // -- the nine published translations of the normative text ----------
  // PND-063. Priority below the English on purpose: the English is the
  // normative text (SPEC.md 4.3.2) and these declare themselves machine
  // translations in their own banner.
  ['i18n', 'i18n/ar/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/de/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/es/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/fr/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/hi/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/it/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/ja/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/pt/SPEC.html', 'weekly', '0.7'],
  ['i18n', 'i18n/zh/SPEC.html', 'weekly', '0.7'],
  // -- public site -------------------------------------------------------
  ['site', 'ABOUT.html', 'monthly', '0.6'],
  ['site', 'SECURITY.html', 'monthly', '0.5'],
  ['site', 'CONTRIBUTING.html', 'monthly', '0.5'],
  ['site', 'README_DEMOS.html', 'monthly', '0.6'],
  ['site', 'peer-reviews.html', 'monthly', '0.7'],
  // -- evidence: benchmark ----------------------------------------------
  ['evidence', 'benchmark/index.html', 'monthly', '0.8'],
  ['evidence', 'benchmark/methodology.html', 'monthly', '0.7'],
  ['evidence', 'benchmark/results.html', 'monthly', '0.8'],
  // -- evidence: case studies -------------------------------------------
  ['evidence', 'conduit/index.html', 'monthly', '0.7'],
  ['evidence', 'migration/index.html', 'monthly', '0.7'],
  ['evidence', 'migration/methodology.html', 'monthly', '0.6'],
  ['evidence', 'migration/results.html', 'monthly', '0.6'],
  ['evidence', 'migration/byte-diff.html', 'monthly', '0.5'],
  // -- demos -------------------------------------------------------------
  ['demo', 'demos/index.html', 'monthly', '0.8'],
  ['demo', 'demos/react/index.html', 'monthly', '0.6'],
  ['demo', 'demos/angular/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v24-01-plugin-id-dedup/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v24-02-sync-plugin/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v24-04-snapshot-versioning/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v24-05-authority-sudo/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v25-02-tree-nav/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v25-03-narrate/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v25-04-expect-diff/index.html', 'monthly', '0.6'],
  ['demo', 'demos/v25-canvas-api/index.html', 'monthly', '0.6'],
  // -- reference demos (.php, served live -- verified 200) --------------
  ['reference', 'example.php', 'monthly', '0.6'],
  ['reference', 'example-v13.php', 'monthly', '0.6'],
  ['reference', 'example-v20-full.php', 'monthly', '0.6'],
  ['reference', 'example-v20-primitives-showcase.php', 'monthly', '0.6'],
  ['reference', 'example-v20-page-a.php', 'monthly', '0.5'],
  ['reference', 'example-v20-page-b.php', 'monthly', '0.5'],
  ['reference', 'example-v21-data-table.php', 'monthly', '0.6'],
  ['reference', 'example-v22-interop.php', 'monthly', '0.6'],
  ['reference', 'example-v23-editor.php', 'monthly', '0.6'],
  ['reference', 'example-v23-shadow-open.php', 'monthly', '0.5'],
  ['reference', 'example-v23-shadow-closed.php', 'monthly', '0.5'],
  ['reference', 'example-v24-disambiguation.php', 'monthly', '0.6'],
  ['reference', 'example-navmap.php', 'monthly', '0.6'],
  ['reference', 'ads-demo/index.html', 'monthly', '0.5'],
  ['reference', 'ads-demo/atlas-pro/index.html', 'monthly', '0.4'],
  // -- guides ------------------------------------------------------------
  ['guide', 'guides/ANGULAR.html', 'monthly', '0.7'],
  ['guide', 'guides/REACT.html', 'monthly', '0.7'],
  ['guide', 'guides/LLM_WIRING.html', 'monthly', '0.7'],
  ['guide', 'guides/AI_PLAYBOOK_MIGRATION.html', 'monthly', '0.7'],
  ['guide', 'guides/AI_PLAYBOOK_NEW_PROJECT.html', 'monthly', '0.7'],
  ['guide', 'guides/IMPACT_RPA.html', 'monthly', '0.6'],
  ['guide', 'guides/IMPACT_TESTING.html', 'monthly', '0.6'],
  ['guide', 'guides/RPA_AUTOMATION_ANYWHERE.html', 'monthly', '0.6'],
  ['guide', 'guides/RPA_BLUE_PRISM.html', 'monthly', '0.6'],
  ['guide', 'guides/RPA_PLAYWRIGHT.html', 'monthly', '0.6'],
  ['guide', 'guides/RPA_UIPATH.html', 'monthly', '0.6'],
  // -- reference docs ----------------------------------------------------
  ['doc', 'docs/ACCESSIBILITY.html', 'monthly', '0.6'],
  ['doc', 'docs/NAC_INTEROP_MCP.html', 'monthly', '0.6'],
  ['doc', 'docs/CASE_STUDIES_DISCOVERY.html', 'monthly', '0.5'],
  ['doc', 'docs/NAC_TEST_MANUAL.html', 'monthly', '0.5'],
  ['doc', 'docs/TEST_COVERAGE_MATRIX.html', 'monthly', '0.5'],
  ['doc', 'docs/RFC_V24-04.html', 'monthly', '0.5'],
  ['doc', 'docs/COVERAGE_REPORT_2026_05_10.html', 'monthly', '0.4'],
  ['doc', 'docs/NAC_V22_ROADMAP.html', 'monthly', '0.4'],
  /* 2026-11-27, PND-126: published because the accessibility contract
     and the coverage matrix -- both in this list -- cite it as the
     executable form of their MAN column, in eight locales, and until
     today every one of those citations answered with a 301 to the
     landing. */
  ['doc', 'docs/HUMAN_OK_CHECKLIST.html', 'monthly', '0.4'],
];

/* The ten pages that are the same document in different languages. An
   hreflang cluster has to be RECIPROCAL -- every member names every
   member, itself included -- or a search engine ignores the lot, so it
   is built once here and emitted into each of the ten entries. */
const CLUSTER = [
  'SPEC.html',
  'i18n/ar/SPEC.html', 'i18n/de/SPEC.html', 'i18n/es/SPEC.html',
  'i18n/fr/SPEC.html', 'i18n/hi/SPEC.html', 'i18n/it/SPEC.html',
  'i18n/ja/SPEC.html', 'i18n/pt/SPEC.html', 'i18n/zh/SPEC.html',
];
/** The English is what a crawler should serve where no language matches. */
const X_DEFAULT = 'SPEC.html';

/** The language a page DECLARES, read from the page. Never typed twice. */
function langOf(relPath) {
  const html = readFileSync(join(ROOT, relPath), 'utf8').slice(0, 4096);
  const m = /<html[^>]*\blang\s*=\s*["']([A-Za-z-]+)["']/.exec(html);
  return m ? m[1] : null;
}

/** [{ relPath, lang }] for the cluster, or an explained refusal. */
function clusterAlternates() {
  const out = [];
  const seen = new Map();
  for (const relPath of CLUSTER) {
    if (!existsSync(join(ROOT, relPath))) {
      process.stderr.write('sitemap: refusing to emit -- the hreflang cluster names '
        + relPath + ', which does not exist on disk\n');
      process.exit(1);
    }
    const lang = langOf(relPath);
    if (!lang) {
      process.stderr.write('sitemap: refusing to emit -- ' + relPath
        + ' declares no <html lang>, so its hreflang would have to be invented\n');
      process.exit(1);
    }
    if (seen.has(lang)) {
      process.stderr.write('sitemap: refusing to emit -- ' + relPath + ' and ' + seen.get(lang)
        + ' both declare lang="' + lang + '"; an hreflang cluster with two members in one'
        + ' language is ignored whole by a crawler\n');
      process.exit(1);
    }
    seen.set(lang, relPath);
    out.push({ relPath, lang });
  }
  return out;
}

/** Last commit date (YYYY-MM-DD) that touched a path, straight from git. */
function gitDate(relPath) {
  const target = relPath === '' ? 'index.html' : relPath;
  const out = spawnSync('git', ['log', '-1', '--format=%cs', '--', target], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (out.status !== 0) return null;
  const date = (out.stdout || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return date;
}

function urlOf(relPath) {
  return BASE + relPath;
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const alternates = clusterAlternates();
  const missing = [];
  const entries = [];

  for (const [group, relPath] of PAGES) {
    const local = join(ROOT, relPath === '' ? 'index.html' : relPath);
    if (!existsSync(local)) {
      missing.push({ group, relPath });
      continue;
    }
    entries.push({ group, relPath, lastmod: gitDate(relPath) });
  }

  if (missing.length) {
    process.stderr.write('sitemap: refusing to emit -- these paths do not exist on disk:\n');
    for (const m of missing) process.stderr.write(`  - ${m.relPath || '(root)'}\n`);
    process.exit(1);
  }

  const seen = new Set();
  const dupes = [];
  for (const e of entries) {
    const u = urlOf(e.relPath);
    if (seen.has(u)) dupes.push(u);
    seen.add(u);
  }
  if (dupes.length) {
    process.stderr.write('sitemap: refusing to emit -- duplicate URLs:\n');
    for (const d of dupes) process.stderr.write(`  - ${d}\n`);
    process.exit(1);
  }

  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  // NOTE: an XML comment may not contain a double hyphen. The usage lines
  // below are written around that on purpose; keep it that way.
  lines.push('<!--');
  lines.push('  sitemap.xml, generated by scripts/build-sitemap.mjs. Do not edit by hand.');
  lines.push('');
  lines.push('  Every <lastmod> below is the last commit date of that file in git, not a');
  lines.push('  guessed date. Paths are curated: the specification, the public pages, the');
  lines.push('  evidence (benchmark + case studies), the demos, the guides and the');
  lines.push('  reference docs, and the nine published translations of the normative');
  lines.push('  text. Those nine are complete since 2.5.2 (503 of 503 units, 107 of 107');
  lines.push('  sections, measured by their own producer) and they form a reciprocal');
  lines.push('  hreflang cluster with the English, which is the x-default. The SECONDARY');
  lines.push('  translated documents under i18n/<loc>/docs/ stay out: owner decision');
  lines.push('  D-04 froze them as they are.');
  lines.push('');
  lines.push('  Regenerate by running that script with node. Its header documents the');
  lines.push('  check mode, which validates without writing.');
  lines.push('-->');
  lines.push('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
  lines.push('        xmlns:xhtml="http://www.w3.org/1999/xhtml">');

  let lastGroup = null;
  for (const e of entries) {
    if (e.group !== lastGroup) {
      lines.push(`  <!-- ${e.group} -->`);
      lastGroup = e.group;
    }
    const [, , changefreq, priority] = PAGES.find((p) => p[1] === e.relPath);
    lines.push('  <url>');
    lines.push(`    <loc>${urlOf(e.relPath)}</loc>`);
    if (alternates.some((a) => a.relPath === e.relPath)) {
      for (const a of alternates) {
        lines.push(`    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${urlOf(a.relPath)}"/>`);
      }
      lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(X_DEFAULT)}"/>`);
    }
    if (e.lastmod) lines.push(`    <lastmod>${e.lastmod}</lastmod>`);
    lines.push(`    <changefreq>${changefreq}</changefreq>`);
    lines.push(`    <priority>${priority}</priority>`);
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  lines.push('');

  const xml = lines.join('\n');
  const withDate = entries.filter((e) => e.lastmod).length;

  // Guard, not ceremony: an XML comment may not contain a double hyphen and a
  // sitemap with one broken comment is rejected whole by every consumer. This
  // caught a real defect in the first version of this file.
  for (const c of xml.match(/<!--[\s\S]*?-->/g) || []) {
    if (c.slice(4, -3).includes('--')) {
      process.stderr.write('sitemap: refusing to emit, an XML comment contains a double hyphen\n');
      process.exit(1);
    }
  }
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    process.stderr.write('sitemap: refusing to emit, missing XML declaration\n');
    process.exit(1);
  }
  if (!xml.trimEnd().endsWith('</urlset>')) {
    process.stderr.write('sitemap: refusing to emit, urlset is not closed\n');
    process.exit(1);
  }
  const urlCount = (xml.match(/<url>/g) || []).length;
  if (urlCount !== entries.length) {
    process.stderr.write(`sitemap: refusing to emit, ${urlCount} url tags for ${entries.length} entries\n`);
    process.exit(1);
  }

  if (checkOnly) {
    /* AND the file on disk, because the two halves of this thing are a
       generator and a committed artefact, and until 2026-11-27 --check
       only read the generator: a page added to PAGES and never
       regenerated left the PUBLISHED map without it, and nothing saw
       that. The comparison is on the URL SET and the cluster, NOT on
       the <lastmod> dates -- those come from git log, so they move with
       every commit that touches an indexed file, and a gate that
       demanded them fresh would be red on every push for no reason
       anyone could act on. */
    const onDisk = existsSync(join(ROOT, 'sitemap.xml'))
      ? readFileSync(join(ROOT, 'sitemap.xml'), 'utf8') : null;
    if (!onDisk) {
      process.stderr.write('sitemap: refusing -- sitemap.xml does not exist on disk,'
        + ' so the published map names nothing\n');
      process.exit(1);
    }
    const want = entries.map((e) => urlOf(e.relPath)).sort();
    const got = [...onDisk.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    const missing = want.filter((u) => !got.includes(u));
    const extra = got.filter((u) => !want.includes(u));
    if (missing.length || extra.length) {
      process.stderr.write('sitemap: refusing -- the committed sitemap.xml disagrees with this'
        + ' generator. Run it without --check.\n');
      for (const u of missing) process.stderr.write('  - declared here and NOT in the file: ' + u + '\n');
      for (const u of extra) process.stderr.write('  - in the file and NOT declared here: ' + u + '\n');
      process.exit(1);
    }
    const clusterLinks = (onDisk.match(/<xhtml:link /g) || []).length;
    const wantLinks = alternates.length * (alternates.length + 1);
    if (clusterLinks !== wantLinks) {
      process.stderr.write('sitemap: refusing -- the committed map carries ' + clusterLinks
        + ' hreflang link(s) and the cluster needs ' + wantLinks
        + ' (' + alternates.length + ' pages x ' + (alternates.length + 1)
        + ', itself and the x-default included). An hreflang cluster that is not reciprocal'
        + ' is ignored whole by a crawler, in silence.\n');
      process.exit(1);
    }
    process.stdout.write(
      `sitemap check OK: ${entries.length} urls, ${withDate} with lastmod, ` +
        `${entries.length - withDate} without git date, 0 missing, 0 duplicate, ` +
        `${alternates.length} in the hreflang cluster (${alternates.map((a) => a.lang).join(' ')})\n`,
    );
    return;
  }

  writeFileSync(join(ROOT, 'sitemap.xml'), xml, 'utf8');
  process.stdout.write(
    `sitemap.xml written: ${entries.length} urls (${withDate} with lastmod from git), ` +
      `${Buffer.byteLength(xml, 'utf8')} bytes\n`,
  );
}

main();
