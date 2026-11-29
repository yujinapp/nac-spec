#!/usr/bin/env node
/* =====================================================================
   check-surface-doors.mjs -- refuse a tree where the surface doors stop
   agreeing with each other.

   WHY THIS EXISTS. On 2026-11-25 the owner decided which door each
   surface an adopter brings enters by (docs/DECISIONS.md D-25), and
   later the same day closed the row that decision had left open: the
   voice-only surface, which enters by TWO doors (D-26). That decision
   now lives in FIVE places at once: the normative text (SPEC.md
   15.12), the published landing page (the limit cards, the surface
   cards, the comparison block), ten translation catalogues, the decision
   log, and -- for the four surfaces that are reachable -- a reference
   plugin with a run receipt. A decision spread
   over five consumers with nothing comparing them is a decision that
   will drift, and the drift is invisible: every page still renders.

   So this is the producer. The table below is the only place the reparto
   is written down in machine-readable form, and every check reads the
   tree and compares it against the table.

   WHAT IT CHECKS
     1. SPEC 15.12 exists, and its table row for each surface declares
        the door this table says it has
     2. every SPEC subsection the table cites exists
     3. every landing id is PAINTED in index.html and DECLARED in its
        manifest (producer/consumer symmetry, SQ 14)
     4. every i18n key exists and is non-empty in all ten catalogues
     5. docs/DECISIONS.md carries D-25 and names every surface
     6. the four reachable surfaces have their demo, their README and
        their runner on disk, and the SPEC cites the runner
     7. the figures the landing QUOTES match bench/screenshot-vs-protocol.json
        -- the measured data is the producer of those numbers and the
        prose is a consumer of it
     8. the landing links the bench data and the file is really there
     9. the voice-only surface -- decided by D-26, after D-25 left it
        open -- carries BOTH its doors: the headless profile is a
        normative section of its own (SPEC 19) with its subsections, the
        broker path is written down (SPEC 11.1), and the landing claims
        it with the receipt its runner really produced

   WHAT IT DELIBERATELY DOES NOT CHECK: the TIMINGS the comparison
   paragraph quotes (5 ms, 19.5 s). Those are properties of the machine
   that ran the bench, not of this tree, and a gate that locked them
   would go red on a slower laptop while everything was correct. The
   locked figures are the ones that are properties of the pages: steps,
   bytes, frames, megapixels, coverage, and the ratio between them.

   Its red is scripts/test-surface-doors.mjs.

   Usage:  node scripts/check-surface-doors.mjs [--survey]
   Exit:   0 the five places agree, 1 at least one disagreement
   ASCII-only.
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SURVEY = process.argv.includes('--survey');

/* The reparto, owner decision D-25 (2026-11-25). Adding a surface here
   is the whole decision; everything else in the tree is checked against
   it. `door` is one of:
     extension-contract -- reachable, by a plugin that declares routing
     out-of-scope       -- declared as a published limit, refused not degraded
     measured-comparison -- not a surface: the way in that competes      */
export const SURFACE_DOORS = [
  {
    slug: 'virtualised-grids',
    door: 'extension-contract',
    spec: '15.12.1',
    spec_row: /Virtualised collections.*extension contract/,
    landing_id: 'nac_landing.surface.grid',
    i18n: ['surf.s1.h', 'surf.s1.p'],
    demo: 'demos/v27-virtual-grid',
    runner: 'scripts/run-demo-v27-virtual-grid.mjs',
    decision_word: 'grilla',
  },
  {
    slug: 'map-canvases',
    door: 'extension-contract',
    spec: '15.12.3',
    spec_row: /Map canvases.*extension contract/,
    landing_id: 'nac_landing.surface.map',
    i18n: ['surf.s2.h', 'surf.s2.p'],
    demo: 'demos/v26-leaflet-plugin',
    runner: 'scripts/run-demo-v26-leaflet-plugin.mjs',
    decision_word: 'mapa',
  },
  {
    slug: 'media-players',
    door: 'extension-contract',
    spec: '15.12.4',
    spec_row: /Media players reachable by script.*extension contract/,
    landing_id: 'nac_landing.surface.player',
    i18n: ['surf.s3.h', 'surf.s3.p'],
    demo: 'demos/v27-media-player',
    runner: 'scripts/run-demo-v27-media-player.mjs',
    decision_word: 'video',
  },
  {
    slug: 'native-media-controls',
    door: 'out-of-scope',
    spec: '15.12.4',
    spec_row: /media control bar.*out of scope/,
    landing_id: 'nac_landing.surface.player',   /* named in the same card */
    i18n: ['surf.s3.p'],
    decision_word: 'controles nativos',
  },
  {
    slug: 'embedded-pdf',
    door: 'out-of-scope',
    spec: '15.12.5',
    spec_row: /built-in viewer.*out of scope/,
    landing_id: 'nac_landing.limit.pdf',
    i18n: ['limits.l9.h', 'limits.l9.p'],
    decision_word: 'PDF',
  },
  {
    slug: 'xr-and-3d',
    door: 'out-of-scope',
    spec: '15.12.6',
    spec_row: /XR and 3D scenes.*out of scope/,
    landing_id: 'nac_landing.limit.xr',
    i18n: ['limits.l10.h', 'limits.l10.p'],
    decision_word: 'XR',
  },
  {
    /* The row D-25 could not fill. It is the only surface in the table
       with TWO doors, because the question was never routing: the
       application side enters by the extension contract in the headless
       profile (sec 19) and the agent side by the intermediary (11.1).
       Owner decision D-26, textual: "Haz los dos por favor." */
    slug: 'voice-only',
    door: 'headless-profile',
    spec: '15.12.7',
    spec_row: /Voice-only interfaces with no document.*headless profile/,
    landing_id: 'nac_landing.surface.voice',
    i18n: ['surf.s4.h', 'surf.s4.p', 'surf.link2'],
    demo: 'demos/v27-headless-voice',
    runner: 'scripts/run-demo-v27-headless-voice.mjs',
    decision_word: 'solo voz',
    /* The two normative sections this door needs, and the subsections
       that make each one more than a heading. A door declared in a
       table and nowhere else is the drift this gate exists to refuse. */
    spec_sections: [
      '## 19. Headless profile -- the manifest as the surface (v2.7)',
      '### 19.1 The profile is declared, and the predicate is mechanical',
      '### 19.2 Resolution without a document',
      '### 19.3 The DOM primitives fail closed',
      '### 19.4 Confirmation and provenance without DOM events',
      '### 19.5 What the profile does not promise',
      '### 11.1 A screenless assistant routes through the intermediary (v2.7)',
    ],
    /* The receipt the landing card quotes, and where the runner writes
       the number it really measured. */
    receipt: { assertions: 35, i18n_key: 'surf.s4.p', re: /Receipt: (\d+) of (\d+)/ },
  },
  {
    /* The surface that gives section 15 its name, and the row this
       table did not have until v2.11. It enters by TWO rows, which is
       the shape of the decision: its objects come in, its pixels stay
       out. Owner decision D-38, textual: "1) el lienzo de dibujo entra
       por el contrato de extension y la tarjeta de la portada se
       reescribe en diez idiomas." */
    slug: 'drawing-canvases',
    door: 'extension-contract',
    decision_id: 'D-38',
    spec: '15.12.8',
    spec_row: /Drawing and scene canvases.*extension contract/,
    landing_id: 'nac_landing.surface.drawing',
    i18n: ['surf.s5.h', 'surf.s5.p'],
    demo: 'demos/v29-excalidraw-canvas',
    runner: 'scripts/run-demo-v29-excalidraw-canvas.mjs',
    /* The convention was designed against TWO surfaces rather than
       one and hoped for, so the second one is checked like the first. */
    also: [{ demo: 'demos/v29-chartjs-canvas',
             runner: 'scripts/run-demo-v29-chartjs-canvas.mjs' }],
    decision_word: 'lienzo de dibujo',
    receipts: [
      { assertions: 47, i18n_key: 'surf.s5.p',
        re: /Receipt: (\d+) of (\d+) against Excalidraw/,
        runner: 'scripts/run-demo-v29-excalidraw-canvas.mjs' },
      { assertions: 26, i18n_key: 'surf.s5.p',
        re: /and (\d+) of (\d+) against Chart\.js/,
        runner: 'scripts/run-demo-v29-chartjs-canvas.mjs' },
    ],
  },
  {
    /* The other half of D-38, and the reason the landing card changed:
       what is refused is the RASTER, not the drawing. */
    slug: 'canvas-raster',
    door: 'out-of-scope',
    decision_id: 'D-38',
    spec: '15.12.8',
    spec_row: /raster of a canvas.*out of scope/,
    landing_id: 'nac_landing.limit.canvas',
    i18n: ['limits.l1.h', 'limits.l1.p'],
    decision_word: 'raster',
  },
  {
    slug: 'screenshot-agents',
    door: 'measured-comparison',
    spec: null,
    spec_row: null,
    landing_id: 'nac_landing.compare.screenshot',
    i18n: ['cmp.label', 'cmp.p1', 'cmp.p2', 'cmp.p3'],
    bench: 'bench/screenshot-vs-protocol.json',
    decision_word: 'captura de pantalla',
  },
];

export const LANGS = ['en', 'es', 'pt', 'fr', 'it', 'de', 'ja', 'zh', 'hi', 'ar'];
export const SPEC_SECTION = '### 15.12 Which surface enters by which door';
export const BENCH_FILE = 'bench/screenshot-vs-protocol.json';
export const DECISION_ID = 'D-25';
export const DECISION_ID_VOICE = 'D-26';
export const DECISION_ID_CANVAS = 'D-38';

/* The figures the English comparison paragraphs quote. Each one names
   where the measured value lives in the bench data, so the prose cannot
   drift from the run that produced it. */
/* The three sentences D-26 replaced. Each one defined this protocol as
   markup over a document; the decision says it is a contract about what
   an application DECLARES, with the document as its most common
   incarnation. A tree where any of them came back is a tree that says
   two different things about what it is. */
export const OLD_FRAMES = [
  'NAC3 names what lives in the DOM',
  'Markup names what lives in the document',
  'Three surfaces people actually bring',
  /* D-38 rewrote the limit card in ten languages: the limit is the
     raster, not the drawing. The sentence below told an evaluator the
     opposite of what the `canvas` role says, and a tree that brings it
     back says two different things about the same surface. */
  'the drawing cannot',
  'Four surfaces people actually bring',
];

export const QUOTED_FIGURES = [
  { label: 'coverage, named elements', key: 'cmp.p1', re: /(\d+) of (\d+) interactive elements/,
    from: (b) => [b.coverage_where_screenshots_win.carrying_a_nac3_name,
                  b.coverage_where_screenshots_win.interactive_elements] },
  { label: 'grid task, protocol steps', key: 'cmp.p2', re: /protocol (\d+) steps/,
    from: (b) => [task(b, 'grid.open_row_4000').protocol.steps] },
  { label: 'grid task, protocol kB read', key: 'cmp.p2', re: /([\d.]+) kB of declaration/,
    from: (b) => [Math.round(task(b, 'grid.open_row_4000').protocol.bytes_read / 100) / 10] },
  { label: 'grid task, screenshot frames', key: 'cmp.p2', re: /(\d+) frames/,
    from: (b) => [task(b, 'grid.open_row_4000').screenshot.frames] },
  { label: 'grid task, screenshot megapixels', key: 'cmp.p2', re: /(\d+) megapixels/,
    from: (b) => [Math.round(task(b, 'grid.open_row_4000').screenshot.pixels / 1e6)] },
];

function deaccent(str) {
  return str.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function task(bench, id) {
  const t = (bench.tasks || []).filter((x) => x.id === id)[0];
  if (!t) throw new Error('the bench data has no task ' + id);
  return t;
}

/* ------------------------------------------------------------------ */

function main() {
const findings = [];
let checks = 0;
function check(name, ok, detail) {
  checks++;
  if (ok) { if (SURVEY) console.log('OK    ' + name + (detail ? ' -- ' + detail : '')); return; }
  findings.push(name + (detail ? ': ' + detail : ''));
  console.log('FAIL  ' + name + (detail ? ' -- ' + detail : ''));
}

function read(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
}

const spec = read('SPEC.md');
const landing = read('index.html');
const decisions = read('docs/DECISIONS.md');

/* ---- 1 + 2: the normative text ---- */
check('SPEC.md carries section 15.12', !!spec && spec.includes(SPEC_SECTION));
if (spec) {
  const subs = [...new Set(SURFACE_DOORS.map((s) => s.spec).filter(Boolean))];
  for (const sub of subs) {
    check('SPEC.md has subsection ' + sub, spec.includes('#### ' + sub + ' '));
  }
  for (const s of SURFACE_DOORS) {
    if (!s.spec_row) continue;
    check('SPEC 15.12 table sends ' + s.slug + ' to ' + s.door, s.spec_row.test(spec),
      s.spec_row.source);
  }
  /* 9: the seventh surface carries both of its doors, as sections and
     not only as a row in the table (D-26). */
  for (const s of SURFACE_DOORS.filter((x) => Array.isArray(x.spec_sections))) {
    for (const heading of s.spec_sections) {
      check('SPEC carries "' + heading.replace(/^#+ /, '') + '" for ' + s.slug,
        spec.includes(heading), heading);
    }
  }
  check('SPEC no longer declares the voice-only surface undecided',
    !/voice-only\s+interface with no nodes[\s\S]{0,400}undecided/.test(spec));
}

/* ---- 3: painted and declared on the landing ---- */
if (landing) {
  for (const s of SURFACE_DOORS) {
    const painted = (landing.match(new RegExp('data-nac-id="' + s.landing_id + '"', 'g')) || []).length;
    const declared = landing.includes("id: '" + s.landing_id + "'");
    check('landing paints ' + s.landing_id + ' exactly once', painted === 1, String(painted));
    check('landing manifest declares ' + s.landing_id, declared);
  }
  check('landing links the bench raw data',
    landing.includes('href="' + BENCH_FILE + '"'), BENCH_FILE);
  /* 9, the other half: the landing CLAIMS it, and links the section
     that makes the claim normative. */
  check('the landing claims the voice-only surface',
    /voice-only/i.test(landing));
  check('and links section 19 by its real anchor',
    landing.includes('SPEC.html#19-headless-profile-the-manifest-as-the-surface-v27'));
  /* D-26 also rewrote the three sentences with which this product
     DEFINED itself as a markup layer for documents. That reframing is a
     consumer of the decision like any other, so a tree that reverts any
     of the three is refused. Locked in English -- the catalogues are
     translations of it, and a lock per language would be ten locks on
     one sentence. */
  for (const frame of OLD_FRAMES) {
    check('the landing no longer says "' + frame.slice(0, 44) + '"',
      !landing.includes(frame), frame);
  }
}

/* ---- 4: the ten catalogues ---- */
const cats = {};
for (const lang of LANGS) {
  const raw = read('i18n/' + lang + '.json');
  if (!raw) { check('i18n/' + lang + '.json exists', false); continue; }
  try { cats[lang] = JSON.parse(raw); }
  catch (e) { check('i18n/' + lang + '.json parses', false, e.message); }
}
const keys = [...new Set(SURFACE_DOORS.flatMap((s) => s.i18n))];
for (const lang of Object.keys(cats)) {
  const missing = keys.filter((k) => !String(cats[lang][k] || '').trim());
  check('i18n/' + lang + '.json carries every surface key', missing.length === 0,
    missing.length ? missing.join(', ') : keys.length + ' keys');
}

/* ---- 5: the decision log ---- */
check('docs/DECISIONS.md carries ' + DECISION_ID, !!decisions && decisions.includes(DECISION_ID));
check('docs/DECISIONS.md carries ' + DECISION_ID_CANVAS,
  !!decisions && decisions.includes(DECISION_ID_CANVAS));
if (decisions && decisions.includes(DECISION_ID)) {
  /* The decision log is the owner's Spanish, accents included; this
     file is ASCII. Compare without diacritics so a word written
     "solo voz" here matches "solo voz" written properly there. */
  for (const s of SURFACE_DOORS) {
    /* A surface names its own decision when a later one added it;
       everything else is D-25, where the reparto was decided. */
    const id = s.decision_id || DECISION_ID;
    const at = decisions.indexOf(id);
    if (at === -1) { check(id + ' is in the decision log', false, s.slug); continue; }
    const flat = deaccent(decisions.slice(at).toLowerCase());
    check(id + ' names the surface ' + s.slug,
      flat.includes(deaccent(s.decision_word.toLowerCase())), s.decision_word);
  }
}

/* ---- 6: the reference plugins and their receipts ---- */
for (const s of SURFACE_DOORS.filter((x) => !!x.demo)) {
  /* A surface may carry more than one reference plugin -- a
     convention designed against two libraries is checked against
     both. The extra ones are held exactly to the same bar. */
  const pairs = [{ demo: s.demo, runner: s.runner }].concat(s.also || []);
  for (const p of pairs) {
    check(s.slug + ' has its demo on disk', fs.existsSync(path.join(ROOT, p.demo)), p.demo);
    check(s.slug + ' demo carries a README',
      fs.existsSync(path.join(ROOT, p.demo, 'README.md')), p.demo);
    check(s.slug + ' has its runner on disk', fs.existsSync(path.join(ROOT, p.runner)), p.runner);
    if (spec) {
      check('SPEC 15.12 cites the runner of ' + s.slug, spec.includes(p.runner), p.runner);
    }
  }
}

/* ---- 6b: a receipt the landing quotes is a number a runner produced ---- */
for (const s of SURFACE_DOORS.filter((x) => x.receipt || x.receipts)) {
  const receipts = s.receipts || [s.receipt];
  for (const r of receipts) {
    const text = String((cats.en || {})[r.i18n_key] || '');
    const m = r.re.exec(text);
    check('the landing quotes a receipt for ' + s.slug, !!m, r.i18n_key + ' ' + r.re.source);
    if (m) {
      check('the receipt of ' + s.slug + ' is complete and is the measured count',
        Number(m[1]) === r.assertions && Number(m[2]) === r.assertions,
        'prose ' + m[1] + '/' + m[2] + ' vs declared ' + r.assertions);
    }
    const runner = read(r.runner || s.runner);
    check('the runner of ' + s.slug + ' is the one that produces it',
      !!runner && runner.includes('assertions passed'), r.runner || s.runner);
  }
}

/* ---- 7: the quoted figures against the measured data ---- */
const benchRaw = read(BENCH_FILE);
check('the bench data is on disk', !!benchRaw, BENCH_FILE);
let bench = null;
if (benchRaw) {
  try { bench = JSON.parse(benchRaw); }
  catch (e) { check('the bench data parses', false, e.message); }
}
if (bench) {
  check('the bench data carries its three tasks',
    (bench.tasks || []).length === 3, String((bench.tasks || []).length));
  check('the bench data declares what it did NOT measure',
    Array.isArray(bench.not_measured) && bench.not_measured.length >= 2,
    String((bench.not_measured || []).length));
  check('the bench data still declares the vision-model gap as unmeasured',
    JSON.stringify(bench.not_measured || []).toLowerCase().includes('vision model'));

  const en = cats.en || {};
  for (const fig of QUOTED_FIGURES) {
    const text = String(en[fig.key] || '');
    const m = fig.re.exec(text);
    if (!m) { check('the landing quotes ' + fig.label, false, 'not found in ' + fig.key); continue; }
    let expected;
    try { expected = fig.from(bench); }
    catch (e) { check('the bench data carries ' + fig.label, false, e.message); continue; }
    const got = m.slice(1).map(Number);
    const same = expected.length === got.length &&
      expected.every((v, i) => Math.abs(v - got[i]) < 0.051);
    check('the landing figure matches the measurement: ' + fig.label, same,
      'prose ' + got.join('/') + ' vs measured ' + expected.join('/'));
  }
  /* the ratio the prose rounds */
  const g = task(bench, 'grid.open_row_4000');
  const ratio = g.derived.screenshot_image_tokens_estimate / g.derived.protocol_text_tokens_estimate;
  const quoted = /about (\d+) times the input/.exec(String((cats.en || {})['cmp.p2']) || '');
  check('the landing quotes the input ratio', !!quoted);
  if (quoted) {
    const q = Number(quoted[1]);
    check('the quoted ratio is within 5 per cent of the measured one',
      Math.abs(q - ratio) / ratio < 0.05, 'prose ' + q + ' vs measured ' + ratio.toFixed(0));
  }
}

/* ---- 8: the link target really exists ---- */
check('the file the landing links is the file the bench writes',
  fs.existsSync(path.join(ROOT, BENCH_FILE)), BENCH_FILE);

console.log('');
if (findings.length) {
  console.log('REFUSED -- ' + findings.length + ' of ' + checks + ' checks disagree.');
  console.log('The surface doors are an owner decision (D-25, extended by D-26) with five');
  console.log('consumers. One of them');
  console.log('has drifted: fix the consumer, or change SURFACE_DOORS in this file if the');
  console.log('DECISION itself changed -- and then bring the other four along in the same commit.');
  process.exit(1);
}
const plugins = SURFACE_DOORS.filter((s) => !!s.demo)
  .reduce((n, s) => n + 1 + (s.also || []).length, 0);
console.log('OK -- the surface doors agree across SPEC 15.12 + 19 + 11.1, the landing, ten');
console.log('catalogues, the decision log, ' + plugins +
  ' reference plugins and the measured bench (' + checks + ' checks).');
process.exit(0);
}

/* Imported for its exported table (its own red suite does that) it must
   stay silent; run only when it IS the command. */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
