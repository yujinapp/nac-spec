#!/usr/bin/env node
/* =====================================================================
   check-page-ids.mjs -- refuse a published page that carries the same
   data-nac-id on two elements.

   WHY THIS EXISTS. Section 2 of the specification says an id names ONE
   element, and `NAC.find()` returns the first match. So two elements
   under one id do not produce an error: they produce an agent operating
   whichever one the document happens to list first, and a reordering of
   the markup silently changes what the agent does. That is the exact
   condition `validate_global({probe: true})` learned to report in 2.7.0
   as `nac_id_ambiguous_in_dom` -- and the first thing the probe found,
   pointed at this project's own pages, was this:

     measured 2026-11-25, 211 ambiguous elements across 36 pages
       82 of them in the ten GENERATED spec pages, now zero:
          4 per Latin locale  -- three h4 titles repeat inside SPEC.md
          14 to 16 in ar / hi / ja / zh -- the slug of a heading with no
          Latin characters came out EMPTY, so seventeen Arabic headings
          were all called `spec.h4.`
       129 in 26 pages this repository does not generate (see the list
          below), registered as a pending rather than fixed in passing

   The generator was fixed (scripts/build-spec-html.mjs: the first
   occurrence of a slug keeps its id, a repeat gets -2, and a title with
   no Latin characters falls back to a short hash of the title text).
   This gate is the half that keeps it fixed, because the defect is
   invisible: every page rendered, every link worked, and nothing was
   measuring whether an id resolved to one element.

   WHAT IT CHECKS, on every page it covers:
     1. no data-nac-id appears twice
     2. no data-nac-id is empty or ends in the separator -- `spec.h4.`
        is a prefix, not a name, and that is how the Arabic page failed
     3. no HTML anchor id on a heading is duplicated or empty either,
        because a duplicate HTML id is invalid HTML and breaks the
        fragment links the page's own table of contents uses

   Usage:  node scripts/check-page-ids.mjs
   Exit:   0 every covered page resolves each id to one element
           1 a duplicate, an empty id, or an undeclared offender
   Red:    node scripts/test-page-ids.mjs
   ASCII-only.
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* Pages known to carry the defect, measured 2026-11-25 by running this
   gate with the list EMPTY, and tracked as a pending rather than fixed
   in passing (working agreement rule 3: what turns up on the way gets
   registered with its evidence).

   26 pages, 129 elements sharing an id with an earlier element, two
   causes and neither is these pages' own fault:

     THE MANUALS AND GUIDES (NAC_TEST_MANUAL in nine languages, the AI
     playbook in ten, four more) repeat a heading on purpose -- "What
     this stage owns" / "What to test" once per stage, six times each --
     and the generator that rendered them turned each one into the same
     id. That generator is NOT in this repository: these pages are
     artefacts of the pre-consolidation tooling, which is why fixing
     them here would produce files nobody can regenerate -- the exact
     shape of the orphaned May translations that D-05 had to clean up.

     TWO DEMOS carry a hand-written duplicate.

   A page NOT on this list and not clean is a failure; a page on this
   list that turns out CLEAN is ALSO a failure, because an exemption
   that outlived its reason is how a list like this rots. Three entries
   written from memory while building this gate -- ACCESSIBILITY,
   NAC_INTEROP_MCP, NAC_V22_ROADMAP -- were refused for exactly that
   reason before the list was measured. */
export const KNOWN_OFFENDERS = new Map(
  ['demos/v24-04-snapshot-versioning/index.html',
    'demos/v25-02-tree-nav/index.html',
    'docs/LAUNCH_POSTS_2026.html',
    'docs/MANUAL_NAC3_FEATURES.html',
    'docs/MANUAL_NAC3_FUNCIONALIDADES.html',
    'docs/NAC_TEST_MANUAL.html',
    'guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/ar/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/de/docs/NAC_TEST_MANUAL.html',
    'i18n/de/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/es/docs/NAC_TEST_MANUAL.html',
    'i18n/es/docs/NAC_V22_ROADMAP.html',
    'i18n/es/docs/TESTER_CHECKLIST_VOICE_CHAT.interactive.html',
    'i18n/es/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/es/guides/IMPACT_TESTING.html',
    'i18n/fr/docs/NAC_TEST_MANUAL.html',
    'i18n/fr/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/hi/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/it/docs/NAC_TEST_MANUAL.html',
    'i18n/it/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/ja/docs/NAC_TEST_MANUAL.html',
    'i18n/ja/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/pt/docs/NAC_TEST_MANUAL.html',
    'i18n/pt/guides/AI_PLAYBOOK_NEW_PROJECT.html',
    'i18n/zh/docs/NAC_TEST_MANUAL.html',
    'i18n/zh/guides/AI_PLAYBOOK_NEW_PROJECT.html',
  ].map((p) => [p, 'rendered by tooling that is not in this repository; measured '
    + '2026-11-25 and registered as a pending, not fixed in passing']));

/* Directories whose pages are not product and are not published:
   fixtures, demo sources, internal working documents, dependencies. */
const SKIP_DIRS = new Set([
  '.git', 'node_modules', '_deploy_stage', '.tmp', '.yujin-forge',
  '.translation-parts', 'e2e', 'packages', 'conduit', 'benchmark', 'evidence',
]);

export function pagesOf(root, dir = root, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    const rel = path.relative(root, abs).split(path.sep).join('/');
    if (SKIP_DIRS.has(name)) continue;
    if (rel.startsWith('docs/internal')) continue;
    const st = fs.statSync(abs);
    if (st.isDirectory()) { pagesOf(root, abs, out); continue; }
    if (/\.(html|php)$/.test(name)) out.push(rel);
  }
  return out;
}

function duplicatesOf(list) {
  const seen = new Map();
  for (const x of list) seen.set(x, (seen.get(x) || 0) + 1);
  return [...seen.entries()].filter(([, n]) => n > 1);
}

/* Everything this gate can say about one page, so the gate and its red
   proof read the same function instead of two regexes that agree until
   they do not. */
export function scanPage(src) {
  const ids = (src.match(/data-nac-id="([^"]*)"/g) || [])
    .map((m) => m.slice('data-nac-id="'.length, -1));
  const anchors = [];
  const rx = /<h[1-6][^>]*\sid="([^"]*)"/g;
  let m;
  while ((m = rx.exec(src))) anchors.push(m[1]);
  return {
    id_count: ids.length,
    duplicate_ids: duplicatesOf(ids),
    nameless_ids: ids.filter((id) => !id || /[.\-_]$/.test(id)),
    duplicate_anchors: duplicatesOf(anchors),
    empty_anchors: anchors.filter((a) => !a).length,
  };
}

export function isDirty(f) {
  return !!(f.duplicate_ids.length || f.nameless_ids.length
    || f.duplicate_anchors.length || f.empty_anchors);
}

/* The whole audit, as data. Returns the findings instead of printing
   them, so the red proof can assert on them. */
export function auditTree(root, known = KNOWN_OFFENDERS) {
  const problems = [];
  const covered = [];
  const offendersFound = new Set();
  let totalIds = 0;
  for (const rel of pagesOf(root).sort()) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    const f = scanPage(src);
    if (!f.id_count) continue;
    totalIds += f.id_count;
    if (known.has(rel)) {
      if (isDirty(f)) offendersFound.add(rel);
      else {
        problems.push({ kind: 'stale_exemption', where: rel,
          detail: 'declared as a known offender and is CLEAN: remove it from '
            + 'KNOWN_OFFENDERS, an exemption that outlived its reason is a lie' });
      }
      continue;
    }
    covered.push(rel);
    if (f.duplicate_ids.length) {
      problems.push({ kind: 'duplicate_id', where: rel,
        detail: f.duplicate_ids.length + ' id(s) on more than one element -- '
          + f.duplicate_ids.slice(0, 3).map(([id, n]) => id + ' x' + n).join(', ')
          + (f.duplicate_ids.length > 3 ? ', ...' : '')
          + '  (find() returns the first, so what an agent operates depends on document order)' });
    }
    if (f.nameless_ids.length) {
      problems.push({ kind: 'nameless_id', where: rel,
        detail: f.nameless_ids.length + ' id(s) that are empty or end in a separator -- '
          + JSON.stringify(f.nameless_ids.slice(0, 3)) + '  (a prefix is not a name)' });
    }
    if (f.duplicate_anchors.length) {
      problems.push({ kind: 'duplicate_anchor', where: rel,
        detail: f.duplicate_anchors.length + ' duplicated HTML anchor id(s) on headings -- '
          + f.duplicate_anchors.slice(0, 3).map(([id, n]) => id + ' x' + n).join(', ')
          + '  (invalid HTML, and the page\'s own fragment links stop resolving)' });
    }
    if (f.empty_anchors) {
      problems.push({ kind: 'empty_anchor', where: rel,
        detail: f.empty_anchors + ' heading(s) with an empty HTML anchor id' });
    }
  }
  for (const rel of known.keys()) {
    if (!fs.existsSync(path.join(root, rel))) {
      problems.push({ kind: 'missing_offender', where: rel,
        detail: 'KNOWN_OFFENDERS names a page this tree does not contain' });
    }
  }
  return { problems, covered, offendersFound, totalIds };
}

/* ---- the gate ---- */
const INVOKED_DIRECTLY = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (INVOKED_DIRECTLY) {
  const { problems, covered, offendersFound, totalIds } = auditTree(ROOT);
  for (const p of problems) console.error('FAIL  ' + p.where + ': ' + p.detail);
  if (!problems.length) {
    console.log('OK    ' + covered.length + ' page(s) covered, ' + totalIds
      + ' data-nac-id(s) read, every one of them resolving to a single element');
    console.log('OK    ' + offendersFound.size
      + ' page(s) declared as known offenders, each with its reason');
    console.log('');
    console.log('Page id gate PASSED: no covered page carries an ambiguous or nameless id.');
    process.exit(0);
  }
  console.error('');
  console.error('Page id gate FAILED. An id that names two elements is not a strict');
  console.error('reading of section 2: it is an agent operating the wrong element and');
  console.error('nobody finding out. Regenerate with node scripts/build-spec-html.mjs');
  console.error('(and npm run build:translations for the nine locales), or declare the');
  console.error('page in KNOWN_OFFENDERS with a reason and a pending.');
  process.exit(1);
}
