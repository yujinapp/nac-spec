#!/usr/bin/env node
/* =====================================================================
   normalize-page-ids.mjs -- give every painted element on a page an id
   that names it ALONE, without touching anything a reader can see.

   WHY THIS EXISTS. check-page-ids.mjs refuses a page where two elements
   carry the same data-nac-id, because section 2 says an id names ONE
   element and NAC.find() returns the first match: a duplicate does not
   raise an error, it makes an agent operate whichever element the
   document happens to list first. The ten generated spec pages were
   fixed at the source (scripts/build-spec-html.mjs disambiguates now).
   The pages this script exists for are the other kind:

     TWENTY-TWO manuals and guides whose GENERATOR IS NOT IN THIS
     REPOSITORY -- artefacts of the pre-consolidation tooling. They
     repeat a heading on purpose ("What this stage owns" / "What to
     test", once per stage) and whatever rendered them turned each
     repetition into the same id, plus the same HTML anchor.

   Hand-editing them would produce files nobody can regenerate -- the
   exact shape of the orphaned May translations that decision D-05 had
   to clean up. So this script IS the producer of the fix: deterministic,
   idempotent, and re-runnable over any page in the tree. Run it again
   after the missing generator is ever written and it will report zero
   changes.

   WHAT IT CHANGES, and nothing else:
     1. the SECOND and later element carrying an already-used
        data-nac-id gets `-2`, `-3`, ... appended
     2. the same for a duplicated HTML anchor id on a heading
     3. an id truncated mid-word by the old generator, left ending in
        a separator (`...se-convierte-en-validador-`), loses the
        trailing separator -- a prefix is not a name

   WHAT IT DOES NOT TOUCH, on purpose:
     * text inside <pre>, <code>, <script>, <style>, <textarea> and
       HTML comments. A page that DOCUMENTS the attribute is not using
       it, and conflating the two is the defect this script was written
       next to (see the scanner note in check-page-ids.mjs).
     * the FIRST occurrence of every id. That is what makes this safe
       for a published page: `find("x")` already resolved to the first
       element and still does, byte for byte. Nothing that used to
       work changes meaning; elements that were unreachable become
       reachable. No manifest in these pages declares a heading id
       (measured: the three that register declare only their toolbar),
       and no page in the set carries a single fragment link, so no
       table of contents goes stale either.
     * any visible text, any attribute other than those two ids.

   Usage:  node scripts/normalize-page-ids.mjs            (report only)
           node scripts/normalize-page-ids.mjs --write     (apply)
           node scripts/normalize-page-ids.mjs --write <path> [...]
   Exit:   0 reported / applied, 1 a page could not be made clean
   Red:    node scripts/test-normalize-page-ids.mjs
   ASCII-only.
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { nonElementSpans, isInsideSpan, pagesOf, scanPage, isDirty }
  from './check-page-ids.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* An id that ends in a separator is a prefix, not a name. Trimming is
   the first step so the trimmed form takes part in the de-duplication
   that follows -- otherwise `x-` and `x` could end up as two names for
   what the generator meant as one. */
function trimSeparators(id) {
  return id.replace(/[.\-_]+$/, '');
}

/* Returns [{ at, length, from, to }] for every occurrence that has to
   change, in document order, or [] when the page is already clean. */
export function planFor(src) {
  const spans = nonElementSpans(src);
  const edits = [];

  /* Pass 1: every candidate occurrence, in document order, with the
     attribute it belongs to. */
  const found = [];
  const idRx = /data-nac-id="([^"]*)"/g;
  let m;
  while ((m = idRx.exec(src))) {
    if (isInsideSpan(spans, m.index)) continue;
    found.push({ kind: 'nac', at: m.index + 'data-nac-id="'.length,
      length: m[1].length, raw: m[1] });
  }
  const anchorRx = /<h[1-6][^>]*?\sid="([^"]*)"/g;
  while ((m = anchorRx.exec(src))) {
    if (isInsideSpan(spans, m.index)) continue;
    const at = m.index + m[0].length - 1 - m[1].length;
    found.push({ kind: 'anchor', at, length: m[1].length, raw: m[1] });
  }
  found.sort((a, b) => a.at - b.at);

  /* The whole universe of names already written on the page, so a
     suffix never lands on an id that a LATER element legitimately
     owns. */
  const universe = { nac: new Set(), anchor: new Set() };
  for (const f of found) universe[f.kind].add(f.raw);

  const taken = { nac: new Set(), anchor: new Set() };
  for (const f of found) {
    let want = trimSeparators(f.raw);
    if (!want) want = f.kind === 'anchor' ? 'section' : 'element';
    if (taken[f.kind].has(want) || (want !== f.raw && universe[f.kind].has(want))) {
      let k = 2;
      while (taken[f.kind].has(want + '-' + k)
             || universe[f.kind].has(want + '-' + k)) k++;
      want = want + '-' + k;
    }
    taken[f.kind].add(want);
    if (want !== f.raw) {
      edits.push({ at: f.at, length: f.length, from: f.raw, to: want,
        kind: f.kind });
    }
  }
  return edits;
}

export function applyPlan(src, edits) {
  let out = src;
  for (const e of [...edits].sort((a, b) => b.at - a.at)) {
    out = out.slice(0, e.at) + e.to + out.slice(e.at + e.length);
  }
  return out;
}

export function normalize(src) {
  return applyPlan(src, planFor(src));
}

/* ---- the script ---- */
const INVOKED_DIRECTLY = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (INVOKED_DIRECTLY) {
  const argv = process.argv.slice(2);
  const write = argv.includes('--write');
  const explicit = argv.filter((a) => !a.startsWith('--'));
  const targets = explicit.length
    ? explicit.map((p) => path.relative(ROOT, path.resolve(p)).split(path.sep).join('/'))
    : pagesOf(ROOT).sort();

  let touched = 0;
  let renamed = 0;
  let stillDirty = 0;
  for (const rel of targets) {
    const abs = path.join(ROOT, rel);
    const src = fs.readFileSync(abs, 'utf8');
    const edits = planFor(src);
    if (!edits.length) continue;
    const out = applyPlan(src, edits);
    touched++;
    renamed += edits.length;
    const after = scanPage(out);
    const sample = edits.slice(0, 2).map((e) => e.from + ' -> ' + e.to).join(', ');
    console.log((write ? 'WROTE ' : 'WOULD ') + rel + ': ' + edits.length
      + ' id(s) renamed  (' + sample + (edits.length > 2 ? ', ...' : '') + ')');
    if (isDirty(after)) {
      stillDirty++;
      console.error('FAIL  ' + rel + ' is STILL ambiguous after normalizing: '
        + JSON.stringify(after.duplicate_ids.slice(0, 3))
        + ' ' + JSON.stringify(after.nameless_ids.slice(0, 3)));
    }
    /* Idempotence is a property of this script, not a hope: a second
       pass over its own output has to plan nothing. */
    const second = planFor(out);
    if (second.length) {
      stillDirty++;
      console.error('FAIL  ' + rel + ' is not a fixed point: a second pass '
        + 'would rename ' + second.length + ' more');
    }
    if (write) fs.writeFileSync(abs, out);
  }

  console.log('');
  console.log((write ? 'Applied to ' : 'Would touch ') + touched + ' page(s), '
    + renamed + ' id(s) renamed.');
  if (!write && touched) {
    console.log('Nothing was written. Re-run with --write to apply.');
  }
  process.exit(stillDirty ? 1 : 0);
}
