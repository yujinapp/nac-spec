#!/usr/bin/env node
/* =====================================================================
   test-prose-numbers.mjs -- the red of scripts/check-prose-numbers.mjs.

   A gate nobody has seen fail is not a gate, and this one had three
   real failures on its first run (131 vs 132 events, 62 vs 64 chain
   steps, nueve vs diez public document families). Those are fixed, so
   this file is what keeps the gate honest afterwards.

   The strongest case here is the LAST one: it mutates the REAL
   CLAUDE.md, one claim at a time, and refuses to pass unless every
   single entry of the CLAIMS table bites. A table where one entry
   silently matches nothing is exactly the defect the gate was written
   for -- it would report agreement over a number it never read.

   And the case before it is the other half of that judgment: a FROZEN
   number -- a dated measurement like "de 1154 a 901 archivos" -- is
   mutated too, and the gate must stay GREEN. A gate that turned a
   true dated sentence red would teach its reader to re-point the
   measurement at today, which is the thing working agreement rule 14
   forbids.

   Usage:  node scripts/test-prose-numbers.mjs
   Exit:   0 the gate sees every planted drift and nothing else
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  audit, CLAIMS, wordToNumber,
  DISCREPANCY_CLAIMS, DISCREPANCIES_DOC, auditDiscrepancyStatus, discrepancyEntries,
} from './check-prose-numbers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}

console.log('scripts/test-prose-numbers.mjs -- the red of the prose numbers gate');

/* ---- 1. a number the producer contradicts ------------------------ */
{
  const claims = [{
    label: 'things',
    locate: /there are \*\*(\d+) things\*\*/,
    produce: () => 7,
    command: 'node scripts/count-things.mjs',
  }];
  const res = audit('prose saying there are **6 things** today', claims);
  const text = res.problems.map((p) => p.what + ' ' + p.detail).join(' | ');
  ok('RED a live number the producer contradicts',
    res.problems.length === 1 && /live number the tree contradicts/.test(text),
    text);
  ok('RED and the refusal names both numbers and the command',
    /"6"/.test(text) && /"7"/.test(text) && /count-things\.mjs/.test(text), text);
}

/* ---- 2. the anchor that matches nothing -------------------------- */
{
  const claims = [{
    label: 'things',
    locate: /there are \*\*(\d+) things\*\*/,
    produce: () => 7,
    command: 'x',
  }];
  const res = audit('the sentence was reworded and says seven things now', claims);
  ok('RED an anchor that matches nothing',
    res.problems.length === 1 && /stopped happening/.test(res.problems[0].what),
    JSON.stringify(res.problems));
}

/* ---- 3. the ambiguous anchor ------------------------------------- */
{
  const claims = [{
    label: 'things',
    locate: /\*\*(\d+) things\*\*/,
    produce: () => 7,
    command: 'x',
  }];
  const res = audit('**7 things** here and **7 things** there', claims);
  ok('RED an anchor that matches twice',
    res.problems.length === 1 && /ambiguous anchor/.test(res.problems[0].what),
    JSON.stringify(res.problems));
}

/* ---- 4. a word the gate cannot read ------------------------------ */
{
  const claims = [{
    label: 'families',
    locate: /son \*\*([a-z]+) familias\*\*/,
    produce: () => 10,
    command: 'x',
    asWord: true,
  }];
  const res = audit('son **muchisimas familias** publicas', claims);
  ok('RED a number written in an unreadable word',
    res.problems.length === 1 && /cannot read/.test(res.problems[0].what),
    JSON.stringify(res.problems));
  ok('GREEN the words it does read', wordToNumber('diez') === 10 && wordToNumber('nueve') === 9,
    'diez=' + wordToNumber('diez') + ' nueve=' + wordToNumber('nueve'));
}

/* ---- 5. a producer that cannot be asked -------------------------- */
{
  const claims = [{
    label: 'things',
    locate: /\*\*(\d+) things\*\*/,
    produce: () => { throw new Error('the producer stopped printing its number'); },
    command: 'x',
  }];
  const res = audit('**6 things**', claims);
  ok('RED a producer that throws is a refusal, not a pass',
    res.problems.length === 1 && /could not ask/.test(res.problems[0].what),
    JSON.stringify(res.problems));
}

/* ---- 6. the positive control: the real document passes ----------- */
const DOC = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
const DISC = fs.readFileSync(path.join(ROOT, DISCREPANCIES_DOC), 'utf8');
{
  const res = audit(DOC, CLAIMS);
  ok('GREEN the real CLAUDE.md agrees with every producer',
    res.problems.length === 0,
    res.problems.map((p) => p.detail).join(' | '));
  ok('GREEN and every claim was actually read', res.notes.length === CLAIMS.length,
    res.notes.length + ' of ' + CLAIMS.length);
}

/* ---- 7. a FROZEN number is not confronted ------------------------ */
{
  /* "de **1154** a **901** archivos" is a measurement of 2026-11-25.
     Mutating it must NOT turn the gate red: it is a fact about that
     day, and re-pointing it at today is what rule 14 forbids. */
  const frozen = DOC.replace('de **1154** a **901** archivos', 'de **9999** a **1** archivos');
  ok('the frozen measurement was found to mutate', frozen !== DOC, 'anchor missing from CLAUDE.md');
  const res = audit(frozen, CLAIMS);
  ok('GREEN a dated measurement is out of scope on purpose',
    res.problems.length === 0, res.problems.map((p) => p.detail).join(' | '));
}

/* ---- 8. every entry of the table bites, one mutation at a time --- */
{
  let bitten = 0;
  for (const claim of CLAIMS) {
    const m = claim.locate.exec(DOC);
    if (!m) { ok('MUTATION ' + claim.label, false, 'the anchor no longer matches the document'); continue; }
    /* Replace the captured number with something else, in place. */
    const raw = m[1];
    const other = claim.asWord
      ? (raw === 'diez' ? 'nueve' : 'diez')
      : (/^[0-9.]+$/.test(raw) && raw.includes('.')
        ? raw.split('.').map((p, i) => (i === 0 ? String(Number(p) + 1) : p)).join('.')
        : String(Number(raw) + 1));
    const mutated = DOC.slice(0, m.index)
      + m[0].replace(raw, other)
      + DOC.slice(m.index + m[0].length);
    const res = audit(mutated, [claim]);
    const refused = res.problems.length === 1
      && /live number the tree contradicts/.test(res.problems[0].what);
    ok('MUTATION ' + claim.label + ' (' + raw + ' -> ' + other + ')', refused,
      refused ? '' : JSON.stringify(res.problems));
    if (refused) bitten += 1;
  }
  ok('every entry of the CLAIMS table bites', bitten === CLAIMS.length,
    bitten + ' of ' + CLAIMS.length);
}

/* ---- 9. the second document: its three numbers agree ------------- */
{
  const res = audit(DISC, DISCREPANCY_CLAIMS);
  ok('GREEN the real ' + DISCREPANCIES_DOC + ' agrees with every producer',
    res.problems.length === 0, res.problems.map((p) => p.detail).join(' | '));
  ok('GREEN and every claim of the second table was read',
    res.notes.length === DISCREPANCY_CLAIMS.length,
    res.notes.length + ' of ' + DISCREPANCY_CLAIMS.length);
}

/* ---- 10. every entry of the second table bites ------------------- */
{
  let bitten = 0;
  for (const claim of DISCREPANCY_CLAIMS) {
    const m = claim.locate.exec(DISC);
    if (!m) { ok('MUTATION ' + claim.label, false, 'the anchor no longer matches the document'); continue; }
    const raw = m[1];
    const other = String(Number(raw) + 1);
    const mutated = DISC.slice(0, m.index) + m[0].replace(raw, other)
      + DISC.slice(m.index + m[0].length);
    const res = audit(mutated, [claim]);
    const refused = res.problems.length === 1
      && /live number the tree contradicts/.test(res.problems[0].what);
    ok('MUTATION ' + claim.label + ' (' + raw + ' -> ' + other + ')', refused,
      refused ? '' : JSON.stringify(res.problems));
    if (refused) bitten += 1;
  }
  ok('every entry of the DISCREPANCY_CLAIMS table bites',
    bitten === DISCREPANCY_CLAIMS.length, bitten + ' of ' + DISCREPANCY_CLAIMS.length);
}

/* ---- 11. the SHAPE of the status lines, which is what makes the
       numbers countable at all (PND-183) ----------------------------- */
{
  /* the positive control first: the real document is readable */
  const live = auditDiscrepancyStatus(DISC);
  ok('GREEN every entry of the real document carries a state',
    live.problems.length === 0, live.problems.map((p) => p.detail).join(' | '));
  ok('GREEN and the reader found all of them',
    live.entries.length === (DISC.match(/^### D-/gm) || []).length,
    live.entries.length + ' vs ' + (DISC.match(/^### D-/gm) || []).length);

  /* RED 1: an entry whose status line is deleted. This is the one
     that matters -- it is how the document got uncountable, one
     entry at a time. */
  const firstStatus = /^\*\*Estado:\*\* [A-Z]+/m.exec(DISC);
  ok('the status line was found to mutate', !!firstStatus, 'no status line in the document');
  if (firstStatus) {
    const gone = DISC.slice(0, firstStatus.index) + '**Nota:** sin estado'
      + DISC.slice(firstStatus.index + firstStatus[0].length);
    const res = auditDiscrepancyStatus(gone);
    const bit = res.problems.some((p) => /no machine-readable status/.test(p.what));
    ok('RED an entry with its status line deleted', bit, JSON.stringify(res.problems.slice(0, 1)));
    ok('RED and the refusal names the entry by its id',
      bit && /D-\d+/.test(res.problems[0].detail), JSON.stringify(res.problems.slice(0, 1)));

    /* RED 2: the four shapes that used to be in this document. The
       marker inside the bold is the one eight entries carried. */
    const shaped = DISC.slice(0, firstStatus.index) + '**Estado: CERRADA** el dia tal'
      + DISC.slice(firstStatus.index + firstStatus[0].length);
    const res2 = auditDiscrepancyStatus(shaped);
    ok('RED the old shape, marker inside the bold, is refused',
      res2.problems.some((p) => /no machine-readable status/.test(p.what)),
      JSON.stringify(res2.problems.slice(0, 1)));

    /* RED 3: present, well-formed marker, word that is not a state. */
    const worded = DISC.slice(0, firstStatus.index) + '**Estado:** no traida todavia'
      + DISC.slice(firstStatus.index + firstStatus[0].length);
    const res3 = auditDiscrepancyStatus(worded);
    const bit3 = res3.problems.some((p) => /does not start with a state/.test(p.what));
    ok('RED a status that is prose instead of a state', bit3, JSON.stringify(res3.problems.slice(0, 1)));
    ok('RED and the refusal quotes the word it found',
      bit3 && /"no"/.test(res3.problems.find((p) => /does not start with a state/.test(p.what)).detail),
      JSON.stringify(res3.problems.slice(0, 1)));

    /* RED 4: two status lines in one entry -- the count over the
       document would disagree with the count over its entries. */
    const doubled = DISC.slice(0, firstStatus.index) + firstStatus[0] + '\n**Estado:** ABIERTA'
      + DISC.slice(firstStatus.index + firstStatus[0].length);
    const res4 = auditDiscrepancyStatus(doubled);
    ok('RED an entry with two status lines',
      res4.problems.some((p) => /two status lines/.test(p.what)),
      JSON.stringify(res4.problems.slice(0, 1)));
  }

  /* RED 5: a reader that finds nothing must refuse, never report
     agreement over an empty file. That is the failure mode this
     repository has paid for twice (PND-157, PND-158). */
  const res5 = auditDiscrepancyStatus('# a document that changed shape\n\nno entries here\n');
  ok('RED a document with no entries is a refusal, not a pass',
    res5.problems.length === 1 && /could not read/.test(res5.problems[0].what),
    JSON.stringify(res5.problems));
  ok('and the reader is pure over its text',
    discrepancyEntries('### D-99 -- x\n**Estado:** ABIERTA.\n')[0].status === 'ABIERTA',
    JSON.stringify(discrepancyEntries('### D-99 -- x\n**Estado:** ABIERTA.\n')));
}

console.log(failures ? 'FAILURES: ' + failures : 'the prose numbers gate refuses every planted drift');
process.exit(failures ? 1 : 0);
