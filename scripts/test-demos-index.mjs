#!/usr/bin/env node
/* test-demos-index.mjs -- the red of scripts/check-demos-index.mjs.
   (2026-11-27, PND-143)

   A gate nobody has seen refuse is not a gate. Each case below
   plants one divergence between the demos on disk and the two lists
   that are supposed to name them, and demands two things: that the
   gate refuses, and that its message NAMES the directory -- a
   refusal that does not say which demo costs the reader the whole
   diagnosis.

   The sandbox is a copy of the real inventory rather than a
   synthetic one ON PURPOSE: the case that matters most is the one
   the tree already had (a demo with a page and no card), and a
   synthetic fixture would have proved it about a tree nobody
   ships.                                                           */

import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-demos-index.mjs';

let passed = 0;
const failures = [];

console.log('demo shop window gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: nothing confronts the demos on disk');
  console.log('         with the two lists that name them, so every behaviour below is unmet.');
  process.exit(1);
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-demos-'));
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  copyFileSync(join(ROOT, GATE), join(dir, GATE));
  copyFileSync(join(ROOT, 'README_DEMOS.md'), join(dir, 'README_DEMOS.md'));
  mkdirSync(join(dir, 'demos'), { recursive: true });
  copyFileSync(join(ROOT, 'demos/index.html'), join(dir, 'demos/index.html'));
  for (const e of readdirSync(join(ROOT, 'demos'), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    mkdirSync(join(dir, 'demos', e.name), { recursive: true });
    /* only the page matters to this gate: a demo is "with a page" or
       "without one", and the rest of its sources are irrelevant. */
    if (existsSync(join(ROOT, 'demos', e.name, 'index.html'))) {
      writeFileSync(join(dir, 'demos', e.name, 'index.html'), '<!doctype html><title>stub</title>', 'utf8');
    }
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
      failures.push(label + ': the gate PASSED a tree where ' + label.toLowerCase()
                    + '. A lock that does not refuse is not a lock.');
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

/* -- 1. the measured defect, planted back -------------------------- */
red('a new demo lands with a page and nobody adds its card',
  (d) => {
    mkdirSync(join(d, 'demos/v29-brand-new'), { recursive: true });
    writeFileSync(join(d, 'demos/v29-brand-new/index.html'), '<!doctype html><title>new</title>', 'utf8');
    patch(d, 'README_DEMOS.md', '| `demos/v28-register-role/` |',
      '| `demos/v29-brand-new/` | the new one. |\n| `demos/v28-register-role/` |');
    patch(d, 'README_DEMOS.md', '(`demos/`) -- 17 dirs', '(`demos/`) -- 18 dirs');
  },
  ['FAIL', 'v29-brand-new', 'A demo nobody lists']);

red('the card of a shipped demo is dropped from the window',
  (d) => patch(d, 'demos/index.html', 'href="v27-virtual-grid/"', 'href="v27-virtual-GRID/"'),
  ['FAIL', 'v27-virtual-grid']);

/* -- 2. the distinction the gate has to make ----------------------- */
red('the demo with no page is linked as if it opened',
  (d) => patch(d, 'demos/index.html', '<div class="demo nobrowser">',
    '<a class="demo nobrowser" href="v27-headless-voice/">'),
  ['FAIL', 'v27-headless-voice', '404']);

red('the demo with no page is not named anywhere in the window',
  (d) => {
    const p = join(d, 'demos/index.html');
    writeFileSync(p, readFileSync(p, 'utf8').split('v27-headless-voice').join('v27-somewhere-else'), 'utf8');
  },
  ['FAIL', 'v27-headless-voice']);

/* -- 3. the other direction ---------------------------------------- */
red('a card survives a demo that was renamed away',
  (d) => patch(d, 'demos/index.html', 'href="v26-leaflet-plugin/"', 'href="v26-leaflet-plugin-old/"'),
  ['FAIL', 'v26-leaflet-plugin-old', 'does not exist']);

/* -- 4. the second list -------------------------------------------- */
red('a demo on disk is missing from README_DEMOS.md',
  (d) => patch(d, 'README_DEMOS.md', '| `demos/v27-media-player/` |', '| `demos/v27-media-playerX/` |'),
  ['FAIL', 'v27-media-player', 'README_DEMOS.md']);

red('README_DEMOS.md declares a stale directory count',
  (d) => patch(d, 'README_DEMOS.md', '(`demos/`) -- 17 dirs', '(`demos/`) -- 10 dirs'),
  ['FAIL', 'stale count', '10']);

red('the heading that carries the count is gone',
  (d) => patch(d, 'README_DEMOS.md', '## Framework + RFC demos (`demos/`) -- 17 dirs',
    '## Framework and RFC demos'),
  ['FAIL', 'how many demo directories']);

/* -- 5. the gate going blind --------------------------------------- */
red('the inventory is empty and the gate could claim everything is listed',
  (d) => {
    for (const e of readdirSync(join(d, 'demos'), { withFileTypes: true })) {
      if (e.isDirectory()) rmSync(join(d, 'demos', e.name), { recursive: true, force: true });
    }
  },
  ['FAIL', 'inventory is empty', 'never opened']);

red('demos/ is gone entirely',
  (d) => rmSync(join(d, 'demos'), { recursive: true, force: true }),
  ['FAIL', 'inventory is empty']);

/* ---- report ------------------------------------------------------ */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed -- the gate was seen refusing ' + (passed - 1)
            + ' real divergences, and passing the untouched tree.');
