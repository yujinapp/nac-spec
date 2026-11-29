#!/usr/bin/env node
/* =====================================================================
   test-greppable-sources.mjs -- the red of
   scripts/check-greppable-sources.mjs.

   A gate nobody has seen fail is not a gate. This one rebuilds the
   defect that was really in the tree on 2026-11-28 -- a tracked
   generator carrying NUL bytes, which git grep skips in silence --
   and refuses to pass unless the gate names it.

   The four cases it plants, and why each one is here:

     1. NUL and no declaration. The verbatim defect. Must refuse and
        must NAME the file, because a refusal that does not say which
        file sends its reader grepping with the tool that cannot see
        it.
     2. NUL and the declaration. Must PASS: this is the shape the
        tree has today, and a gate that cried wolf over it would be
        switched off the same afternoon.
     3. the declaration with no NUL. Must refuse: an exception that
        outlived its reason is the rule every other gate of this
        chain applies to its own exception table.
     4. an explicit -diff (the file is declared BINARY) with NUL.
        Must refuse, and this is the case that separates "git was
        told it is text" from "somebody wrote something in the
        attributes file": only 'set' counts.

   And three that pin the gate's honesty rather than its findings:

     5. an empty file list refuses. "No findings" and "I looked at
        nothing" must not print the same line (PND-134).
     6. the 8000-byte window is git's, measured not assumed: a NUL at
        byte 20 is a finding and a NUL at byte 9000 is not, which is
        exactly what git grep does with the same two files.
     7. the gate still measures the REAL tree: it finds
        scripts/build-spec-html.mjs, with NUL bytes, declared text.
        Without this case the gate could pass by walking nothing.

   Case 7 is the one that matters most, and it runs the whole wiring
   end to end in a throwaway repository: git ls-files, the NUL read
   and git check-attr, not just the pure audit. The failure mode
   PND-157 and PND-158 both had was a verifier that reported success
   from a path where it had measured nothing, and that mode lives in
   the wiring, never in the pure function.

   Usage:  node scripts/test-greppable-sources.mjs
   Exit:   0 the gate sees every planted defect and stays quiet elsewhere
   ===================================================================== */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import {
  audit, nulsOf, trackedSources, diffAttrs, declaredText, NUL_WINDOW, TEXT_EXT,
} from './check-greppable-sources.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}
function red(name, files, mustContain) {
  const res = audit(files);
  const text = res.problems.map((p) => p.what + ' ' + p.detail).join(' | ');
  const refused = res.problems.length > 0;
  const named = mustContain.every((m) => text.includes(m));
  ok('RED ' + name, refused && named,
    refused ? 'refused but did not name ' + JSON.stringify(mustContain.filter((m) => !text.includes(m)))
            : 'the gate PASSED a tree it had to refuse');
}

console.log('scripts/test-greppable-sources.mjs -- the red of the greppability gate');

/* ---- 1. the verbatim defect -------------------------------------- */
red('a tracked source with NUL and no declaration',
  [{ path: 'scripts/build-spec-html.mjs', nuls: 4, diffAttr: 'unspecified' }],
  ['classifies as BINARY', 'scripts/build-spec-html.mjs', '4 NUL']);

/* ---- 2. the shape the tree has today: must PASS ------------------ */
{
  const res = audit([{ path: 'scripts/build-spec-html.mjs', nuls: 4, diffAttr: 'set' }]);
  ok('GREEN NUL plus its declaration passes', res.problems.length === 0,
    res.problems.map((p) => p.what).join('; '));
  ok('GREEN and it is reported, not silent', res.notes.length === 1,
    'notes=' + res.notes.length);
}

/* ---- 3. the stale declaration ------------------------------------ */
red('a declaration whose file carries no NUL',
  [{ path: 'scripts/some-gate.mjs', nuls: 0, diffAttr: 'set' }],
  ['stale diff declaration', 'scripts/some-gate.mjs']);

/* ---- 4. declared BINARY on purpose ------------------------------- */
red('an explicit -diff with NUL is not a declaration of text',
  [{ path: 'scripts/odd.mjs', nuls: 1, diffAttr: 'unset' }],
  ['classifies as BINARY', 'scripts/odd.mjs']);

/* ---- 5. fail-closed on an empty walk ----------------------------- */
red('an empty file list', [], ['ZERO tracked source files']);
red('a non-array', null, ['ZERO tracked source files']);

/* ---- 6. the window is git's own ---------------------------------- */
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nac3-nul-'));
  const early = path.join(dir, 'early.txt');
  const late = path.join(dir, 'late.txt');
  fs.writeFileSync(early, Buffer.concat([
    Buffer.from('x'.repeat(20)), Buffer.from([0]), Buffer.from('needle\n')]));
  fs.writeFileSync(late, Buffer.concat([
    Buffer.from('y'.repeat(NUL_WINDOW + 1000)), Buffer.from([0]), Buffer.from('needle\n')]));
  ok('a NUL inside git window is counted', nulsOf(dir, 'early.txt') === 1,
    'got ' + nulsOf(dir, 'early.txt'));
  ok('a NUL past git window is NOT counted', nulsOf(dir, 'late.txt') === 0,
    'got ' + nulsOf(dir, 'late.txt'));
  /* And that this agrees with git, which is the whole claim. */
  execFileSync('git', ['init', '-q', '.'], { cwd: dir });
  execFileSync('git', ['-c', 'core.autocrlf=false', 'add', '-A'], { cwd: dir });
  const grep = (f) => {
    try {
      return execFileSync('git', ['grep', '--cached', '-o', 'needle', '--', f],
        { cwd: dir }).toString();
    } catch (e) { return String((e.stdout || '') + (e.stderr || '')); }
  };
  ok('git itself calls the early one binary', /Binary file/.test(grep('early.txt')),
    grep('early.txt').trim());
  ok('git itself reads the late one as text', /late\.txt:needle/.test(grep('late.txt')),
    grep('late.txt').trim());
  fs.rmSync(dir, { recursive: true, force: true });
}

/* ---- 7. the wiring, end to end, over a real repository ----------- */
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nac3-grep-'));
  const gen = Buffer.concat([
    Buffer.from('/* a generator with sentinels */\nconst S = "'),
    Buffer.from([0]), Buffer.from('CODE0'), Buffer.from([0]),
    Buffer.from('";\n'),
  ]);
  fs.writeFileSync(path.join(dir, 'gen.mjs'), gen);
  fs.writeFileSync(path.join(dir, 'plain.mjs'), '/* no sentinels here */\n');
  fs.writeFileSync(path.join(dir, 'logo.png'), Buffer.from([0, 1, 2, 3, 0]));
  execFileSync('git', ['init', '-q', '.'], { cwd: dir });
  execFileSync('git', ['-c', 'core.autocrlf=false', 'add', '-A'], { cwd: dir });

  const walk = trackedSources(dir);
  ok('the walk finds the source files', walk.includes('gen.mjs') && walk.includes('plain.mjs'),
    JSON.stringify(walk));
  ok('the walk does NOT pick up a binary asset', !walk.includes('logo.png'),
    JSON.stringify(walk));
  ok('a NUL-bearing asset extension is out of scope on purpose',
    !TEXT_EXT.includes('.png'), 'TEXT_EXT names .png');

  /* No .gitattributes yet: the gate must refuse, naming the file. */
  let attrs = diffAttrs(dir, walk);
  let files = walk.map((r) => ({ path: r, nuls: nulsOf(dir, r), diffAttr: attrs[r] || 'unspecified' }));
  let res = audit(files.filter((f) => f.nuls > 0 || f.diffAttr === 'set'));
  ok('RED end to end: the undeclared generator is refused by name',
    res.problems.length === 1 && res.problems[0].detail.includes('gen.mjs'),
    JSON.stringify(res.problems));

  /* With the declaration: green, and still measured (a note, not silence). */
  fs.writeFileSync(path.join(dir, '.gitattributes'), 'gen.mjs diff\n');
  execFileSync('git', ['-c', 'core.autocrlf=false', 'add', '-A'], { cwd: dir });
  ok('the declaration is read out of .gitattributes',
    declaredText(dir).includes('gen.mjs'), JSON.stringify(declaredText(dir)));
  attrs = diffAttrs(dir, trackedSources(dir));
  ok('git resolves the attribute to set', attrs['gen.mjs'] === 'set', String(attrs['gen.mjs']));
  files = trackedSources(dir).map((r) => ({
    path: r, nuls: nulsOf(dir, r), diffAttr: attrs[r] || 'unspecified' }));
  res = audit(files.filter((f) => f.nuls > 0 || f.diffAttr === 'set'));
  ok('GREEN end to end once declared', res.problems.length === 0,
    JSON.stringify(res.problems));
  ok('GREEN end to end still names what it measured',
    res.notes.length === 1 && res.notes[0].detail.includes('gen.mjs'),
    JSON.stringify(res.notes));

  /* And the declaration does what it was for: git grep sees it again. */
  const grepOut = (() => {
    try {
      return execFileSync('git', ['grep', '--cached', '-o', 'CODE0', '--', 'gen.mjs'],
        { cwd: dir }).toString();
    } catch (e) { return String((e.stdout || '') + (e.stderr || '')); }
  })();
  ok('the declaration makes git grep show the matches',
    /gen\.mjs:CODE0/.test(grepOut), grepOut.trim());

  fs.rmSync(dir, { recursive: true, force: true });
}

/* ---- 8. the real tree, so the gate cannot pass by looking at nothing */
{
  const walk = trackedSources(ROOT);
  ok('the real walk reads over a thousand source files', walk.length > 1000,
    'walk=' + walk.length);
  const bearing = walk.filter((r) => nulsOf(ROOT, r) > 0);
  ok('the real tree has exactly one NUL-bearing source', bearing.length === 1,
    JSON.stringify(bearing));
  ok('and it is the generator', bearing[0] === 'scripts/build-spec-html.mjs',
    String(bearing[0]));
  const attrs = diffAttrs(ROOT, bearing);
  ok('and the real tree declares it text', attrs[bearing[0]] === 'set',
    String(attrs[bearing[0]]));
}

console.log(failures ? 'FAILURES: ' + failures : 'the greppability gate refuses every planted defect');
process.exit(failures ? 1 : 0);
