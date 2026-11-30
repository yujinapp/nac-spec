#!/usr/bin/env node
/* =====================================================================
   check-changelog-references.mjs -- the section references inside
   js/nac.js confronted against the index of SPEC.md.
   (PND-176, owner decision D-39, 2026-11-30)

   WHY THIS GATE EXISTS. The changelog in the header of js/nac.js
   cites the normative text by section number -- `(sec 3.1)`,
   `(sec 6.2.32)` -- and nothing in this tree had ever confronted
   those numbers against the headings SPEC.md actually has. Measured
   on 2026-11-30: 18 of the 19 references in that changelog name a
   heading the document no longer carries. `sec 3.1` is the clearest
   case and the one that decided the outcome: what the v1.9.0 entry
   called 3.1 lives today in section 17 and, since 2.10, in section
   2.5 -- one old reference pointing at two current ones. Renumbering
   it would not be correcting an index, it would be rewriting a
   historical record, which is what the errata of D-28 decided this
   project does not do.

   SO THE OWNER DECIDED (D-39) option (b): the entries stay as they
   are and the changelog DECLARES, at its entrance, that its section
   numbers are the ones in force when each entry was written. This
   gate is what makes that a rule instead of a comment somebody can
   delete.

   WHAT IS CHECKED, in three parts, each for a different reason:

     A. THE DECLARATION IS PRESENT. The sentinel sentence above the
        changelog must be there. Without it the 18 references are
        back to being unexplained, and a reader follows them to
        headings that do not exist.

     B. THE CHANGELOG HAS NOT MOVED. Its reference counts must equal
        the numbers recorded here. The changelog of js/nac.js stops
        at v1.9.0 -- the v2 line is kept in runtime/CHANGELOG.md --
        so this population is frozen by nature. A change in the count
        means an entry was edited, which is the thing D-39 decided
        against; it is allowed, but not silently.

     C. THE LIVE CODE IS RATCHETED. Below the header, the body of
        js/nac.js carries its own section references in ordinary code
        comments. Those are NOT historical: a comment written today
        pointing at a heading that does not exist sends a reader of
        the current code to nowhere. 57 of them were measured on
        2026-11-30 and registered as PND-181 for the owner, because
        deciding what each one means today is 22 judgements about the
        normative text and not a mechanical edit. This gate does not
        demand those 57 be fixed. It refuses the 58th.

   THE BASELINES BELOW ARE LOAD-BEARING. A ratchet whose number is
   allowed to drift upward on its own is a decoration, so the gate is
   red in BOTH directions: more references than the baseline is a new
   defect, fewer is a baseline that stopped being true. Either way
   the fix is one number in this file, and the output prints it.

   WHAT THIS GATE CANNOT SEE, said plainly: whether a reference that
   RESOLVES points at the right section. `sec 6.2` exists, so it
   passes here; that the v1.7.0 entry meant that 6.2 and not another
   is not something a number can tell. And it reads js/nac.js only --
   the three companion runtime files, SPEC.md's own cross-references
   and the documents under docs/ are a population nobody has counted
   (the blind spot PND-176 declared, narrowed to one file).

   Usage:  node scripts/check-changelog-references.mjs
           node scripts/check-changelog-references.mjs --runtime <p> --spec <p>
   Exit:   0 everything agrees, 1 it does not and the output says how.
   ASCII-only.
   ===================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---- the recorded state, measured 2026-11-30 --------------------- */

const BASELINE = {
  /* A. the sentence that carries D-39. Matched as a whole line
     fragment rather than a regex over the paragraph: a sentinel that
     can be satisfied by accident is not a sentinel. */
  declaration: 'SECTION REFERENCES BELOW ARE THE SPEC NUMBERING THAT WAS IN FORCE',
  /* B. the frozen historical population. */
  changelog: { distinct_unresolved: 13, appearances_unresolved: 18 },
  /* C. the live one, registered as PND-181. */
  body: { distinct_unresolved: 22, appearances_unresolved: 57 },
  /* A floor on the SPEC.md index itself. The failure mode this stops
     is the worst one available to this gate: a heading regex that
     stops matching returns an EMPTY index, every reference becomes
     "unresolved", the counts explode and the gate looks like it
     found a catastrophe -- or, with the comparison written the other
     way, finds nothing and passes. 90 headings on 2026-11-30. */
  spec_headings_floor: 60,
};

/* ---- arguments ---------------------------------------------------- */

function argOf(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i === -1 ? fallback : process.argv[i + 1];
}
const SPEC_PATH = path.resolve(ROOT, argOf('spec', 'SPEC.md'));
const RUNTIME_PATH = path.resolve(ROOT, argOf('runtime', path.join('js', 'nac.js')));

const problems = [];
const notes = [];
const fail = (what) => problems.push(what);
const ok = (what) => notes.push(what);

/* ---- the index of the normative text ------------------------------
   Headings only, anchored at the start of the line, so a section
   number quoted in prose is never mistaken for a heading. */

function specIndex(src) {
  const found = new Set();
  for (const line of src.split(/\r?\n/)) {
    const m = /^#{1,6}\s+([0-9]+(?:\.[0-9]+)*)\.?\s/.exec(line);
    if (m) found.add(m[1]);
  }
  return found;
}

/* ---- the two populations of js/nac.js -----------------------------
   The boundary is found rather than counted: the header comment ends
   at its own ruled terminator, and the changelog begins at the first
   dated entry. Both are REQUIRED to be found -- a boundary this gate
   had to guess would make every count below meaningless. */

function populations(src) {
  const lines = src.split(/\r?\n/);
  /* The header comment is the FIRST comment in the file, so the first
     line that closes a comment closes THAT one -- and that line is
     required to be the ruled terminator. Searching for the ruled line
     directly is the version this gate started with, and its red test
     caught the hole: with the real terminator gone, the search ran on
     and found a LATER ruled line, so the gate reported a boundary 300
     lines into the live code as if it were the end of the changelog.
     A wrong boundary is worse than no boundary, because it comes back
     looking like a measurement. */
  const headerEnd = lines.findIndex((l) => l.indexOf('*/') !== -1);
  const firstEntry = lines.findIndex((l) => /^\s+v[0-9]+\.[0-9]+\.[0-9]+ \(/.test(l));
  if (headerEnd === -1 || !/^\s+=+ \*\/\s*$/.test(lines[headerEnd])) {
    throw new Error('cannot find the end of the header comment in ' + RUNTIME_PATH +
      ': the first comment of the file must close on its ruled terminator, a line of ' +
      '= followed by */, and ' + (headerEnd === -1
        ? 'the file carries no */ at all'
        : 'line ' + (headerEnd + 1) + ' closes it with: ' + lines[headerEnd].trim()) +
      '. Without that boundary there is no line between the historical changelog and ' +
      'the live code, and every count below would be a guess');
  }
  if (firstEntry === -1 || firstEntry > headerEnd) {
    throw new Error('cannot find the first dated changelog entry inside the header ' +
      'comment of ' + RUNTIME_PATH + ' (a line like "   v1.9.0 (2026-05-08) --")');
  }
  const refs = (from, to) => {
    const seen = new Map();
    for (let i = from; i <= to; i++) {
      for (const m of lines[i].matchAll(/sec(?:tion)?\s+([0-9]+(?:\.[0-9]+)*)/g)) {
        if (!seen.has(m[1])) seen.set(m[1], []);
        seen.get(m[1]).push(i + 1);
      }
    }
    return seen;
  };
  return {
    /* The changelog proper: from the first entry to the end of the
       comment. The preamble above it is EXCLUDED on purpose -- the
       declaration itself quotes `sec 3.1` to explain the rule, and a
       gate that counted its own sentinel as a defect would be
       unusable. */
    changelog: refs(firstEntry, headerEnd),
    body: refs(headerEnd + 1, lines.length - 1),
    declaration_region: lines.slice(0, firstEntry).join('\n'),
  };
}

function split(seen, index) {
  const unresolved = [];
  let appearances = 0;
  let unresolvedAppearances = 0;
  for (const [num, where] of seen) {
    appearances += where.length;
    if (!index.has(num)) {
      unresolved.push({ num, where });
      unresolvedAppearances += where.length;
    }
  }
  unresolved.sort((a, b) => b.where.length - a.where.length || (a.num < b.num ? -1 : 1));
  return {
    distinct: seen.size, appearances,
    distinct_unresolved: unresolved.length,
    appearances_unresolved: unresolvedAppearances,
    unresolved,
  };
}

/* ---- the check ----------------------------------------------------- */

let spec, runtime;
try {
  spec = fs.readFileSync(SPEC_PATH, 'utf8');
  runtime = fs.readFileSync(RUNTIME_PATH, 'utf8');
} catch (e) {
  console.error('FAIL  cannot read an input: ' + e.message);
  process.exit(1);
}

const index = specIndex(spec);
if (index.size < BASELINE.spec_headings_floor) {
  console.error('FAIL  ' + path.relative(ROOT, SPEC_PATH) + ' yielded only ' + index.size +
    ' numbered headings and at least ' + BASELINE.spec_headings_floor + ' were expected.');
  console.error('      This gate refuses rather than reporting: an index that came back');
  console.error('      short turns every reference below into a false finding, and an');
  console.error('      index that came back EMPTY would make this gate pass or explode');
  console.error('      depending on which way the comparison was written.');
  process.exit(1);
}

let pops;
try {
  pops = populations(runtime);
} catch (e) {
  console.error('FAIL  ' + e.message);
  process.exit(1);
}

const changelog = split(pops.changelog, index);
const body = split(pops.body, index);

/* A. the declaration */
if (pops.declaration_region.indexOf(BASELINE.declaration) === -1) {
  fail('the changelog of ' + path.relative(ROOT, RUNTIME_PATH) + ' does not declare that ' +
    'its section numbers are the ones in force when each entry was written.\n' +
    '      Owner decision D-39 (2026-11-30, PND-176) is that the ' + changelog.appearances_unresolved +
    ' references\n' +
    '      which no longer resolve STAY, and that the changelog says so at its entrance.\n' +
    '      Expected this sentence above the first dated entry:\n' +
    '        ' + BASELINE.declaration);
} else {
  ok('the changelog declares its numbering (D-39)');
}

/* B. the frozen population */
function ratchet(label, got, want, extra) {
  if (got.appearances_unresolved === want.appearances_unresolved &&
      got.distinct_unresolved === want.distinct_unresolved) {
    ok(label + ': ' + got.appearances_unresolved + ' unresolved references over ' +
      got.distinct_unresolved + ' distinct sections, unchanged (of ' + got.appearances +
      ' references over ' + got.distinct + ')');
    return;
  }
  const grew = got.appearances_unresolved > want.appearances_unresolved ||
               got.distinct_unresolved > want.distinct_unresolved;
  fail(label + ': ' + (grew ? 'MORE' : 'fewer') + ' references that do not resolve than this gate records.\n' +
    '      recorded  ' + want.appearances_unresolved + ' appearances over ' + want.distinct_unresolved + ' distinct sections\n' +
    '      measured  ' + got.appearances_unresolved + ' appearances over ' + got.distinct_unresolved + ' distinct sections\n' +
    (grew
      ? '      A reference that names a heading SPEC.md does not have sends its reader\n' +
        '      nowhere. Point it at a section that exists, or -- if this is a historical\n' +
        '      entry -- say so and raise the number in scripts/check-changelog-references.mjs.\n'
      : '      Fewer is progress, and the number in scripts/check-changelog-references.mjs\n' +
        '      stopped being true. Lower it to what is measured above, in the same commit.\n') +
    (extra || '') +
    '      what does not resolve now:\n' +
    got.unresolved.map((u) => '        sec ' + u.num + ' x' + u.where.length +
      '  line' + (u.where.length > 1 ? 's' : '') + ' ' + u.where.slice(0, 10).join(', ')).join('\n'));
}

ratchet('the historical changelog', changelog, BASELINE.changelog,
  '      The changelog in this header stops at v1.9.0 and is a historical record:\n' +
  '      a change here means an entry was edited.\n');
ratchet('the live code comments', body, BASELINE.body,
  '      These are not historical (PND-181): they are comments beside the code as it\n' +
  '      is today, so a reader of the current source follows them.\n');

/* ---- report -------------------------------------------------------- */

console.log('changelog section references -- ' + path.relative(ROOT, RUNTIME_PATH) +
  ' against the index of ' + path.relative(ROOT, SPEC_PATH) + ' (' + index.size + ' headings)\n');
for (const n of notes) console.log('ok    ' + n);
for (const p of problems) console.log('FAIL  ' + p);

if (problems.length) {
  console.log('\n' + problems.length + ' problem' + (problems.length > 1 ? 's' : '') + '.');
  process.exit(1);
}
console.log('\nOK  the declaration is in place and neither population moved.');
