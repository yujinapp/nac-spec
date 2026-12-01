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

        RE-MEASURED 2026-12-01, surveying PND-181 for the owner, and
        the number moved for a reason that was this gate's fault and
        not the tree's: SIX of those 22 are not SPEC references at
        all. A comment that reads `RFC sec 5.9` cites RFC V24-04,
        where 5.9 exists and carries the exact subject of the comment
        beside it; this gate attributed it to SPEC.md, found no 5.9,
        and reported it as a defect. So a citation is now classified
        by the token immediately BEFORE `sec`, and each class is
        confronted against the document it names. The classifier has
        to anchor there and nowhere else, because the line
        `v2.5 / RFC V24-01: ... (spec sec 7.4)` mentions an RFC and
        cites the SPEC -- a rule written as "the line mentions RFC"
        would get that one wrong in the opposite direction. The live
        population the owner decides about is 16 distinct references
        over 51 appearances; the 11 RFC citations of the body all
        resolve.

        AND THEN THE OWNER DECIDED (D-41, 2026-12-01): option (b2),
        over the (a) the paragraph above argues against. A live
        citation names its section by TITLE and the number
        accompanies it -- SPEC "Event detail shape" (6.1) -- and
        where the normative text has no such section the citation
        SAYS SO instead of pointing at a number that does not exist.
        All 51 were rewritten that way, which is why the baseline of
        this population is now ZERO: this gate refuses the FIRST one
        and not the 52nd. Part F below is the other half of the same
        decision, and the half that makes it hold.

     D. THE COMPANION RUNTIME FILES. js/nac.js is the product but not
        all of it: three more files ship in the package and carry
        their own citations. Measured the same day: 13 references, of
        which ONE did not resolve (`sec 18.4` -- SPEC.md has 18 and
        no 18.4). It was rewritten under D-41, so this baseline is
        zero as well.

     E. SPEC.MD'S OWN CROSS-REFERENCES. The normative text cites
        itself 123 times over 46 distinct sections and TWO of those
        do not resolve -- both of them added with the attribute
        vocabulary of 2.10, and both naming the same two numbers the
        runtime cites most: `(section 3.1 of the runtime notes)` and
        `(section 7.4)`. A dead self-reference in the normative text
        is a reader of the specification sent nowhere by the
        specification, so it is counted here and ratcheted. Both were
        corrected under D-41 and this baseline is zero -- the same
        move D-37 made when `data-nac-hint` turned out never to have
        existed: the DOCUMENT is what gets corrected, which is
        working agreement rule 10 applied and not an exception to it.

     F. THE PAIRED CITATIONS, CONFRONTED BOTH WAYS. Every
        `SPEC "<title>" (<number>)` of the published code and of the
        normative text is resolved against the index: the number must
        be a heading, AND that heading's title must be the one cited.
        A bare number can only be wrong in one way -- it does not
        exist, which is parts B to E. A pair can be wrong in the way
        that actually happens here: the number still exists and now
        names a different section. That is exactly what D-39
        measured on the historical changelog, where one `sec 3.1`
        pointed at two different sections of today, and it is the
        failure a title makes visible. The population carries a FLOOR
        for the same reason the heading index does: a regex that
        stopped matching would find zero pairs, confront nothing and
        pass green.

   THE BASELINES BELOW ARE LOAD-BEARING. A ratchet whose number is
   allowed to drift upward on its own is a decoration, so the gate is
   red in BOTH directions: more references than the baseline is a new
   defect, fewer is a baseline that stopped being true. Either way
   the fix is one number in this file, and the output prints it.

   WHAT THIS GATE CANNOT SEE, said plainly: whether a reference that
   RESOLVES points at the right section. `sec 6.2` exists, so it
   passes here; that the v1.7.0 entry meant that 6.2 and not another
   is not something a number can tell. Nor which RFC an unnamed
   `RFC sec 5.9` means: the class resolves against the union of the
   three RFCs in the tree, so a number that exists in any of them
   passes. And the documents under docs/ are still a population
   nobody has counted -- that is what remains of the blind spot
   PND-176 declared, now that parts D and E took the published code
   and the normative text out of it.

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
  changelog_rfc: { distinct_unresolved: 0, appearances_unresolved: 0 },
  /* C. the live one. Was recorded as 22 over 57 until 2026-12-01,
     when six RFC citations stopped being counted as SPEC sections
     that do not resolve, then as 16 over 51 for the hours PND-181
     waited on the owner. ZERO since D-41: every one of them now
     names its section by title, or declares that the normative text
     has none. Zero is the only baseline that makes this a gate
     rather than a record. */
  body: { distinct_unresolved: 0, appearances_unresolved: 0 },
  body_rfc: { distinct_unresolved: 0, appearances_unresolved: 0 },
  /* D. the three companion runtime files, as one population: they
     ship together and one unresolved reference is one defect
     wherever it sits. */
  companions: { distinct_unresolved: 0, appearances_unresolved: 0 },
  companions_rfc: { distinct_unresolved: 0, appearances_unresolved: 0 },
  /* E. the normative text citing itself. Zero since D-41. */
  spec_self: { distinct_unresolved: 0, appearances_unresolved: 0 },
  /* A floor on the SPEC.md index itself. The failure mode this stops
     is the worst one available to this gate: a heading regex that
     stops matching returns an EMPTY index, every reference becomes
     "unresolved", the counts explode and the gate looks like it
     found a catastrophe -- or, with the comparison written the other
     way, finds nothing and passes. 90 headings on 2026-11-30. */
  spec_headings_floor: 60,
  /* The same floor for the other index. 46 headings over the three
     RFCs on 2026-12-01; a regex that stopped matching would turn
     every RFC citation into a finding. */
  rfc_headings_floor: 30,
  /* F. the floor under the paired citations. 31 pairs on 2026-12-01,
     the day D-41 rewrote the 54 sites. The floor is what stops the
     cheapest failure available to part F: a pair regex that stops
     matching finds nothing, has nothing to confront, and reports
     that everything agrees. */
  pairs_floor: 24,
};

/* The documents an RFC citation can name. Listed rather than globbed:
   a gate whose inputs depend on a directory listing changes what it
   measures when somebody adds a file. */
const RFC_PATHS = [
  'docs/RFC_V24-04.md',
  'rfcs/RFC-V24-04-snapshot-versioning.md',
  'rfcs/RFC-V26-01-plugin-extension-hooks.md',
];

/* The companion runtime files of part D. */
const COMPANION_PATHS = [
  'js/nac-v2-extensions.js',
  'js/nac-mcp-interop.js',
  'js/nac-chat-client.js',
];

/* One citation. The optional first group is what classifies it, and it
   only matches when the RFC token is immediately before `sec`. */
const CITATION = /(RFC(?:\s+[A-Z][A-Z0-9-]*)?\s+)?sec(?:tion)?\s+([0-9]+(?:\.[0-9]+)*)/g;

/* One PAIRED citation, the form D-41 put in the tree. The quoted title
   is required to sit immediately after the anchor word -- `SPEC` in
   the code, `section` inside the normative text, where saying SPEC
   about itself reads wrong -- so an ordinary quoted string followed by
   a parenthesised number is never mistaken for a citation. */
const PAIR = /\b(?:SPEC|section)\s+"([^"]{3,70})"\s+\(([0-9]+(?:\.[0-9]+)*)\)/g;

/* A title as it is compared. Backticks go because a heading can carry
   them and a citation of it may not; a trailing parenthetical goes
   because headings date themselves (`(v2.8)`, `(since 2.1)`) and a
   citation should not have to repeat the version a section was added
   in. The SAME normaliser runs on both sides, which is what makes
   `Runtime: \`NAC.validate_global()\`` and
   `Runtime: NAC.validate_global()` the same title. */
function normTitle(s) {
  return s.replace(/`/g, '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
}

/* The index of part F: number -> normalised heading title. Built with
   the same anchored regex as specIndex, so the two cannot disagree
   about what a heading is. */
function specTitles(src) {
  const out = new Map();
  for (const line of src.split(/\r?\n/)) {
    const m = /^#{1,6}\s+([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$/.exec(line);
    if (m) out.set(m[1], normTitle(m[2]));
  }
  return out;
}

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

/* The union of the heading indices of several documents, for the RFC
   class: an unnamed `RFC sec 5.9` names no file, so the only honest
   reading is "a section of one of the RFCs this tree carries". */
function unionIndex(paths) {
  const all = new Set();
  for (const rel of paths) {
    for (const num of specIndex(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'))) {
      all.add(num);
    }
  }
  return all;
}

/* Every citation in a span of lines, split into the two classes. The
   same scanner serves js/nac.js, the companions and SPEC.md, so a
   population cannot be measured by a rule the others do not use. */
function scan(lines, from, to) {
  const out = { spec: new Map(), rfc: new Map() };
  for (let i = from; i <= to; i++) {
    for (const m of lines[i].matchAll(CITATION)) {
      const bucket = m[1] ? out.rfc : out.spec;
      if (!bucket.has(m[2])) bucket.set(m[2], []);
      bucket.get(m[2]).push(i + 1);
    }
  }
  return out;
}

/* A whole file, for the populations that have no internal boundary. */
function scanFile(rel) {
  const lines = fs.readFileSync(path.resolve(ROOT, rel), 'utf8').split(/\r?\n/);
  return scan(lines, 0, lines.length - 1);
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
  const refs = (from, to) => scan(lines, from, to);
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

let spec, runtime, rfcIndex;
try {
  spec = fs.readFileSync(SPEC_PATH, 'utf8');
  runtime = fs.readFileSync(RUNTIME_PATH, 'utf8');
  rfcIndex = unionIndex(RFC_PATHS);
} catch (e) {
  console.error('FAIL  cannot read an input: ' + e.message);
  process.exit(1);
}

const index = specIndex(spec);
if (rfcIndex.size < BASELINE.rfc_headings_floor) {
  console.error('FAIL  the three RFCs yielded only ' + rfcIndex.size + ' numbered headings' +
    ' and at least ' + BASELINE.rfc_headings_floor + ' were expected.');
  console.error('      Same reason as the SPEC.md floor below: an index that came back');
  console.error('      short turns every RFC citation of the runtime into a false finding.');
  process.exit(1);
}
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

const changelog = split(pops.changelog.spec, index);
const changelogRfc = split(pops.changelog.rfc, rfcIndex);
const body = split(pops.body.spec, index);
const bodyRfc = split(pops.body.rfc, rfcIndex);

/* D. the three companions as ONE population: they ship together, and
   one unresolved citation is one defect wherever it sits. Each site
   keeps its file name so the refusal points at a file and not at a
   line number with no document. */
const companionScan = { spec: new Map(), rfc: new Map() };
for (const rel of COMPANION_PATHS) {
  const one = scanFile(rel);
  for (const cls of ['spec', 'rfc']) {
    for (const [num, where] of one[cls]) {
      if (!companionScan[cls].has(num)) companionScan[cls].set(num, []);
      for (const ln of where) companionScan[cls].get(num).push(rel + ':' + ln);
    }
  }
}
const companions = split(companionScan.spec, index);
const companionsRfc = split(companionScan.rfc, rfcIndex);

/* E. the normative text citing itself. */
const specSelf = split(scanFile(path.relative(ROOT, SPEC_PATH)).spec, index);

/* F. the paired citations of D-41, in both directions. The files are
   the union of the populations above: the runtime, its three
   companions and the normative text. */
const titles = specTitles(spec);
const pairSites = [];
for (const rel of [path.relative(ROOT, RUNTIME_PATH), ...COMPANION_PATHS,
                   path.relative(ROOT, SPEC_PATH)]) {
  const lines = fs.readFileSync(path.resolve(ROOT, rel), 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const m of line.matchAll(PAIR)) {
      pairSites.push({ where: rel + ':' + (i + 1), title: m[1], num: m[2] });
    }
  });
}
const pairWrong = pairSites.filter((p) => {
  const heading = titles.get(p.num);
  return heading === undefined || heading !== normTitle(p.title);
});

if (pairSites.length < BASELINE.pairs_floor) {
  console.error('FAIL  only ' + pairSites.length + ' paired citations were found and at ' +
    'least ' + BASELINE.pairs_floor + ' were expected.');
  console.error('      The pair form -- SPEC "<title>" (<number>) -- is owner decision');
  console.error('      D-41, and this gate refuses rather than reporting for the same');
  console.error('      reason as the heading floors above: a scanner that came back');
  console.error('      empty would have nothing to confront and would pass green.');
  process.exit(1);
}

if (pairWrong.length) {
  fail('paired citations that do not agree with the index of ' +
    path.relative(ROOT, SPEC_PATH) + ': ' + pairWrong.length + ' of ' + pairSites.length + '.\n' +
    '      Owner decision D-41 (2026-12-01, PND-181) is that a live citation names\n' +
    '      its section by TITLE and the number accompanies it, so that a renumbering\n' +
    '      lands here instead of sending a reader nowhere in silence. Either the\n' +
    '      number moved and the citation did not, or the title is not the one that\n' +
    '      heading carries.\n' +
    pairWrong.map((p) => {
      const heading = titles.get(p.num);
      return '        ' + p.where + '\n' +
        '          cited   "' + p.title + '" (' + p.num + ')\n' +
        '          heading ' + (heading === undefined
          ? 'NONE -- ' + path.relative(ROOT, SPEC_PATH) + ' has no section ' + p.num
          : '"' + heading + '"');
    }).join('\n'));
} else {
  ok('the paired citations of D-41: ' + pairSites.length +
    ', every title agreeing with its number');
}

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
  '      These are not historical: they are comments beside the code as it is\n' +
  '      today, so a reader of the current source follows them. D-41 took this\n' +
  '      population to zero, so the citation to write is the pair form:\n' +
  '        SPEC "Event detail shape" (6.1)\n' +
  '      and, where the normative text has no such section, a comment that says\n' +
  '      so -- "runtime-only; SPEC does not declare it" -- instead of a number.\n');
ratchet('the changelog RFC citations', changelogRfc, BASELINE.changelog_rfc,
  '      An RFC citation is confronted against the three RFCs of this tree and not\n' +
  '      against SPEC.md.\n');
ratchet('the live RFC citations', bodyRfc, BASELINE.body_rfc,
  '      All eleven of these resolve today, which is why they stopped being counted\n' +
  '      as SPEC sections that do not exist (part C of this gate header).\n');
ratchet('the companion runtime files', companions, BASELINE.companions,
  '      ' + COMPANION_PATHS.join(', ') + '\n' +
  '      ship in the package beside js/nac.js.\n');
ratchet('the companion RFC citations', companionsRfc, BASELINE.companions_rfc, '');
ratchet('SPEC.md citing itself', specSelf, BASELINE.spec_self,
  '      A dead self-reference in the normative text is a reader of the\n' +
  '      specification sent nowhere by the specification. The two recorded here\n' +
  '      are PND-181 territory: what 3.1 and 7.4 mean today is the owner call.\n');

/* ---- report -------------------------------------------------------- */

console.log('section references of the published code and the normative text, against ' +
  path.relative(ROOT, SPEC_PATH) + ' (' + index.size + ' headings) and the three RFCs (' +
  rfcIndex.size + ' headings)\n');
for (const n of notes) console.log('ok    ' + n);
for (const p of problems) console.log('FAIL  ' + p);

if (problems.length) {
  console.log('\n' + problems.length + ' problem' + (problems.length > 1 ? 's' : '') + '.');
  process.exit(1);
}
console.log('\nOK  the declaration is in place, none of the eight populations moved, and\n' +
  '    every one of the ' + pairSites.length + ' paired citations agrees with the index.');
