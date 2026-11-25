#!/usr/bin/env node
/* =====================================================================
   test-event-vocabulary.mjs -- behaviour tests for
   scripts/check-event-vocabulary.mjs.

   WHY. The gate under test closed a 105-event gap between what the
   runtime emits and what the normative text names. The gap is closed
   today; the only thing that keeps it closed is a lock that has been
   SEEN refusing. So each case plants one real divergence in a
   throwaway copy of this tree and asserts the gate refuses it and
   names the event.

   The cases that matter most are the two the gate was NOT written to
   close: an event retired from the code and left declared (a listener
   that never fires, with nothing saying why), and the gate going
   blind -- a section heading that moves, a composition site renamed.
   A gate that reports agreement because it could not find its own
   input is worse than no gate.

   Usage:  node scripts/test-event-vocabulary.mjs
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
const GATE = 'scripts/check-event-vocabulary.mjs';
const FILES = [GATE, 'SPEC.md', 'js/nac.js', 'js/nac-v2-extensions.js'];

let passed = 0;
const failures = [];

console.log('event vocabulary gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: nothing compares the events the runtime');
  console.log('         emits against the ones SPEC.md names, in either direction.');
  process.exit(1);
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-events-'));
  for (const f of FILES) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    copyFileSync(join(ROOT, f), join(dir, f));
  }
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [join(dir, GATE)], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patch(dir, file, from, to) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) < 0) {
    throw new Error('the mutation anchor is gone from ' + file + ': ' + from.slice(0, 70));
  }
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function red(label, mutate, names) {
  const dir = sandbox();
  try {
    mutate(dir);
    const { code, out } = run(dir);
    if (code === 0) {
      failures.push(label + ': the gate PASSED. A lock that does not refuse is not a lock.');
      console.log('FAILED   ' + label + ' -- gate passed');
      return;
    }
    const missing = names.filter((n) => out.indexOf(n) < 0);
    if (missing.length) {
      failures.push(label + ': refused without naming ' + missing.join(' / '));
      console.log('FAILED   ' + label + ' -- refused without naming ' + missing.join(' / '));
      return;
    }
    passed++;
    console.log('ok       ' + label);
  } catch (e) {
    failures.push(label + ': ' + e.message);
    console.log('FAILED   ' + label + ' -- ' + e.message);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* -- 0. the control ------------------------------------------------ */
{
  const dir = sandbox();
  const { code, out } = run(dir);
  if (code !== 0) {
    failures.push('control: an untouched copy of this tree is RED (' + out.trim().split('\n').pop() + ')');
    console.log('FAILED   control -- untouched copy is red');
  } else {
    passed++;
    console.log('ok       control: an untouched copy of this tree is green');
  }
  rmSync(dir, { recursive: true, force: true });
}

/* -- 1. an undocumented signal ------------------------------------- */
red('the runtime emits an event the document does not name',
  (d) => patch(d, 'js/nac.js', "'nac:tree:selected'", "'nac:tree:picked'"),
  ['FAIL', 'nac:tree:picked', 'does not name']);

red('a whole new family appears in the code',
  (d) => patch(d, 'js/nac.js', "  function roles() {",
    "  function _unused_emit() { return 'nac:gantt:bar_moved'; }\n  function roles() {"),
  ['FAIL', 'nac:gantt:bar_moved']);

/* -- 2. the direction the gate was not written for ----------------- */
/* EVERY occurrence, not the first: the name appears several times in
   the runtime, and replacing one leaves the rest emitting it -- so the
   case refuses for the undocumented half and never exercises the
   retired half, which is the half this case exists for. */
red('an event is retired from the code and left declared',
  (d) => {
    const p = join(d, 'js/nac.js');
    const src = readFileSync(p, 'utf8');
    if (src.indexOf("'nac:drag:cancelled'") < 0) throw new Error('anchor gone');
    writeFileSync(p, src.split("'nac:drag:cancelled'").join("'nac:drag:aborted'"), 'utf8');
  },
  ['FAIL', 'nac:drag:cancelled', 'never']);

red('a row is added to the document for an event nobody emits',
  (d) => patch(d, 'SPEC.md',
    '| `nac:list:reordered` |',
    '| `nac:list:sorted` | Something nobody emits. |\n| `nac:list:reordered` |'),
  ['FAIL', 'nac:list:sorted', 'retired']);

/* -- 3. a composed name ------------------------------------------- */
red('a new kind is passed to a composing emitter',
  (d) => patch(d, 'js/nac.js', "_v25_emitAuth('revoked'", "_v25_emitAuth('suspended'"),
  ['FAIL', 'nac:authority:suspended']);

/* -- 4. the gate going blind -- the cases that matter most --------- */
red('the 6.4 heading moves and the gate cannot find the table',
  (d) => patch(d, 'SPEC.md', '### 6.4 The complete event vocabulary', '### 6.4 Event reference'),
  ['cannot find SPEC.md 6.4', 'must not report agreement']);

red('the 6.4 tables lose their shape and parse short',
  (d) => {
    const p = join(d, 'SPEC.md');
    const src = readFileSync(p, 'utf8');
    const a = src.indexOf('### 6.4 The complete event vocabulary');
    const b = src.indexOf('\n## 7. Provenance', a);
    /* Strip the leading pipe from every row: the table still reads as
       prose and yields nothing, which is the shape of failure that
       would turn this gate into a rubber stamp. */
    const body = src.slice(a, b).replace(/^\| `nac:/gm, '`nac:');
    writeFileSync(p, src.slice(0, a) + body + src.slice(b), 'utf8');
  },
  ['yielded only', 'refusing to report agreement']);

red('a composition site is renamed and a whole family goes unseen',
  (d) => patch(d, 'js/nac.js', "const type = 'nac:plugin:' + kind", "const type = 'nac:plugin' + ':' + kind"),
  ['cannot find the nac:plugin: composition site', 'blind to a whole family']);

red('a composing emitter stops being called',
  (d) => {
    const p = join(d, 'js/nac.js');
    const src = readFileSync(p, 'utf8');
    writeFileSync(p, src.replace(/_v25_emitAction\('([a-z_]+)'/g, "_noop_emitAction('$1'"), 'utf8');
  },
  ['no call site found for the nac:action: composition', 'blind to a whole family']);

/* -- report -------------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed -- the gate was seen refusing ' + (passed - 1) +
            ' real divergences, including four where it could have reported agreement by going blind.');
