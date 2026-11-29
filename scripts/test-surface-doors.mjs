#!/usr/bin/env node
/* =====================================================================
   test-surface-doors.mjs -- behaviour tests for
   scripts/check-surface-doors.mjs.

   WHY. The gate it tests carries three owner decisions (D-25: which
   surface enters by which door; D-26: the seventh surface, which
   enters by two; D-38: the drawing canvas, whose objects come in and
   whose raster stays out) that live in five places at once. A lock for a rule that has never been seen refusing is just a
   second way of writing the rule down -- so every case below plants ONE
   real violation in a throwaway tree and asserts the gate refuses it
   AND names what it refused.

   The sandbox is a copy of the real files the gate reads, so a case is
   about a MUTATION of this tree and not about a hand-written fixture
   that will rot the next time the landing page changes. The control
   case asserts the untouched copy is green, which is what makes the
   other thirty-eight mean something.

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
const EXPECTED_CASES = 39;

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
  for (const s of DOORS.filter((x) => !!x.demo)) {
    /* A surface may carry more than one reference plugin (D-38): the
       sandbox copies every pair the gate will look for, not only the
       first one. */
    for (const p of [{ demo: s.demo, runner: s.runner }].concat(s.also || [])) {
      mkdirSync(join(dir, p.demo), { recursive: true });
      copyFileSync(join(ROOT, p.demo, 'README.md'), join(dir, p.demo, 'README.md'));
      /* Reduced to the two things the gate reads out of a runner: that it
         exists, and that it is the thing that reports a count. */
      writeFileSync(join(dir, p.runner),
        '/* the runner, reduced to what the gate reads */\n'
        + "console.log('0 of 0 assertions passed');\n");
    }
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

testCase('the 15.12 table sends the voice-only surface somewhere else', 'red',
  (d) => patch(d, 'SPEC.md',
    'extension contract, in the headless profile of section 19',
    'out of scope, declared'),
  /voice-only/);

testCase('SPEC.md loses section 19 entirely', 'red',
  (d) => patch(d, 'SPEC.md',
    '## 19. Headless profile -- the manifest as the surface (v2.7)',
    '## 19. (removed)'),
  /Headless profile/);

testCase('SPEC.md loses one subsection of section 19', 'red',
  (d) => patch(d, 'SPEC.md',
    '### 19.4 Confirmation and provenance without DOM events',
    '### 19.4 Something else'),
  /19\.4/);

testCase('SPEC.md loses the broker half of the decision (11.1)', 'red',
  (d) => patch(d, 'SPEC.md',
    '### 11.1 A screenless assistant routes through the intermediary (v2.7)',
    '### 11.1 Removed'),
  /11\.1/);

testCase('the SPEC goes back to calling the voice surface undecided', 'red',
  (d) => patch(d, 'SPEC.md',
    'The voice-only row is the one this table could not fill when it',
    'One surface is deliberately absent from that table: a voice-only\n'
    + 'interface with no nodes to mark at all, and it is undecided.\n'
    + 'The voice-only row is the one this table could not fill when it'),
  /undecided/);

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

testCase('the landing goes back to defining the protocol as DOM markup', 'red',
  (d) => patch(d, 'index.html',
    'NAC3 names what an application declares',
    'NAC3 names what lives in the DOM. Everything here is outside that line. Also'),
  /no longer says/);

testCase('the landing stops linking section 19', 'red',
  (d) => patch(d, 'index.html',
    'SPEC.html#19-headless-profile-the-manifest-as-the-surface-v27', '#nowhere'),
  /section 19/);

testCase('the receipt the voice card quotes drifts from what the runner counts', 'red',
  (d) => patchJson(d, 'i18n/en.json', (o) => {
    o['surf.s4.p'] = o['surf.s4.p'].replace('Receipt: 35 of 35', 'Receipt: 35 of 40');
  }),
  /receipt of voice-only/);

testCase('the voice card stops quoting a receipt at all', 'red',
  (d) => patchJson(d, 'i18n/en.json', (o) => {
    o['surf.s4.p'] = o['surf.s4.p'].replace('Receipt: 35 of 35', 'It works');
  }),
  /quotes a receipt for voice-only/);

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

testCase('the headless-voice runner is not on disk', 'red',
  (d) => rmSync(join(d, 'scripts/run-demo-v27-headless-voice.mjs')),
  /runner on disk/);

testCase('the decision log stops naming the voice-only surface', 'red',
  (d) => {
    const p = join(d, 'docs/DECISIONS.md');
    const src = readFileSync(p, 'utf8');
    const i = src.indexOf('## D-25');
    writeFileSync(p, src.slice(0, i)
      + src.slice(i).replace(/s[o\u00f3]lo voz/g, 'interfaces de audio'), 'utf8');
  },
  /names the surface voice-only/);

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
    /* The figure moved on 2026-11-27 (PND-128): the landing named its
       last thirty-seven touchable elements, so the prose says 76 of
       76. The mutation is the same one -- a number the bench never
       measured -- and it is written against the CURRENT prose rather
       than a literal that went stale: patchJson throws if the
       replacement matches nothing, so a case whose anchor rots fails
       loudly instead of passing for the wrong reason. */
    o['cmp.p1'] = o['cmp.p1'].replace(/(\d+) of (\d+) interactive elements/,
      (m, a, b) => (Number(a) - 6) + ' of ' + b + ' interactive elements');
  }),
  /coverage, named elements/);

/* ---------------- D-38: the canvas rows (v2.11) ---------------- */

testCase('the 15.12 table sends the drawing canvas out of scope', 'red',
  (d) => patch(d, 'SPEC.md',
    '| Drawing and scene canvases (Excalidraw, Figma, Miro, Collabora, a chart painted into a `<canvas>`) | extension contract | 15.12.8 |',
    '| Drawing and scene canvases (Excalidraw, Figma, Miro, Collabora, a chart painted into a `<canvas>`) | out of scope | 15.12.8 |'),
  /drawing-canvases/);

testCase('the 15.12 table lets the RASTER in', 'red',
  (d) => patch(d, 'SPEC.md',
    '| The raster of a canvas (reading the bitmap, OCR over it, pointing by pixel) | out of scope | 15.12.8 |',
    '| The raster of a canvas (reading the bitmap, OCR over it, pointing by pixel) | extension contract | 15.12.8 |'),
  /canvas-raster/);

testCase('SPEC.md loses subsection 15.12.8', 'red',
  (d) => patch(d, 'SPEC.md', '#### 15.12.8 Drawing and scene canvases', '#### 15.12.9 Removed'),
  /subsection 15\.12\.8/);

testCase('the landing goes back to saying the drawing cannot be named', 'red',
  (d) => patch(d, 'index.html',
    'What stays outside is the raster itself.',
    'the toolbar around the drawing can be named; the drawing cannot.'),
  /the drawing cannot/);

testCase('the landing still says four surfaces after the fifth arrived', 'red',
  (d) => patch(d, 'index.html',
    'Five surfaces people actually bring',
    'Four surfaces people actually bring'),
  /Four surfaces people actually bring/);

testCase('the fifth surface card is painted but not declared in the manifest', 'red',
  (d) => patch(d, 'index.html',
    "{ id: 'nac_landing.surface.drawing', role: 'region',",
    "{ id: 'nac_landing.surface.drawing_renamed', role: 'region',"),
  /declares nac_landing\.surface\.drawing/);

testCase('the SECOND reference plugin of the canvas row loses its README', 'red',
  (d) => rmSync(join(d, 'demos/v29-chartjs-canvas/README.md')),
  /demo carries a README/);

testCase('the SECOND receipt quotes a count its runner never produced', 'red',
  (d) => patchJson(d, 'i18n/en.json', (o) => {
    o['surf.s5.p'] = o['surf.s5.p'].replace(/and (\d+) of (\d+) against Chart\.js/,
      'and 26 of 31 against Chart.js');
  }),
  /is complete and is the measured count/);

testCase('the decision log loses D-38', 'red',
  (d) => {
    const p = join(d, 'docs/DECISIONS.md');
    writeFileSync(p, readFileSync(p, 'utf8').split('D-38').join('D-99'), 'utf8');
  },
  /D-38/);

testCase('D-38 stops naming the surface it decided', 'red',
  (d) => {
    const p = join(d, 'docs/DECISIONS.md');
    writeFileSync(p, readFileSync(p, 'utf8').split('lienzo de dibujo').join('esa superficie'), 'utf8');
  },
  /names the surface drawing-canvases/);

console.log('');
console.log(passed + ' passed, ' + failures.length + ' failed');
if (passed + failures.length !== EXPECTED_CASES) {
  console.log('NOTE: this suite declares ' + EXPECTED_CASES + ' cases and ran ' + (passed + failures.length) + '.');
}
process.exit(failures.length ? 1 : 0);
