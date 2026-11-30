#!/usr/bin/env node
/**
 * Layer 2 demo runner: V29-01, SPEC 15.12.8 against a REAL drawing
 * editor (Excalidraw 0.17.6).
 *
 * WHY THIS ONE EXISTS. Section 15 is called "canvas + API surfaces"
 * and its motivation has named Excalidraw since v2.5, but until v2.11
 * the table of 15.12 had no row for a drawing canvas and this project
 * had no receipt against one. demos/v25-canvas-api/ drives a target WE
 * wrote; this one drives an editor we do not control, did not write,
 * and cannot adjust when the contract does not fit.
 *
 * WHAT A PASS MEANS. Every effect is checked TWICE where it can be:
 * once through the protocol (NAC.call / NAC.read) and once against the
 * library's own API (getSceneElements / getAppState), so a green means
 * the thing happened in the APPLICATION and not merely in our own
 * bookkeeping. And the whole point of the surface is asserted head on:
 * while the index carries twelve objects, the editor contributes ZERO
 * addressable nodes to the DOM.
 *
 * It serves the repository over a local HTTP server, so there is no
 * step for a human to run first. Excalidraw and React come from unpkg
 * with pinned SRI hashes: no network, no run -- and the runner says so
 * instead of reporting a green it did not measure.
 *
 * Evidence: evidence/v29-excalidraw-canvas/<YYYY-MM-DD>/*.png + run-log.{json,txt}
 *
 * Exit codes:
 *   0 -- every assertion passed
 *   1 -- one or more assertions failed
 *   2 -- harness error (no browser, no network, page never booted)
 */

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const RUN_DATE  = new Date().toISOString().slice(0, 10);
const EVID_DIR  = path.join(REPO_ROOT, 'evidence', 'v29-excalidraw-canvas', RUN_DATE);
const PORT      = Number(process.env.PORT || 8871);
const PINNED    = '@excalidraw/excalidraw@0.17.6';

fs.mkdirSync(EVID_DIR, { recursive: true });

const log_lines = [];
function log(...args) {
  const line = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  console.log(line);
  log_lines.push(new Date().toISOString().slice(11, 23) + ' ' + line);
}

let failures = 0;
const results = [];
function assert(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? null : detail });
  if (ok) log('PASS', name);
  else { failures++; log('FAIL', name, detail != null ? JSON.stringify(detail) : ''); }
}

/* ---------- the static server (so nothing has to be started first) ---------- */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8',
};

function serveRepo(port) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const abs = path.resolve(REPO_ROOT, rel);
    if (!abs.startsWith(REPO_ROOT)) { res.writeHead(403).end('no'); return; }
    let file = abs;
    try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); }
    catch { res.writeHead(404).end('not found'); return; }
    try {
      const body = fs.readFileSync(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

/* ---------- harness ---------- */

async function main() {
  log('V29-01 Layer 2 demo runner -- SPEC 15.12.8 against real Excalidraw 0.17.6');
  log('  repo root  ', REPO_ROOT);
  log('  evidence   ', EVID_DIR);

  const bundle = path.join(REPO_ROOT, 'runtime', 'dist', 'nac.browser.js');
  if (!fs.existsSync(bundle)) {
    log('CRITICAL: runtime/dist/nac.browser.js is missing. Run: cd runtime && npm run build');
    process.exit(2);
  }
  const bundleSrc = fs.readFileSync(bundle, 'utf8');
  if (!/registerApiHandle/.test(bundleSrc) || !/emitter-listen/.test(bundleSrc)) {
    log('CRITICAL: runtime/dist/nac.browser.js predates the v2.6 hooks. Run: cd runtime && npm run build');
    process.exit(2);
  }

  let server;
  try { server = await serveRepo(PORT); }
  catch (e) { log('CRITICAL: cannot serve the repo on port ' + PORT + ': ' + e.message); process.exit(2); }
  const BASE = 'http://127.0.0.1:' + PORT;
  log('  serving    ', BASE);

  let browser;
  try { browser = await chromium.launch({ headless: true }); }
  catch (e) {
    log('CRITICAL: failed to launch chromium: ' + e.message);
    log('  hint: npx playwright install chromium');
    server.close();
    process.exit(2);
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const externalFailures = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (/unpkg\.com|ERR_/.test(text)) externalFailures.push(text);
    else consoleErrors.push(text);
  });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (/^https?:\/\/(?!127\.0\.0\.1)/.test(u)) externalFailures.push('requestfailed ' + u);
  });

  const DEMO_URL = BASE + '/demos/v29-excalidraw-canvas/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 60000 });

  try {
    await page.waitForFunction(() => window.__demo_ready === true, { timeout: 40000 });
  } catch {
    log('CRITICAL: the demo never booted. Excalidraw and React are loaded from unpkg with');
    log('  pinned SRI hashes -- with no network, or with a hash the CDN no longer matches,');
    log('  the page cannot come up and this run measures nothing.');
    log('  external resource failures seen: ' + JSON.stringify(externalFailures.slice(0, 5)));
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  /* ============ the library under test is really here ============ */

  const pageSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'demos', 'v29-excalidraw-canvas', 'index.html'), 'utf8');
  assert('the page pins the version of the editor it claims (' + PINNED + ')',
    pageSrc.includes(PINNED) && /integrity="sha384-/.test(pageSrc), PINNED);

  const libShape = await page.evaluate(() => {
    const api = window.__demo && window.__demo.api;
    const lib = window.ExcalidrawLib || {};
    return {
      api_methods: ['updateScene', 'getSceneElements', 'getAppState', 'scrollToContent']
        .filter((m) => api && typeof api[m] === 'function'),
      /* Excalidraw itself is a React component -- an object, not a
         function -- so presence is what is asserted for it. */
      lib_exports: ['Excalidraw', 'convertToExcalidrawElements', 'newElementWith', 'getSceneVersion']
        .filter((m) => lib[m] != null),
    };
  });
  assert('the live editor exposes the four API calls this plugin routes to',
    libShape.api_methods.length === 4, libShape.api_methods);
  assert('and the four library exports the facade uses',
    libShape.lib_exports.length === 4, libShape.lib_exports);

  const rt = await page.evaluate(() => ({ v: window.NAC.version, s: window.NAC.spec_version }));
  const [maj, min] = String(rt.v || '').split('.').map(Number);
  assert('the page is running a runtime with the v2.6 plugin contract (>= 2.6)',
    maj === 2 && min >= 6, rt);

  await page.screenshot({ path: path.join(EVID_DIR, '01-empty-board.png') });

  /* ============ the board starts empty, and has no nodes ============ */

  const empty = await page.evaluate(async () => ({
    count: await NAC.read('excalidraw.scene', 'objects.count'),
    nodes_inside: document.querySelectorAll('#board [data-nac-id]').length,
    canvases: document.querySelectorAll('#board canvas').length,
  }));
  assert('the board starts with no objects', Number(empty.count) === 0, empty.count);
  assert('the editor surface really is a canvas', empty.canvases >= 1, empty.canvases);

  /* ============ discovery: an agent that never read the file ============ */

  const disc = await page.evaluate(() => {
    const list = NAC.plugins();
    /* 15.10 publishes the descriptor with verbs, state and events as
       ARRAYS carrying their own path, not as maps. */
    const d = NAC.describePlugin('excalidraw.scene');
    const byPath = (rows, p) => rows.filter((r) => (r.verb_path || r.path || r.state_path ||
      r.event_path) === p)[0] || {};
    const create = byPath(d.verbs, 'object.create');
    const move = byPath(d.verbs, 'object.move');
    const param = (v, n) => (v.params || []).filter((p) => p.name === n)[0] || {};
    return {
      slugs: list.map((p) => p.slug),
      verbs: d.verbs.map((v) => v.verb_path).sort(),
      states: d.state.map((s) => s.state_path || s.path).sort(),
      events: d.events.map((e) => e.event_path || e.path).sort(),
      all_labelled: d.verbs.every((v) => !!v.label),
      create_classes: param(create, 'class').enum,
      move_unit: param(move, 'x').unit,
    };
  });
  assert('an agent that never read the plugin file finds it', disc.slugs.indexOf('excalidraw.scene') !== -1, disc.slugs);
  assert('the manifest declares the eleven verbs of the surface', disc.verbs.length === 11, disc.verbs);
  assert('every verb carries a label (15.11)', disc.all_labelled === true);
  assert('object.create declares the classes it accepts, as an enum',
    Array.isArray(disc.create_classes) && disc.create_classes.indexOf('diamond') !== -1, disc.create_classes);
  assert('object.move declares that its coordinates are SCENE units, not pixels',
    disc.move_unit === 'scene units', disc.move_unit);
  assert('the manifest declares objects.index -- the index of the interior',
    disc.states.indexOf('objects.index') !== -1, disc.states);

  /* ============ the protocol draws the whole diagram ============ */

  await page.evaluate(() => window.__drawFlow());
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(EVID_DIR, '02-drawn-by-the-protocol.png') });

  const drawn = await page.evaluate(async () => {
    const index = await NAC.read('excalidraw.scene', 'objects.index');
    const count = await NAC.read('excalidraw.scene', 'objects.count');
    /* the library's own answer, not ours */
    const own = window.__demo.api.getSceneElements().filter((e) => !e.isDeleted);
    return {
      index, count,
      own_total: own.length,
      names: index.map((o) => o.name),
      classes: index.map((o) => o['class']),
      labels: index.filter((o) => o.label).map((o) => o.label),
      nodes_inside: document.querySelectorAll('#board [data-nac-id]').length,
      boxes_complete: index.every((o) => o.box && typeof o.box.x === 'number' &&
        typeof o.box.width === 'number'),
    };
  });
  assert('twelve calls put twelve objects on the board', drawn.index.length === 12, drawn.index.length);
  assert('and the protocol count agrees with the index', Number(drawn.count) === 12, drawn.count);
  assert('the library itself holds more elements than the index addresses (labels are not objects)',
    drawn.own_total > drawn.index.length, { own: drawn.own_total, addressable: drawn.index.length });
  assert('every object carries a name that is unique in the scene',
    new Set(drawn.names).size === drawn.names.length, drawn.names);
  assert('the diamond, the ellipse and the text the agent asked for are there',
    ['diamond', 'ellipse', 'text'].every((c) => drawn.classes.indexOf(c) !== -1), drawn.classes);
  assert('every entry of the index carries a box in scene units', drawn.boxes_complete === true);
  assert('the labels the agent wrote are readable back from the index',
    drawn.labels.indexOf('Eligible?') !== -1 && drawn.labels.indexOf('Intake') !== -1, drawn.labels);
  assert('the arrows declare the two objects they join',
    drawn.index.filter((o) => o['class'] === 'arrow' && o.from && o.to).length === 5,
    drawn.index.filter((o) => o['class'] === 'arrow').map((o) => o.from + '->' + o.to));

  /* THE WHOLE POINT OF THE SURFACE. Twelve objects are on the board
     and the DOM knows about none of them. */
  assert('the interior contributes ZERO addressable nodes to the DOM',
    drawn.nodes_inside === 0, drawn.nodes_inside);

  const treeBlind = await page.evaluate(async () => {
    const index = await NAC.read('excalidraw.scene', 'objects.index');
    const ids = index.map((o) => o.id);
    const tree = await NAC.tree();
    const flat = JSON.stringify(tree);
    return { hits: ids.filter((id) => flat.indexOf(id) !== -1).length, total: ids.length };
  });
  assert('and NAC.tree() -- which resolves against the document -- sees none of them',
    treeBlind.hits === 0, treeBlind);

  /* ============ manipulate the properties of what was created ============ */

  const styled = await page.evaluate(async () => {
    const before = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'decision')[0];
    await NAC.call('excalidraw.scene', 'object.style',
      { object: 'decision', colour: 'green', stroke_width: 4 });
    const after = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'decision')[0];
    const own = window.__demo.api.getSceneElements().filter((e) => e.id === after.id)[0];
    return { before, after, own_stroke: own.strokeColor, own_width: own.strokeWidth };
  });
  assert('object.style repaints the object through the protocol',
    styled.after.stroke !== styled.before.stroke, [styled.before.stroke, styled.after.stroke]);
  assert('and the library itself carries the new stroke and width',
    styled.own_stroke === styled.after.stroke && styled.own_width === 4,
    { stroke: styled.own_stroke, width: styled.own_width });

  const moved = await page.evaluate(async () => {
    const ix0 = await NAC.read('excalidraw.scene', 'objects.index');
    const before = ix0.filter((o) => o.name === 'reject')[0];
    const arrowBefore = ix0.filter((o) => o.name === 'reject_to_archive')[0];
    await NAC.call('excalidraw.scene', 'object.move', { object: 'reject', x: 620, y: 470 });
    const ix1 = await NAC.read('excalidraw.scene', 'objects.index');
    const after = ix1.filter((o) => o.name === 'reject')[0];
    const arrowAfter = ix1.filter((o) => o.name === 'reject_to_archive')[0];
    const own = window.__demo.api.getSceneElements().filter((e) => e.id === after.id)[0];
    return { before, after, arrowBefore, arrowAfter, own_x: own.x, own_y: own.y };
  });
  assert('object.move puts the object where the agent asked, in scene units',
    moved.after.box.x === 620 && moved.after.box.y === 470, moved.after.box);
  assert('and the library itself agrees on the new position',
    moved.own_x === 620 && moved.own_y === 470, { x: moved.own_x, y: moved.own_y });
  assert('the arrow that ends in the moved object was re-routed with it',
    moved.arrowAfter.box.y !== moved.arrowBefore.box.y,
    [moved.arrowBefore.box, moved.arrowAfter.box]);

  const resized = await page.evaluate(async () => {
    await NAC.call('excalidraw.scene', 'object.resize',
      { object: 'intake', width: 260, height: 110 });
    const o = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((x) => x.name === 'intake')[0];
    const own = window.__demo.api.getSceneElements().filter((e) => e.id === o.id)[0];
    return { box: o.box, own: { w: own.width, h: own.height } };
  });
  assert('object.resize changes the box the index reports',
    resized.box.width === 260 && resized.box.height === 110, resized.box);
  assert('and the library itself holds the new size',
    resized.own.w === 260 && resized.own.h === 110, resized.own);

  const relabelled = await page.evaluate(async () => {
    const before = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'triage')[0];
    await NAC.call('excalidraw.scene', 'object.label',
      { object: 'triage', text: 'Triage (24h)' });
    const after = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'triage')[0];
    return { before, after };
  });
  assert('object.label rewrites the label of an object', relabelled.after.label === 'Triage (24h)',
    relabelled.after.label);
  /* The convention's load-bearing rule: the application may rebuild
     the object -- the library's handle changes -- and the NAME, which
     is the identity an agent holds, does not. */
  assert('the name survives the application rebuilding the object',
    relabelled.after.name === 'triage' && relabelled.after.id !== relabelled.before.id,
    { name: relabelled.after.name, id_changed: relabelled.after.id !== relabelled.before.id });

  /* PND-179 / D-40. A label does not survive the trip unchanged: the
     editor re-lays it out to the width of its box and keeps the
     laid-out form in `text`, the typed one in `originalText`. Until
     2026-11-30 the index published `text`, so object.label reported
     ok and objects.index answered with a string the agent had never
     written -- the shape of a success nobody can verify. The index
     now publishes BOTH, `label` carrying the DATA. The text below is
     chosen to be wider than the 260-unit box the resize left behind,
     so the editor MUST break it; a label that happened to fit would
     assert nothing. */
  const NL = String.fromCharCode(10);
  const wrapped = await page.evaluate(async () => {
    const TYPED = 'Triage within twenty four hours of intake';
    await NAC.call('excalidraw.scene', 'object.label',
      { object: 'triage', text: TYPED });
    const o = (await NAC.read('excalidraw.scene', 'objects.index'))
      .filter((x) => x.name === 'triage')[0];
    const own = window.__demo.api.getSceneElements()
      .filter((e) => e.type === 'text' && e.containerId === o.id)[0] || null;
    return {
      typed: TYPED, label: o.label, wrapped: o.label_wrapped,
      name: o.name,
      library_text: own ? own.text : null,
      library_original: own ? own.originalText : null
    };
  });
  assert('the editor really did break the label (otherwise the three below assert nothing)',
    typeof wrapped.library_text === 'string' && wrapped.library_text.indexOf(NL) !== -1,
    wrapped.library_text);
  assert('objects.index reports label exactly as the agent typed it',
    wrapped.label === wrapped.typed, { typed: wrapped.typed, label: wrapped.label });
  assert('label_wrapped carries the form the application laid out',
    wrapped.wrapped === wrapped.library_text && wrapped.wrapped !== wrapped.label,
    wrapped.wrapped);
  /* Measured while writing this: the editor does not REPLACE the space
     it breaks on, it ADDS a newline after it, so the laid-out form
     carries "within \n" -- space and newline together. Collapsing runs
     of whitespace is therefore part of the comparison and not a
     convenience, and it is the reason the two fields cannot be derived
     from one another by any rule an agent could be told. */
  assert('the laid-out form lost no word: it is the typed text plus line breaks',
    String(wrapped.wrapped).split(NL).join(' ').replace(/ +/g, ' ').trim() === wrapped.typed,
    wrapped.wrapped);
  assert('and the name did not move because the text was re-laid out (15.12.8 rule 3)',
    wrapped.name === 'triage', wrapped.name);

  await page.screenshot({ path: path.join(EVID_DIR, '03-restyled-moved-relabelled.png') });

  const selected = await page.evaluate(async () => {
    await NAC.call('excalidraw.scene', 'object.select', { object: 'approve' });
    const names = await NAC.read('excalidraw.scene', 'selection.names');
    const ix = await NAC.read('excalidraw.scene', 'objects.index');
    const approve = ix.filter((o) => o.name === 'approve')[0];
    const own = window.__demo.api.getAppState().selectedElementIds || {};
    return { names, own_selected: !!own[approve.id], flagged: approve.selected };
  });
  assert('object.select selects through the protocol', selected.names.join(',') === 'approve',
    selected.names);
  assert('and the editor itself reports that very element as selected',
    selected.own_selected === true && selected.flagged === true, selected);

  await page.screenshot({ path: path.join(EVID_DIR, '04-selected.png') });

  /* ============ the two refusals of 15.12.8 ============ */

  const refusals = await page.evaluate(async () => {
    const out = {};
    const grab = (p) => p.then(() => ({ code: null }), (e) => ({ code: e.code, msg: e.message }));
    out.not_found = await grab(NAC.call('excalidraw.scene', 'object.move',
      { object: 'no_such_object', x: 1, y: 1 }));
    out.bad_class = await grab(NAC.call('excalidraw.scene', 'object.create',
      { name: 'x', 'class': 'hologram' }));
    out.name_taken = await grab(NAC.call('excalidraw.scene', 'object.create',
      { name: 'intake', 'class': 'rectangle' }));
    out.nothing_to_change = await grab(NAC.call('excalidraw.scene', 'object.style',
      { object: 'intake' }));
    return out;
  });
  assert('an object the index does not carry is plugin.object_not_found',
    refusals.not_found.code === 'plugin.object_not_found', refusals.not_found);
  assert('a class the application does not have is `invalid` -- a contract error from the closed list',
    refusals.bad_class.code === 'invalid', refusals.bad_class);
  assert('a name already taken is refused in the plugin code space',
    refusals.name_taken.code === 'plugin.name_taken', refusals.name_taken);
  assert('a style call with nothing to change is refused, not silently ignored',
    refusals.nothing_to_change.code === 'invalid', refusals.nothing_to_change);

  const offscreen = await page.evaluate(async () => {
    await NAC.call('excalidraw.scene', 'view.scroll_to', { x: 4000, y: 4000 });
    const ix = await NAC.read('excalidraw.scene', 'objects.index');
    const refused = await NAC.call('excalidraw.scene', 'object.select', { object: 'intake' })
      .then(() => ({ code: null }), (e) => ({ code: e.code, msg: e.message }));
    return { refused, still_indexed: ix.length, visible: ix.filter((o) => o.in_viewport).length };
  });
  assert('an object out of view is plugin.object_offscreen, NOT not_found',
    offscreen.refused.code === 'plugin.object_offscreen', offscreen.refused);
  assert('and it is still in the index while it is not visible -- the 15.12.1 distinction',
    offscreen.still_indexed === 12 && offscreen.visible === 0, offscreen);

  await page.screenshot({ path: path.join(EVID_DIR, '05-scrolled-away.png') });

  const back = await page.evaluate(async () => {
    await NAC.call('excalidraw.scene', 'view.fit', {});
    const ix = await NAC.read('excalidraw.scene', 'objects.index');
    const ok = await NAC.call('excalidraw.scene', 'object.select', { object: 'intake' })
      .then((r) => r, (e) => ({ error: e.code }));
    return { visible: ix.filter((o) => o.in_viewport).length, ok };
  });
  assert('view.fit brings the drawing back and the same call then succeeds',
    back.visible === 12 && back.ok.selected === true, back);

  /* ============ the application's own event, declared ============ */

  const evented = await page.evaluate(async () => {
    const seen = [];
    await NAC.subscribe('excalidraw.scene', 'scene.changed', (p) => seen.push(p));
    await NAC.call('excalidraw.scene', 'object.create',
      { name: 'audit', 'class': 'rectangle', label: 'Audit', x: 60, y: 430, colour: 'amber' });
    await new Promise((r) => setTimeout(r, 400));
    const count = await NAC.read('excalidraw.scene', 'objects.count');
    const last = seen[seen.length - 1] || null;
    const values = last && last.values ? last.values : last;
    return { fired: seen.length, values: values, count: Number(count) };
  });
  assert('subscribing to the editor own change event delivers', evented.fired > 0, evented.fired);
  assert('and the event carries the observed state the manifest declared',
    !!(evented.values && evented.values['objects.count'] !== undefined &&
       evented.values['scene.version'] !== undefined), evented.values);
  assert('the thirteenth object is on the board', evented.count === 13, evented.count);

  const deleted = await page.evaluate(async () => {
    await NAC.call('excalidraw.scene', 'object.delete', { object: 'audit' });
    const ix = await NAC.read('excalidraw.scene', 'objects.index');
    return { count: ix.length, names: ix.map((o) => o.name) };
  });
  assert('object.delete removes it and the index agrees',
    deleted.count === 12 && deleted.names.indexOf('audit') === -1, deleted.count);

  /* ============ provenance ============ */

  const prov = await page.evaluate(() => {
    const rows = [];
    document.querySelectorAll('#log .entry .backend').forEach((el) => rows.push(el.textContent));
    return rows;
  });
  assert('provenance recorded the sdk-call dispatches',
    prov.filter((b) => b === 'sdk-call').length >= 12, prov.filter((b) => b === 'sdk-call').length);
  assert('provenance recorded the emitter-listen event',
    prov.filter((b) => b === 'emitter-listen').length >= 1,
    prov.filter((b) => b === 'emitter-listen').length);

  assert('zero console errors from the page or the contract',
    consoleErrors.length === 0, consoleErrors.slice(0, 5));
  if (externalFailures.length) {
    log('NOTE  ' + externalFailures.length + ' external resource failure(s) (CDN), not asserted: ' +
      JSON.stringify(externalFailures.slice(0, 3)));
  }

  await page.screenshot({ path: path.join(EVID_DIR, '06-final.png'), fullPage: true });

  /* ---------- receipts ---------- */
  const summary = {
    runner: 'run-demo-v29-excalidraw-canvas.mjs',
    rfc: 'V29-01',
    spec_section: '15.12.8',
    run_at: new Date().toISOString(),
    runtime_version: rt.v,
    spec_version: rt.s,
    third_party: { library: 'excalidraw', version: '0.17.6', source: 'unpkg (pinned SRI)' },
    url: DEMO_URL,
    assertions: results,
    passed: results.filter((r) => r.ok).length,
    failed: failures,
    console_errors: consoleErrors,
    external_resource_failures: externalFailures,
    screenshots: fs.readdirSync(EVID_DIR).filter((f) => f.endsWith('.png')).sort(),
  };
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.json'), JSON.stringify(summary, null, 2) + '\n');

  log('');
  log(failures === 0
    ? 'V29-01 DEMO PASS (' + summary.passed + ' of ' + results.length + ' assertions passed)'
    : 'V29-01 DEMO FAIL (' + failures + ' of ' + results.length + ' assertions failed)');
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.txt'), log_lines.join('\n') + '\n');

  await browser.close();
  server.close();
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  log('CRITICAL harness error: ' + (e && e.stack ? e.stack : e));
  try { fs.writeFileSync(path.join(EVID_DIR, 'run-log.txt'), log_lines.join('\n') + '\n'); } catch {}
  process.exit(2);
});
