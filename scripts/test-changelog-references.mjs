#!/usr/bin/env node
/* =====================================================================
   test-changelog-references.mjs -- behaviour tests for
   scripts/check-changelog-references.mjs. (PND-176, D-39, 2026-11-30)

   WHY. The gate under test guards a decision rather than a
   calculation: the owner decided (D-39) that 18 section references
   in the changelog of js/nac.js stay as they are and that the
   changelog declares why, and that the 57 in the live code are
   ratcheted rather than fixed today. A decision kept by a comment
   nobody has ever seen enforced is not kept.

   So every case below plants ONE real divergence in a throwaway copy
   of the three files involved and asserts the gate refuses it AND
   names what it refused. The control case asserts the untouched copy
   is green, which is what makes the rest mean anything.

   FOUR POPULATIONS WERE ADDED 2026-12-01 and they bring the cases
   that matter most here, because the cheapest way to make a ratchet
   go green is to stop measuring something. An RFC citation is no
   longer counted as a SPEC section that does not resolve -- that
   change REMOVED six findings, so there is a case asserting the RFC
   class is still confronted (a new RFC citation that resolves
   nowhere is refused) and a case asserting the classifier anchors on
   the token before `sec` and not on the line (a line that mentions
   an RFC and cites the spec still counts as a spec citation). Plus
   one case per new population: a companion runtime file, and the
   normative text citing itself.

   Three of the cases are about the gate's own failure modes rather
   than the tree's, and they are the ones worth having: a heading
   index that comes back empty, and a boundary between the historical
   changelog and the live code that cannot be found. Both would
   otherwise produce a number that looks like a measurement and is
   not.

   Usage:  node scripts/test-changelog-references.mjs
   Exit:   0 every case behaved, 1 any case did not
   ASCII-only.
   ===================================================================== */

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync,
         existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-changelog-references.mjs';
const RUNTIME = 'js/nac.js';
const SPEC = 'SPEC.md';
const COMPANION = 'js/nac-v2-extensions.js';
const COMPANIONS = [COMPANION, 'js/nac-mcp-interop.js', 'js/nac-chat-client.js'];
const RFCS = ['docs/RFC_V24-04.md', 'rfcs/RFC-V24-04-snapshot-versioning.md',
              'rfcs/RFC-V26-01-plugin-extension-hooks.md'];

let passed = 0;
const failures = [];

console.log('changelog section references gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: nothing in this tree');
  console.log('         confronts the changelog references against the index of');
  console.log('         SPEC.md, so every behaviour below is unmet.');
  process.exit(1);
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac-changelog-refs-'));
  for (const rel of [GATE, RUNTIME, SPEC, ...COMPANIONS, ...RFCS]) {
    const dest = join(dir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(ROOT, rel), dest);
  }
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [join(dir, GATE)], {
    cwd: dir, encoding: 'utf8',
  });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patch(dir, rel, from, to) {
  const p = join(dir, rel);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) === -1) {
    throw new Error('the anchor for this case is not in ' + rel + ': ' + from.slice(0, 60));
  }
  writeFileSync(p, src.replace(from, to));
}

function check(name, expect, mutate) {
  const dir = sandbox();
  try {
    if (mutate) mutate(dir);
    const r = run(dir);
    const wantRed = expect.code !== 0;
    const okCode = r.code === expect.code;
    const okText = (expect.says || []).every((s) => r.out.indexOf(s) !== -1);
    if (okCode && okText) {
      passed++;
      console.log('ok       ' + name);
    } else {
      failures.push(name);
      console.log('FAILED   ' + name);
      if (!okCode) {
        console.log('         expected exit ' + expect.code + ' (' +
          (wantRed ? 'refuse' : 'accept') + ') and it exited ' + r.code);
      }
      if (!okText) {
        console.log('         expected the output to name: ' +
          (expect.says || []).filter((s) => r.out.indexOf(s) === -1).join(' | '));
      }
      console.log('         ---- what it said ----');
      console.log(r.out.split('\n').map((l) => '         ' + l).join('\n'));
    }
  } catch (e) {
    failures.push(name);
    console.log('FAILED   ' + name + ' (the case itself broke: ' + e.message + ')');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* ---- 1. the control ------------------------------------------------
   Without this one green, every red below could be the sandbox and
   not the mutation. */
check('an untouched copy of this tree is accepted', { code: 0, says: [
  'none of the eight populations moved',
  'the companion runtime files',
  'SPEC.md citing itself',
] });

/* ---- 2. the declaration, which is the decision itself -------------- */
check('a changelog that stopped declaring its numbering is refused', { code: 1, says: [
  'does not declare that its section numbers are the ones in force',
  'D-39',
] }, (dir) => {
  patch(dir, RUNTIME,
    'SECTION REFERENCES BELOW ARE THE SPEC NUMBERING THAT WAS IN FORCE',
    'Section references below are fine, trust me, they are in force');
});

/* ---- 3. the ratchet upward, which is what this gate is FOR ----------
   A comment added today pointing at a heading SPEC.md does not have.
   99.9 is chosen because no plausible future section carries it, so
   this case cannot start passing because the document grew. */
check('a NEW live reference that does not resolve is refused', { code: 1, says: [
  'the live code comments',
  'MORE references that do not resolve',
  'sec 99.9',
] }, (dir) => {
  const p = join(dir, RUNTIME);
  writeFileSync(p, readFileSync(p, 'utf8') +
    '\n/* a comment added by test-changelog-references.mjs (sec 99.9) */\n');
});

/* ---- 4. the ratchet downward, so the number cannot rot -------------
   The population shrinks legitimately the day somebody fixes one of
   the 57. The gate must still be red, because the number recorded in
   it stopped being true -- and it must say which direction. */
check('a live reference that was FIXED is refused until the number follows', { code: 1, says: [
  'the live code comments',
  'fewer references that do not resolve',
  'Lower it to what is measured above',
] }, (dir) => {
  /* `section 9.4` appears exactly once in the whole file and does not
     resolve; section 9 does. Rewriting that one reference is the
     smallest legitimate fix available. It replaced `sec 8.2` here on
     2026-12-01: that one is an RFC citation, it resolves against RFC
     V24-04, and rewriting it would now move a different population. */
  patch(dir, RUNTIME, 'section 9.4', 'section 9');
});

/* ---- 5. the historical population, frozen by nature ---------------- */
check('an EDITED changelog entry is refused, separately from the live code', { code: 1, says: [
  'the historical changelog',
  'a change here means an entry was edited',
] }, (dir) => {
  /* The v1.9.0 entry cites sec 3.1 five times. Renumbering one of
     them to a section that exists is exactly option (a), which the
     owner did not choose; the gate must notice. */
  patch(dir, RUNTIME, 'sort_hints_by_priority, set_hint_priority      (sec 3.1)',
    'sort_hints_by_priority, set_hint_priority      (sec 17)');
});

/* ---- 6. the gate's own worst failure mode --------------------------
   If the heading regex stops matching, the index comes back empty,
   every reference becomes "unresolved" and the counts explode. The
   gate must refuse on the FLOOR and say so, not report a
   catastrophe it invented. */
check('a SPEC.md whose index cannot be read is refused on the floor', { code: 1, says: [
  'numbered headings and at least',
  'refuses rather than reporting',
] }, (dir) => {
  const p = join(dir, SPEC);
  const kept = readFileSync(p, 'utf8').split(/\r?\n/)
    .filter((l) => !/^#{1,6}\s+[0-9]/.test(l)).join('\n');
  writeFileSync(p, kept);
});

/* ---- 7 and 8. the boundary -----------------------------------------
   Everything this gate reports depends on knowing where the
   historical changelog ends and the live code begins. A boundary it
   had to guess would turn both counts into decoration, so it refuses
   instead of guessing. */
check('a header comment with no terminator is refused, not guessed at', { code: 1, says: [
  'cannot find the end of the header comment',
  'every count below would be a guess',
] }, (dir) => {
  const p = join(dir, RUNTIME);
  const src = readFileSync(p, 'utf8');
  const m = /^\s+=+ \*\/\s*$/m.exec(src);
  if (!m) throw new Error('no header terminator to remove');
  writeFileSync(p, src.replace(m[0], '   (terminator removed by the test) */'));
});

check('a header with no dated entry at all is refused, not guessed at', { code: 1, says: [
  'cannot find the first dated changelog entry',
] }, (dir) => {
  const p = join(dir, RUNTIME);
  const src = readFileSync(p, 'utf8');
  /* Blunt on purpose: the shape the gate looks for is a line that
     opens with a version and a date, so every such line goes. */
  writeFileSync(p, src.split(/\r?\n/)
    .map((l) => /^\s+v[0-9]+\.[0-9]+\.[0-9]+ \(/.test(l) ? l.replace(/^(\s+)v/, '$1release ') : l)
    .join('\n'));
});

/* ---- 9. the RFC class is CONFRONTED, not excluded -------------------
   This is the case that makes the 2026-12-01 change honest. Six
   findings disappeared when RFC citations stopped being measured
   against SPEC.md; if the new class were merely skipped, this would
   pass. */
check('a NEW RFC citation that resolves nowhere is refused', { code: 1, says: [
  'the live RFC citations',
  'MORE references that do not resolve',
  'sec 99.9',
] }, (dir) => {
  const p = join(dir, RUNTIME);
  writeFileSync(p, readFileSync(p, 'utf8') +
    '\n/* a comment added by test-changelog-references.mjs (RFC sec 99.9) */\n');
});

/* ---- 10. the classifier anchors on the token, not on the line -------
   js/nac.js really carries `v2.5 / RFC V24-01: ... (spec sec 7.4)`,
   so a classifier written as "the line mentions RFC" would stop
   counting a spec citation. */
check('a line that mentions an RFC and cites the SPEC still counts as SPEC', { code: 1, says: [
  'the live code comments',
  'MORE references that do not resolve',
  'sec 99.9',
] }, (dir) => {
  const p = join(dir, RUNTIME);
  writeFileSync(p, readFileSync(p, 'utf8') +
    '\n/* RFC V24-01 rationale, per spec sec 99.9 (added by the test) */\n');
});

/* ---- 11. the companions, which are published code too ------------- */
check('a NEW unresolved citation in a companion runtime file is refused', { code: 1, says: [
  'the companion runtime files',
  'MORE references that do not resolve',
  'sec 99.9',
] }, (dir) => {
  const p = join(dir, COMPANION);
  writeFileSync(p, readFileSync(p, 'utf8') +
    '\n/* a comment added by test-changelog-references.mjs (sec 99.9) */\n');
});

/* ---- 12. the normative text citing itself ------------------------- */
check('a NEW dead self-reference inside SPEC.md is refused', { code: 1, says: [
  'SPEC.md citing itself',
  'MORE references that do not resolve',
  'sec 99.9',
] }, (dir) => {
  const p = join(dir, SPEC);
  writeFileSync(p, readFileSync(p, 'utf8') +
    '\nA sentence added by test-changelog-references.mjs, see section 99.9.\n');
});

/* ---- 13. the second index has the same floor as the first --------- */
check('RFCs whose index cannot be read are refused on the floor', { code: 1, says: [
  'numbered headings',
  'false finding',
] }, (dir) => {
  for (const rel of RFCS) {
    const p = join(dir, rel);
    writeFileSync(p, readFileSync(p, 'utf8').split(/\r?\n/)
      .filter((l) => !/^#{1,6}\s+[0-9]/.test(l)).join('\n'));
  }
});

/* ---- the verdict ---------------------------------------------------- */

console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' FAILED');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' of ' + passed + ' behaviours hold.');
