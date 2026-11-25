#!/usr/bin/env node
/* =====================================================================
   test-surface-doors.mjs -- behaviour tests for
   scripts/check-surface-doors.mjs.

   WHY. The gate it tests carries an owner decision (D-25, 2026-11-25:
   which surface enters by which door) that lives in five places at
   once. A lock for a rule that has never been seen refusing is just a
   second way of writing the rule down -- so every case below plants ONE
   real violation in a throwaway tree and asserts the gate refuses it
   AND names what it refused.

   The sandbox is a copy of the real files the gate reads, so a case is
   about a MUTATION of this tree and not about a hand-written fixture
   that will rot the next time the landing page changes. The control
   case asserts the untouched copy is green, which is what makes the
   other eighteen mean something.

   Usage:  node scripts/test-surface-doors.mjs
   Exit:   0 every case behaved, 1 any case did not
   ASCII-only.
   ===================================================================== */

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-surface-doors.mjs';
const EXPECTED_CASES = 20;

let passed = 0;
const failures = [];

console.log('surface doors gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist');
  console.log('         nothing in this tree compares the five places D-25 lives in, so all '
    + EXPECTED_CASES + ' behaviours are unmet.');
  console.log('');
  console.log('0 passed, ' + EXPECTED_CASES + ' failed');
  process.exit(1);
}

const gate = await import(pathToFileURL(join(ROOT, GATE)).href);
const DOORS = gate.SURFACE_DOORS;
const LANGS = gate.LANGS;
const BENCH = gate.BENCH_FILE;

/* Everything the gate reads, copied. Nothing else. */
function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-surfaces-'));
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  copyFileSync(join(ROOT, GATE), join(dir, GATE));
  copyFileSync(join(ROOT, 'SPEC.md'), join(dir, 'SPEC.md'));
  copyFileSync(join(ROOT, 'index.html'), join(dir, 'index.html'));
  mkdirSync(join(dir, 'i18n'), { recursive: true });
  for (const l of LANGS) copyFileSync(join(ROOT, 'i18n/' + l + '.json'), join(dir, 'i18n/' + l + '.json'));
  mkdirSync(join(dir, 'docs'), { recursive: true });
  copyFileSync(join(ROOT, 'docs/DECISIONS.md'), join(dir, 'docs/DECISIONS.md'));
  mkdirSync(join(dir, dirname(BENCH)), { recursive: true });
  copyFileSync(join(ROOT, BENCH), join(dir, BENCH));
  for (const s of DOORS.filter((x) => x.door === 'extension-contract')) {
    mkdirSync(join(dir, s.demo), { recursive: true });
    copyFileSync(join(ROOT, s.demo, 'README.md'), join(dir, s.demo, 'README.md'));
    writeFileSync(join(dir, s.runner), '/* the runner, reduced to its existence */\n');
  }
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [join(dir, GATE)], { encoding: 'utf8', cwd: dir });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patch(dir, rel, from, to) {
  const p = join(dir, rel);
  const src = readFileSync(p, 'utf8');
  if (!src.includes(from)) {
    throw new Error('this suite cannot patch ' + rel + ' any more: "' + from.slice(0, 48) + '" is gone');
  }
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function patchJson(dir, rel, fn) {
  const p = join(dir, rel);
  const o = JSON.parse(readFileSync(p, 'utf8'));
  fn(o);
  writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8');
}

function testCase(label, expect, mutate, expectText) {
  const dir = sandbox();
  try {
    if (typeof mutate === 'function') mutate(dir);
    const { code, out } = run(dir);
    const isGreen = code === 0;
    let ok = expect === 'green' ? isGreen : !isGreen;
    if (ok && expect === 'red' && expectText) {
      ok = expectText.test(out);
      if (!ok) {
        failures.push(label + ': refused, but the output never named ' + expectText);
        console.log('FAILED   ' + label + ' (refused without naming ' + expectText + ')');
        return;
      }
    }
    if (ok) { passed++; console.log('ok       ' + label); }
    else {
      failures.push(label + ': expected ' + expect + ', got ' + (isGreen ? 'green' : 'red'));
      console.log('FAILED   ' + label + ' -- expected ' + expect + ', got ' + (isGreen ? 'green' : 'red'));
      if (!isGreen && expect === 'green') console.log(out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 4).join('\n'));
    }
  } catch (e) {
    failures.push(label + ': harness error ' + e.message);
    console.log('FAILED   ' + label + ' -- harness error: ' + e.message);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* ---------------- the control ---------------- */
testCase('an untouched copy of this tree is green', 'green', null);

/* ---------------- the normative text ---------------- */
testCase('SPEC.md without section 15.12', 'red',
  (d) => patch(d, 'SPEC.md', gate.SPEC_SECTION, '### 15.12 (removed)'),
  /section 15\.12/);

testCase('a subsection of 15.12 that stopped existing', 'red',
  (d) => patch(d, 'SPEC.md', '#### 15.12.1 Virtualised collections', '#### 15.12.9 Something else'),
  /15\.12\.1/);

testCase('the table sends XR to the extension contract instead of out of scope', 'red',
  (d) => patch(d, 'SPEC.md',
    '| XR and 3D scenes (WebXR, Three.js, Babylon, Unity WebGL) | out of scope | 15.12.6 |',
    '| XR and 3D scenes (WebXR, Three.js, Babylon, Unity WebGL) | extension contract | 15.12.6 |'),
  /xr-and-3d/);

testCase('the voice-only surface stops being declared undecided', 'red',
  (d) => patch(d, 'SPEC.md', 'and it is undecided', 'and it is settled'),
  /voice-only/);

testCase('the SPEC stops citing the runner of a reference plugin', 'red',
  (d) => patch(d, 'SPEC.md', 'scripts/run-demo-v27-media-player.mjs', 'scripts/some-other-runner.mjs'),
  /cites the runner/);

/* ---------------- the landing page ---------------- */
testCase('a limit card that stops being painted', 'red',
  (d) => patch(d, 'index.html', 'data-nac-id="nac_landing.limit.pdf"', 'data-nac-id="nac_landing.limit.pdf_renamed"'),
  /paints nac_landing\.limit\.pdf/);

testCase('a surface card painted but no longer declared in the manifest', 'red',
  (d) => patch(d, 'index.html', "id: 'nac_landing.surface.map'", "id: 'nac_landing.surface.map_renamed'"),
  /declares nac_landing\.surface\.map/);

testCase('the landing stops linking the raw bench data', 'red',
  (d) => patch(d, 'index.html', 'href="' + BENCH + '"', 'href="#nowhere"'),
  /links the bench raw data/);

testCase('the landing starts claiming the surface that is not decided', 'red',
  (d) => patch(d, 'index.html', '<h2 data-i18n="surf.h2">',
    '<p>voice-only interfaces are covered</p><h2 data-i18n="surf.h2">'),
  /voice-only/);

/* ---------------- the ten catalogues ---------------- */
testCase('one catalogue loses a surface value', 'red',
  (d) => patchJson(d, 'i18n/ja.json', (o) => { o['surf.s1.p'] = ''; }),
  /i18n\/ja\.json/);

testCase('one catalogue stops being valid JSON', 'red',
  (d) => writeFileSync(join(d, 'i18n/ar.json'), '{ not json', 'utf8'),
  /i18n\/ar\.json/);

/* ---------------- the decision log ---------------- */
testCase('the decision log loses D-25', 'red',
  (d) => patch(d, 'docs/DECISIONS.md', '## D-25 --', '## D-26 --'),
  /D-25/);

testCase('D-25 stops naming one of the surfaces', 'red',
  (d) => {
    const p = join(d, 'docs/DECISIONS.md');
    const src = readFileSync(p, 'utf8');
    const i = src.indexOf('## D-25');
    const head = src.slice(0, i);
    const tail = src.slice(i).replace(/XR/g, 'realidad extendida');
    writeFileSync(p, head + tail, 'utf8');
  },
  /names the surface xr-and-3d/);

/* ---------------- the reference plugins ---------------- */
testCase('a reference demo loses its README', 'red',
  (d) => rmSync(join(d, 'demos/v27-virtual-grid/README.md')),
  /README/);

testCase('a reference runner is not on disk', 'red',
  (d) => rmSync(join(d, 'scripts/run-demo-v26-leaflet-plugin.mjs')),
  /runner on disk/);

/* ---------------- the measured data ---------------- */
testCase('the bench data disappears', 'red',
  (d) => rmSync(join(d, BENCH)),
  /bench data is on disk/);

testCase('the bench measures something else than what the prose quotes', 'red',
  (d) => patchJson(d, BENCH, (o) => {
    o.tasks.filter((t) => t.id === 'grid.open_row_4000')[0].screenshot.frames = 999;
  }),
  /screenshot frames/);

testCase('the bench stops declaring what it did not measure', 'red',
  (d) => patchJson(d, BENCH, (o) => { o.not_measured = []; }),
  /not measure/i);

testCase('the prose quotes a coverage the bench never measured', 'red',
  (d) => patchJson(d, 'i18n/en.json', (o) => {
    o['cmp.p1'] = o['cmp.p1'].replace('36 of 73 interactive elements', '70 of 73 interactive elements');
  }),
  /coverage, named elements/);

console.log('');
console.log(passed + ' passed, ' + failures.length + ' failed');
if (passed + failures.length !== EXPECTED_CASES) {
  console.log('NOTE: this suite declares ' + EXPECTED_CASES + ' cases and ran ' + (passed + failures.length) + '.');
}
process.exit(failures.length ? 1 : 0);
