#!/usr/bin/env node
/* check-attribute-registries.mjs -- the THREE places the attribute
   vocabulary lives, confronted against each other. (v2.10.0,
   PND-175, 2026-11-28)

   WHY THIS GATE EXISTS, measured rather than argued. The role
   vocabulary has had a gate since 2.8.0 and nine registries agree.
   The ATTRIBUTE vocabulary had none, and on 2026-11-28 the three
   places it lives were confronted for the first time:

     1. SPEC.md 2.5 -- the normative tables.              BY HAND.
     2. js/nac.js + the three companion runtime files -- what the
        runtime actually reads from a document and writes onto one.
     3. attributes[] of api/latest/contract.json -- derived from (2)
        by scripts/build-contract-api.mjs, published, and signed into
        the contract chain.

   None of the three agreed. The runtime read 44 attributes. The
   contract published 49, from a whole-file regex blind to comments,
   which is why `data-nac-confirmation-message` -- announced in the
   v1.9.0 changelog as a host-side attribute and READ BY NOTHING in
   any version since -- was published as machine-readable contract.
   And the normative text named ELEVEN, one of which
   (`data-nac-hint`) has never existed in the runtime: the attribute
   that does exist is `data-nac-a11y-hint`, which the text never
   named. An adopter following the document got nothing.

   WHAT IS CHECKED, and in which direction:

     A. every attribute the runtime READS is declared in 2.5.1.
        The hole PND-175 found: the code consumes what the document
        does not publish, so an adopter is guessing.
     B. every attribute 2.5.1 declares is READ by the runtime.
        The `data-nac-hint` shape: a promise with no consumer is
        worse than silence, because an author can follow it exactly
        and get nothing.
     C. the same two directions for 2.5.2 and the attributes the
        runtime only WRITES.
     D. attributes[] of the published contract == the union of the
        two tables. The contract is the machine-readable half of
        this section; a machine believes it.

   WHAT IS NOT CHECKED, said plainly: the MEANING column. This gate
   confronts the set of names. A wrong description in a row is a
   documentation defect this gate cannot see.

   Exit 0 = the three agree. Exit 1 = they do not, and the output
   says which pair and which attributes.                          */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attributeVocabulary } from './runtime-attributes.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const problems = [];
const notes = [];
const fail = (what, detail) => problems.push({ what, detail });
const ok = (what, detail) => notes.push({ what, detail });

/* ---- 1: the normative tables ------------------------------------
   Anchored on the subsection headings and read as table rows, so
   prose elsewhere in the document that happens to name an attribute
   is not mistaken for a declaration -- which is the whole reason
   this vocabulary drifted. Throws rather than returning a short
   list: a SHORT list is the defect arriving as a pass. */
function specTable(spec, heading, floor) {
  /* The heading is matched WHOLE and required to be unique. A prefix
     match is how this gate first passed its own red test: the case
     renamed "### 2.5.1" to "### 2.5.1x", indexOf still found it, and
     the gate read a table whose section no longer existed. An anchor
     that matches something other than what it names is the failure
     mode the role gate already paid for. */
  const anchors = [...spec.matchAll(
    new RegExp('^### ' + heading.replace(/[.]/g, '\\.') + '(?=[ \\t]|$)', 'gm'))];
  if (!anchors.length) throw new Error('cannot find the heading "### ' + heading
    + '" in SPEC.md -- the normative table it names cannot be read');
  if (anchors.length > 1) throw new Error('the heading "### ' + heading
    + '" appears ' + anchors.length + ' times in SPEC.md -- an ambiguous anchor'
    + ' cannot be read reliably');
  const start = anchors[0].index;
  const next = spec.indexOf('\n### ', start + 1);
  const end = spec.indexOf('\n## ', start + 1);
  const stop = [next, end].filter((x) => x > 0).sort((a, b) => a - b)[0];
  const body = spec.slice(start, stop < 0 ? spec.length : stop);
  const out = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^\|\s*`(data-nac-[a-z0-9-]+)`\s*\|/);
    if (m && !out.includes(m[1])) out.push(m[1]);
  }
  if (out.length < floor) {
    throw new Error('"### ' + heading + '" yielded only ' + out.length
      + ' attribute rows (floor ' + floor + ') -- the table is not being read');
  }
  return out;
}

const SPEC = read('SPEC.md');
const declaredRead = specTable(SPEC, '2.5.1', 20);
const declaredWritten = specTable(SPEC, '2.5.2', 3);

const overlap = declaredRead.filter((a) => declaredWritten.includes(a));
if (overlap.length) {
  fail('2.5.1 and 2.5.2 declare the same attribute',
    overlap.join(', ') + '. The two tables are a partition: an attribute the '
    + 'runtime reads belongs to 2.5.1 even when the runtime also maintains it, '
    + 'and 2.5.2 is reserved for the ones no primitive reads back.');
} else {
  ok('2.5.1 and 2.5.2 are a partition',
    declaredRead.length + ' read + ' + declaredWritten.length + ' written = '
    + (declaredRead.length + declaredWritten.length) + ' declared');
}

/* ---- 2: the runtime --------------------------------------------- */
const vocab = attributeVocabulary();
const runtimeRead = vocab.authored.map((e) => e.attr);
const runtimeWritten = vocab.maintained.map((e) => e.attr);

if (vocab.mentionOnly.length) {
  fail('the runtime names an attribute it neither reads nor writes',
    vocab.mentionOnly.map((e) => e.attr + ' (' + e.where.join(', ') + ')').join('; ')
    + '. Once comments are stripped, every surviving occurrence is a consumer or a '
    + 'producer. One that is neither is a name in a string -- and a name in a string '
    + 'is what put data-nac-confirmation-message into the published contract.');
} else {
  ok('every data-nac-* occurrence in the runtime is a read or a write',
    (runtimeRead.length + runtimeWritten.length) + ' attributes classified, 0 unclassified');
}

/* ---- A + B: the read half, both directions ---------------------- */
{
  const undeclared = runtimeRead.filter((a) => !declaredRead.includes(a));
  const unconsumed = declaredRead.filter((a) => !runtimeRead.includes(a));
  if (undeclared.length || unconsumed.length) {
    fail('SPEC.md 2.5.1 vs the attributes the runtime reads',
      (undeclared.length ? 'READ by the runtime and declared NOWHERE: '
        + undeclared.join(', ') + '. An adopter who writes it depends on something '
        + 'the contract does not promise; one who does not write it sees a primitive '
        + 'behave differently without knowing why. ' : '')
      + (unconsumed.length ? 'DECLARED in 2.5.1 and read by nothing: '
        + unconsumed.join(', ') + '. This is the data-nac-hint shape: an author can '
        + 'follow the document exactly and get nothing. ' : ''));
  } else {
    ok('SPEC.md 2.5.1 == the attributes the runtime reads',
      declaredRead.length + ' attributes, both directions');
  }
}

/* ---- C: the written half, both directions ----------------------- */
{
  const undeclared = runtimeWritten.filter((a) => !declaredWritten.includes(a));
  const unwritten = declaredWritten.filter((a) => !runtimeWritten.includes(a));
  if (undeclared.length || unwritten.length) {
    fail('SPEC.md 2.5.2 vs the attributes the runtime writes',
      (undeclared.length ? 'WRITTEN by the runtime and declared NOWHERE: '
        + undeclared.join(', ') + '. An author cannot know the name is taken. ' : '')
      + (unwritten.length ? 'DECLARED as reserved in 2.5.2 and written by nothing: '
        + unwritten.join(', ') + '. Reserving a name the runtime does not use takes '
        + 'it away from authors for no reason. ' : ''));
  } else {
    ok('SPEC.md 2.5.2 == the attributes the runtime writes',
      declaredWritten.length + ' attributes, both directions');
  }
}

/* ---- D: the published contract ---------------------------------- */
{
  const declared = [...declaredRead, ...declaredWritten].sort();
  const contract = JSON.parse(read('api/latest/contract.json'));
  const published = contract.attributes || [];
  if (!published.length) {
    fail('api/latest/contract.json publishes no attributes',
      'the attributes array is absent or empty, so the machine-readable half of '
      + 'section 2.5 does not exist. Rebuild with node scripts/build-contract-api.mjs --write.');
  } else {
    const seen = new Set();
    const dup = published.filter((a) => (seen.has(a) ? true : (seen.add(a), false)));
    const extra = [...seen].filter((a) => !declared.includes(a));
    const missing = declared.filter((a) => !seen.has(a));
    if (dup.length || extra.length || missing.length) {
      fail('api/latest/contract.json attributes[] vs SPEC.md 2.5',
        (dup.length ? 'published more than once: ' + [...new Set(dup)].join(', ') + '. ' : '')
        + (extra.length ? 'published and declared in neither table: ' + extra.join(', ')
          + '. The contract is derived from the runtime source, so a name here that the '
          + 'tables do not carry means the derivation picked up something that is not a '
          + 'consumer -- a comment, or a name inside a message. ' : '')
        + (missing.length ? 'declared in 2.5 and NOT published: ' + missing.join(', ')
          + '. A consumer enumerating the vocabulary from the contract would not find it. ' : '')
        + 'Rebuild with node scripts/build-contract-api.mjs --write.');
    } else {
      ok('api/latest/contract.json attributes[] == SPEC.md 2.5',
        published.length + ' attributes, each published exactly once');
    }
  }
}

/* ---- report ----------------------------------------------------- */
for (const n of notes) {
  console.log('  OK    ' + n.what);
  if (n.detail) console.log('        ' + n.detail);
}
if (problems.length) {
  console.error('');
  for (const p of problems) {
    console.error('  FAIL  ' + p.what);
    console.error('        ' + p.detail);
  }
  console.error('\nAttribute registry gate FAILED: ' + problems.length + ' divergence(s).');
  process.exit(1);
}
console.log('\nAttribute registry gate PASSED: '
  + (declaredRead.length + declaredWritten.length)
  + ' attributes agree across the normative tables, the runtime and the published contract.');
