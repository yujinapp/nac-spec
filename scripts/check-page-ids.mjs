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

/* THE EXEMPTION LIST IS EMPTY, and the day it stopped being a list is
   the point of this comment.

   It was born on 2026-11-25 with 26 pages and the measurement "129
   elements sharing an id with an earlier element", declared as debt
   rather than fixed in passing (working agreement rule 3). Re-measured
   the same day against a real browser, that number was wrong in both
   directions and the list was wrong about four of its own entries:

     FOUR were never offenders. docs/MANUAL_NAC3_FEATURES.html and its
     Spanish twin scanned as 24 ids with three duplicates and PAINT
     ZERO -- every one of them is an escaped code sample teaching the
     attribute. demos/v24-04 and v25-02 scanned duplicates that are
     querySelector strings inside <script>. The scanner was reading
     prose about the protocol as a use of it; it strips those regions
     now, and e2e/page-ids-browser-parity.mjs is what keeps that claim
     measured (287 pages, 32498 painted ids, agreement everywhere).

     THE OTHER 22 were real: 119 elements, headings repeated on purpose
     ("What this stage owns" once per stage) that the pre-consolidation
     generator turned into one id, plus two ids truncated mid-word and
     left ending in a separator. Their generator is not in this
     repository, so hand-editing them would have produced files nobody
     can regenerate. scripts/normalize-page-ids.mjs is the producer
     written for exactly that: deterministic, idempotent, re-runnable,
     and it leaves the FIRST occurrence of every id byte for byte, so
     find("x") resolves to the same element it always did.

   So the list stays empty on purpose. An entry here is a page this
   project has decided to publish with an id that names two elements,
   and there is no longer a reason for one. The two rules below are
   what keep it that way: a page NOT on the list and not clean fails,
   and a page ON the list that turns out CLEAN fails too -- an
   exemption that outlived its reason is how a list like this rots.
   Three entries written from memory while the gate was being built --
   ACCESSIBILITY, NAC_INTEROP_MCP, NAC_V22_ROADMAP -- were refused by
   that second rule before the list was ever measured. */
export const KNOWN_OFFENDERS = new Map();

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

/* Regions whose text a browser never turns into an element, so an id
   written inside one is PROSE ABOUT the attribute and not an attribute.

   This is the correction of 2026-11-25: the first version of this gate
   matched data-nac-id="..." anywhere in the file, which counted the
   documentation of the protocol as a use of it. Measured against a real
   browser, docs/MANUAL_NAC3_FEATURES.html scanned as 24 ids with three
   duplicates and PAINTS ZERO -- every one of them is an escaped code
   sample explaining the attribute -- and demos/v24-04 scanned as 6 with
   two duplicates and paints 3, because a querySelector string inside
   <script> also looks like an attribute to a regex. Both pages were on
   the exemption list for a defect they do not have.

   The parity between this strip and what a browser actually paints is
   not asserted from here: it is measured, page by page, by
   e2e/page-ids-browser-parity.mjs. */
const NON_ELEMENT_REGIONS = [
  /<!--[\s\S]*?-->/g,
  /<script\b[^>]*>[\s\S]*?<\/script>/gi,
  /<style\b[^>]*>[\s\S]*?<\/style>/gi,
  /<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi,
  /<pre\b[^>]*>[\s\S]*?<\/pre>/gi,
  /<code\b[^>]*>[\s\S]*?<\/code>/gi,
];

/* The regions as SPANS, merged, so the gate and the normalizer that
   fixes what the gate finds read ONE definition of "a browser never
   turns this text into an element" instead of two that agree until one
   of them is edited. */
export function nonElementSpans(src) {
  const spans = [];
  for (const rx of NON_ELEMENT_REGIONS) {
    rx.lastIndex = 0;
    let m;
    while ((m = rx.exec(src))) spans.push([m.index, m.index + m[0].length]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else merged.push([s[0], s[1]]);
  }
  return merged;
}

export function isInsideSpan(spans, i) {
  for (const [a, b] of spans) {
    if (i < a) return false;
    if (i < b) return true;
  }
  return false;
}

export function stripNonElementRegions(src) {
  let out = '';
  let at = 0;
  for (const [a, b] of nonElementSpans(src)) {
    if (a < at) continue;
    out += src.slice(at, a);
    at = b;
  }
  return out + src.slice(at);
}

/* Everything this gate can say about one page, so the gate and its red
   proof read the same function instead of two regexes that agree until
   they do not. */
export function scanPage(rawSrc) {
  const src = stripNonElementRegions(rawSrc);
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
    /* The exemption is checked BEFORE the no-ids shortcut on purpose: a
       page that carries no painted id at all cannot be an offender, and
       skipping it first is how two exemptions survived the correction of
       the scanner without anybody hearing about it (MANUAL_NAC3_FEATURES
       and its Spanish twin scan as zero ids now and were still on the
       list). A list of exemptions only stays honest if EVERY entry has
       to prove it is still earning its place. */
    if (known.has(rel)) {
      totalIds += f.id_count;
      if (isDirty(f)) offendersFound.add(rel);
      else {
        problems.push({ kind: 'stale_exemption', where: rel,
          detail: 'declared as a known offender and is CLEAN'
            + (f.id_count ? '' : ' (it paints no data-nac-id at all)')
            + ': remove it from KNOWN_OFFENDERS, an exemption that '
            + 'outlived its reason is a lie' });
      }
      continue;
    }
    if (!f.id_count) continue;
    totalIds += f.id_count;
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
