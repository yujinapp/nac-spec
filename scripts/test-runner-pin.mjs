#!/usr/bin/env node
/* test-runner-pin.mjs -- the red of scripts/check-runner-pin.mjs.
   (2026-11-27, PND-147)

   A gate nobody has seen refuse is not a gate, and this one guards a
   fact that moves on somebody else's schedule, so the cases that
   matter most are the ones where TIME is the mutation. The clock
   cannot be moved in a test, so the review date is moved instead --
   in a throwaway copy of the gate -- which is the same thing seen
   from the other side.

   Case 1 is the verbatim defect of 2026-11-27: a browser job on a
   rolling label. It is the one this gate exists for, and the only
   one that was ever real.                                          */

import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-runner-pin.mjs';
const WF = '.github/workflows/deploy.yml';

let passed = 0;
const failures = [];

console.log('runner pin gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: the environment the chain is');
  console.log('         characterised against is confronted against nothing.');
  process.exit(1);
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-runner-'));
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  mkdirSync(join(dir, '.github/workflows'), { recursive: true });
  copyFileSync(join(ROOT, GATE), join(dir, GATE));
  copyFileSync(join(ROOT, WF), join(dir, WF));
  copyFileSync(join(ROOT, 'package.json'), join(dir, 'package.json'));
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
    throw new Error('the mutation anchor is gone from ' + file + ': ' + String(from).slice(0, 70));
  }
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function patchAll(dir, file, from, to) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) < 0) {
    throw new Error('the mutation anchor is gone from ' + file + ': ' + String(from).slice(0, 70));
  }
  writeFileSync(p, src.split(from).join(to), 'utf8');
}

function isoIn(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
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
      failures.push(label + ': refused, and did not name ' + missing.join(' / '));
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

function green(label, mutate, names) {
  const dir = sandbox();
  try {
    if (mutate) mutate(dir);
    const { code, out } = run(dir);
    if (code !== 0) {
      failures.push(label + ': the gate REFUSED a tree it must accept (' + out.trim().split('\n').pop() + ')');
      console.log('FAILED   ' + label + ' -- gate refused');
      return;
    }
    const missing = (names || []).filter((n) => out.indexOf(n) < 0);
    if (missing.length) {
      failures.push(label + ': passed, and did not say ' + missing.join(' / '));
      console.log('FAILED   ' + label + ' -- passed without saying ' + missing.join(' / '));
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
green('control: an untouched copy of this tree is green', null, ['runner pin OK']);

/* -- 1. THE DEFECT OF 2026-11-27, planted back --------------------- */
red('the browser job goes back to a rolling label',
  (d) => patch(d, WF, 'runs-on: ubuntu-24.04', 'runs-on: ubuntu-latest'),
  ['FAIL', 'ubuntu-latest', 'ubuntu-24.04']);

red('the pin moves to another image on its own',
  (d) => patch(d, WF, 'runs-on: ubuntu-24.04', 'runs-on: ubuntu-22.04'),
  ['FAIL', 'ubuntu-22.04']);

/* -- 2. a rolling label nobody declared ---------------------------- */
red('a job appears on a rolling label with no declared reason',
  (d) => patch(d, WF, 'runs-on: windows-latest', 'runs-on: macos-latest'),
  ['FAIL', 'macos-latest', 'ROLLING_ALLOWED']);

red('the reason for an exception is emptied out',
  (d) => patch(d, GATE, "  'windows-latest':\n    'the Windows battery", "  'windows-latest':\n    'x', // ("),
  ['FAIL', 'windows-latest']);

/* -- 3. TIME, which is the whole point ----------------------------- */
red('the review date has passed',
  (d) => {
    patchAll(d, GATE, "export const REVIEW_BY = '2027-05-01';", "export const REVIEW_BY = '2026-03-01';");
    patchAll(d, WF, '2027-05-01', '2026-03-01');
  },
  ['FAIL', 'past its review date', '2026-03-01', 'bump playwright']);

green('the review date is near: it warns out loud and still passes',
  (d) => {
    const soon = isoIn(10);
    patchAll(d, GATE, "export const REVIEW_BY = '2027-05-01';", "export const REVIEW_BY = '" + soon + "';");
    patchAll(d, WF, '2027-05-01', soon);
  },
  ['WARN', 'review is due in', 'bump playwright']);

red('the workflow stops naming the review date',
  (d) => patchAll(d, WF, '2027-05-01', '(no date here)'),
  ['FAIL', 'does not name the review date', '2027-05-01']);

/* -- 4. the characterisation moving out from under the pin --------- */
red('playwright is bumped without re-running the browser steps',
  (d) => patch(d, 'package.json', '"playwright": "^1.60.0"', '"playwright": "^1.65.1"'),
  ['FAIL', '^1.65.1', '^1.60.0', 'Re-run the seven browser steps']);

red('playwright disappears from the tree',
  (d) => patch(d, 'package.json', '"playwright": "^1.60.0"', '"playwrite": "^1.60.0"'),
  ['FAIL', 'declares no playwright']);

/* -- 5. the shapes that would make the gate measure nothing -------- */
red('no job installs a browser any more',
  (d) => patchAll(d, WF, 'npx playwright install --with-deps chromium', 'echo skipping the browser'),
  ['FAIL', 'no job installs a browser']);

red('a job is added with no runner at all',
  (d) => patch(d, WF, 'jobs:\n', 'jobs:\n  orphan:\n    steps:\n      - run: echo hi\n'),
  ['FAIL', 'declares no runner', 'orphan']);

red('the exception outlives the job that needed it',
  (d) => patchAll(d, WF, 'runs-on: windows-latest', 'runs-on: ubuntu-24.04'),
  ['FAIL', 'stale rolling-label exception', 'windows-latest']);

/* -- summary -------------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log('runner pin gate: ' + passed + ' passed, ' + failures.length + ' FAILED');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('runner pin gate: ' + passed + ' behaviours verified (1 control, ' + (passed - 2) + ' refusals, 1 loud pass)');
