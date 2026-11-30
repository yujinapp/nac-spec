#!/usr/bin/env node
/**
 * smoke.mjs -- the studio, driven the way a human drives it.
 *
 * WHY IT EXISTS. The studio is a thing to WATCH, and a thing to watch
 * is exactly the kind of artefact that rots without anybody noticing:
 * the receipt runner in scripts/ asserts the protocol, not the buttons.
 * This drives the buttons -- clicks "Run the autopilot" and waits for
 * the choreography to finish -- and then asks the protocol whether the
 * drawing on the board is the one the captions promised.
 *
 * It is NOT part of npm run check:release, and that is a deliberate
 * choice rather than an oversight: the chain must not depend on a
 * second node_modules tree being installed. Run it here:
 *
 *     npm install
 *     npm run build
 *     npm run smoke
 *
 * Exit codes:
 *   0  every assertion passed
 *   1  an assertion failed
 *   2  harness error (no build, no browser, no network for the fonts)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { chromium } from 'playwright';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const DIST = path.join(HERE, 'dist');
const RUN_DATE = new Date().toISOString().slice(0, 10);
const SHOTS = path.join(HERE, '..', '..', 'evidence', 'canvas-studio', RUN_DATE);
const PORT = Number(process.env.PORT || 5179);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.ico': 'image/x-icon'
};

let failures = 0;
let passes = 0;
const lines = [];
function log(...a) {
  const s = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ');
  console.log(s);
  lines.push(s);
}
function assert(name, ok, detail) {
  if (ok) { passes++; log('PASS', name); }
  else { failures++; log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('smoke: there is no build to drive. Run `npm run build` first.');
  process.exit(2);
}
fs.mkdirSync(SHOTS, { recursive: true });

function serve(dir, port) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    let file = path.resolve(dir, rel || 'index.html');
    if (!file.startsWith(dir)) { res.writeHead(403).end('no'); return; }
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

const server = await serve(DIST, PORT);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
page.on('pageerror', (e) => log('PAGE ERROR', e.message));

try {
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });

  /* ---- 1. it boots, and both plugins are registered --------------- */
  await page.waitForFunction(
    () => window.NAC && window.NAC.plugins && window.NAC.plugins().length >= 2,
    null, { timeout: 20000 }
  );
  const plugins = await page.evaluate(() => window.NAC.plugins().map((p) => ({
    slug: p.slug, verbs: Object.keys(p.verbs || {}).length, states: Object.keys(p.state || {}).length
  })));
  log('plugins', plugins);
  assert('both plugins are registered', plugins.length === 2, plugins);
  assert('the scene plugin routes the interior',
    plugins.some((p) => p.slug === 'excalidraw.scene' && p.verbs >= 11), plugins);
  assert('the workbench plugin routes the brush, the tools and the drawer',
    plugins.some((p) => p.slug === 'studio.workbench' && p.verbs === 7), plugins);

  const version = await page.evaluate(() => window.NAC.version);
  assert('the runtime is the published package', /^2\./.test(String(version)), version);

  /* ---- 2. the editor is really there ------------------------------ */
  const canvases = await page.locator('.board canvas').count();
  assert('the editor painted its canvases', canvases >= 1, canvases);
  await page.screenshot({ path: path.join(SHOTS, '01-empty-studio.png') });

  /* ---- 3. run the autopilot through the BUTTON -------------------- */
  await page.selectOption('[data-nac-id="auto.speed"] select', '4');
  await page.click('[data-nac-id="auto.run"]');
  await page.waitForFunction(() => {
    const el = document.querySelector('.caption-head .count');
    if (!el) return false;
    const m = /(\d+)\s*\/\s*(\d+)/.exec(el.textContent || '');
    return !!m && m[1] === m[2];
  }, null, { timeout: 120000 });
  /* The last step has its own hold; give the final reads a beat. */
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SHOTS, '02-after-autopilot.png') });

  /* ---- 4. what is on the board, asked through the protocol -------- */
  const index = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.index'));
  const names = index.map((o) => o.name).sort();
  log('index after the autopilot', names);
  ['approve', 'archive', 'intake', 'triage'].forEach((n) => {
    assert('the drawing still carries ' + n, names.indexOf(n) !== -1, names);
  });
  assert('the reject box was deleted by nobody', names.indexOf('reject') !== -1, names);
  assert('the arrows are in the index too', index.filter((o) => o['class'] === 'arrow').length >= 4,
    index.map((o) => o['class']));

  /* This comparison used to normalise whitespace, and the reason was a
     measurement rather than a convenience: Excalidraw re-lays out the
     text of a bound label to the width of its container and stored
     form was what the index published, so a label written as
     "Approved + notified" into a 200-unit-wide box read back with a
     newline where the second space had been. An agent comparing its
     own string byte for byte was surprised for a reason the contract
     never named. Owner decision D-40 (2026-11-30, PND-179): the index
     publishes BOTH forms, and `label` carries what was typed. So the
     comparison is EXACT now -- normalising it again would hide the
     defect coming back. */
  const approve = index.filter((o) => o.name === 'approve')[0];
  assert('the relabelled box kept its name and reads back the text exactly as typed',
    !!approve && approve.label === 'Approved + notified', approve);
  /* The editor ADDS a newline after the space it breaks on rather than
     replacing it, so the laid-out form carries both characters and the
     comparison collapses runs of whitespace. */
  assert('and when the editor re-laid the label out, label_wrapped carries that form',
    !!approve && (approve.label_wrapped === undefined ||
      approve.label_wrapped.split(String.fromCharCode(10)).join(' ')
        .replace(/ +/g, ' ').trim() === approve.label),
    approve && approve.label_wrapped);

  /* ---- 5. the claim of the whole studio: the index survives a save,
            a wipe and a reopen, addressed by the same names --------- */
  const before = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.index')
    .then((ix) => ix.map((o) => o.name).sort()));
  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.save', { slot: 'smoke-run' }));
  await page.evaluate(() => window.NAC.call('excalidraw.scene', 'scene.clear', {}));
  const wiped = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.count'));
  assert('the board really was wiped', Number(wiped) === 0, wiped);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, '03-wiped.png') });
  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.open', { slot: 'smoke-run' }));
  const after = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.index')
    .then((ix) => ix.map((o) => o.name).sort()));
  assert('every name survived the round trip',
    JSON.stringify(before) === JSON.stringify(after), { before, after });
  /* The chrome refreshes on a 120 ms debounce after the editor reports
     a change, and these dispatches go straight through NAC rather than
     through a button, so the panels are a beat behind. Waiting here is
     about the SCREENSHOT being an honest picture of the app -- the
     assertions above already read the protocol directly. */
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOTS, '04-reopened.png') });

  /* And the agent can keep editing what came back. */
  const restyled = await page.evaluate(async () => {
    await window.NAC.call('excalidraw.scene', 'object.style', { object: 'archive', colour: 'red' });
    const ix = await window.NAC.read('excalidraw.scene', 'objects.index');
    return ix.filter((o) => o.name === 'archive')[0];
  });
  assert('a reopened object answers to its name', !!restyled && /^#/.test(restyled.stroke), restyled);

  /* ---- 6. the interior is still not in the DOM ------------------- */
  const domNodes = await page.evaluate(() => {
    const board = document.querySelector('.board');
    const inside = board.querySelectorAll('[data-nac-id]').length;
    const tree = window.NAC.tree ? JSON.stringify(window.NAC.tree()) : '';
    const named = ['intake', 'triage', 'approve', 'archive']
      .filter((n) => tree.indexOf('"' + n + '"') !== -1);
    return { inside, named };
  });
  assert('the editor contributes no addressable node under the board',
    domNodes.inside === 0, domNodes);
  assert('NAC.tree() cannot see one object of the drawing',
    domNodes.named.length === 0, domNodes);

  /* ---- 7. the tool rack, and the editor's OWN toolbar ------------
     The studio tells a watcher to look at the real toolbar when the
     agent picks a tool, so that claim gets measured instead of
     asserted in prose. It is measured without naming an Excalidraw
     class: the toolbar markup is compared before and after, which
     cannot go quietly true if the library renames something. */
  await page.evaluate(() => window.NAC.call('studio.workbench', 'tool.select', { tool: 'selection' }));
  await page.waitForTimeout(250);
  const toolbarBefore = await page.evaluate(() => {
    const el = document.querySelector('.board .App-toolbar') || document.querySelector('.board .Island');
    return el ? el.innerHTML.length + ':' + el.innerHTML : '';
  });
  await page.click('[data-nac-id="tool.diamond"]');
  const tool = await page.evaluate(() => window.NAC.read('studio.workbench', 'tool.active'));
  assert('tool.select put the diamond in the editor hand', tool === 'diamond', tool);
  const toolbarAfter = await page.evaluate(() => {
    const el = document.querySelector('.board .App-toolbar') || document.querySelector('.board .Island');
    return el ? el.innerHTML.length + ':' + el.innerHTML : '';
  });
  assert('the editor own toolbar is where the change shows',
    toolbarBefore !== '' && toolbarBefore !== toolbarAfter,
    { had_toolbar: toolbarBefore !== '', changed: toolbarBefore !== toolbarAfter });
  await page.screenshot({ path: path.join(SHOTS, '06-tool-in-hand.png') });

  /* ---- 8. the two refusals ------------------------------------- */
  const missing = await page.evaluate(() => window.NAC
    .call('excalidraw.scene', 'object.select', { object: 'a_box_nobody_drew' })
    .then(() => 'accepted', (e) => e.code));
  assert('an object that is not there refuses by name',
    missing === 'plugin.object_not_found', missing);
  const offscreen = await page.evaluate(async () => {
    await window.NAC.call('excalidraw.scene', 'view.scroll_to', { x: 9000, y: 9000 });
    return window.NAC.call('excalidraw.scene', 'object.select', { object: 'intake' })
      .then(() => 'accepted', (e) => e.code);
  });
  assert('an object out of view refuses differently',
    offscreen === 'plugin.object_offscreen', offscreen);
  const slotMissing = await page.evaluate(() => window.NAC
    .call('studio.workbench', 'scene.open', { slot: 'no-such-slot' })
    .then(() => 'accepted', (e) => e.code));
  assert('an empty slot refuses by name', slotMissing === 'plugin.slot_not_found', slotMissing);

  /* ---- 8b. the button this studio is really for -----------------
            A sentence becomes geometry OUTSIDE the protocol and the
            protocol traces it. Driven through the button, like a
            person would, and then asked of the protocol: is there a
            mouse on that board, and is every part of it addressable?
            This is also the only assertion in the file that proves a
            drawing can be made by somebody who cannot hold a mouse. */
  await page.selectOption('[data-nac-id="say.figure"] select', 'mouse');
  await page.click('[data-nac-id="say.draw"]');
  await page.waitForFunction(async () => {
    const ix = await window.NAC.read('excalidraw.scene', 'objects.index');
    return ix.length >= 14;
  }, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOTS, '07-said-a-mouse.png') });

  const mouse = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.index'));
  const mouseNames = mouse.map((o) => o.name).sort();
  log('the mouse, as the index sees it', mouseNames);
  assert('the figure arrived as its parts and nothing else',
    mouse.length === 14, mouse.length);
  ['body', 'head', 'ear_left', 'ear_right', 'nose', 'tail', 'whisker_1']
    .forEach((n) => assert('the drawing carries ' + n, mouseNames.indexOf(n) !== -1, mouseNames));
  assert('every part is a traced stroke and not a shape dropped on the board',
    mouse.every((o) => o['class'] === 'freedraw'), mouse.map((o) => o['class']));
  assert('the parts have real boxes in scene units',
    mouse.every((o) => o.box && o.box.width > 0 && o.box.height > 0),
    mouse.map((o) => o.box));

  /* And the thing a generated picture cannot do: keep being a drawing. */
  const tailMoved = await page.evaluate(async () => {
    const before = (await window.NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'tail')[0];
    await window.NAC.call('excalidraw.scene', 'object.style', { object: 'tail', colour: 'violet' });
    await window.NAC.call('excalidraw.scene', 'object.move', { object: 'tail', dx: 40, dy: -20 });
    const after = (await window.NAC.read('excalidraw.scene', 'objects.index'))
      .filter((o) => o.name === 'tail')[0];
    return { before: before, after: after };
  });
  assert('a traced part answers to its name afterwards',
    !!tailMoved.after && tailMoved.after.box.x === tailMoved.before.box.x + 40
      && tailMoved.after.stroke !== tailMoved.before.stroke, tailMoved);

  /* The names travel in the drawing, so they survive the round trip
     here too -- measured on the traced figure and not only on the
     boxes the autopilot drew. */
  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.save', { slot: 'smoke-mouse' }));
  await page.evaluate(() => window.NAC.call('excalidraw.scene', 'scene.clear', {}));
  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.open', { slot: 'smoke-mouse' }));
  await page.waitForTimeout(400);
  const reopened = await page.evaluate(async () => {
    const ix = await window.NAC.read('excalidraw.scene', 'objects.index');
    const ok = await window.NAC
      .call('excalidraw.scene', 'object.style', { object: 'ear_left', colour: 'red' })
      .then(() => true, () => false);
    return { names: ix.map((o) => o.name).sort(), ok: ok };
  });
  assert('the traced figure came back with every name',
    JSON.stringify(reopened.names) === JSON.stringify(mouseNames), reopened.names);
  assert('and a part of it is still editable by name', reopened.ok === true, reopened);
  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.forget', { slot: 'smoke-mouse' }));

  /* ---- 8c. what the path grammar REFUSES ------------------------
            A path arrives from outside this application, so the
            interesting half of the verb is the half that says no.
            Each of these would be a drawing half done if it went
            through. */
  const refusals = await page.evaluate(async () => {
    const call = (args) => window.NAC.call('studio.workbench', 'object.stroke', args)
      .then(() => 'accepted', (e) => e.code);
    return {
      unknown_op: await call({ name: 'nope', path: [{ op: 'spiral', center: [0, 0] }] }),
      expression: await call({ name: 'nope', path: [{ op: 'eval', code: 'alert(1)' }] }),
      not_a_point: await call({ name: 'nope', path: [{ op: 'line', from: [0, 0], to: 'over there' }] }),
      not_finite: await call({ name: 'nope', path: [{ op: 'ellipse', center: [0, 0], radii: [Infinity, 2] }] }),
      still: await call({ name: 'nope', path: [{ op: 'line', from: [10, 10], to: [10, 10] }] }),
      bad_name: await call({ name: 'Left Ear', path: [{ op: 'line', from: [0, 0], to: [9, 9] }] }),
      taken: await call({ name: 'body', path: [{ op: 'line', from: [0, 0], to: [9, 9] }] }),
      too_many: await call({
        name: 'huge',
        path: Array.from({ length: 60 }, () => ({ op: 'line', from: [0, 0], to: [9, 9] }))
      }),
      bad_ink: await call({ name: 'nope', path: [{ op: 'line', from: [0, 0], to: [9, 9] }], colour: 'chartreuse' })
    };
  });
  log('refusals', refusals);
  ['unknown_op', 'expression', 'not_a_point', 'not_finite', 'still', 'bad_name', 'bad_ink']
    .forEach((k) => assert('the grammar refuses ' + k, refusals[k] === 'invalid', refusals));
  assert('a name already on the board refuses by name',
    refusals.taken === 'plugin.name_taken', refusals);
  assert('a path over the ceiling refuses by name',
    refusals.too_many === 'plugin.path_too_long', refusals);
  const leftover = await page.evaluate(() => window.NAC.read('excalidraw.scene', 'objects.count'));
  assert('and nothing half drawn was left behind', Number(leftover) === 14, leftover);

  /* ---- 9. nobody touched a brush ------------------------------- */
  const hand = await page.evaluate(() => window.NAC.read('studio.workbench', 'hand.pointer_downs'));
  assert('no human pointer went down on the drawing surface', Number(hand) === 0, hand);

  /* ---- 10. and the chrome around the board is itself NAC3 ------- */
  const chrome = await page.evaluate(() => {
    const r = window.NAC.validate_global ? window.NAC.validate_global({ probe: true }) : null;
    const problems = (r && (r.problems || r.issues)) || [];
    return { problems: problems.length, sample: problems.slice(0, 4) };
  });
  assert('the studio chrome validates against its own protocol',
    chrome.problems === 0, chrome);

  await page.evaluate(() => window.NAC.call('studio.workbench', 'scene.forget', { slot: 'smoke-run' }));
  await page.screenshot({ path: path.join(SHOTS, '05-final.png') });
} catch (e) {
  log('HARNESS ERROR', (e && e.stack) || String(e));
  failures = failures || 1;
  try { await page.screenshot({ path: path.join(SHOTS, '99-harness-error.png') }); } catch (_) { /* no page */ }
} finally {
  await browser.close();
  server.close();
  fs.writeFileSync(path.join(SHOTS, 'smoke-log.txt'), lines.join('\n') + '\n');
}

log(failures === 0
  ? passes + ' of ' + passes + ' -- ALL GREEN'
  : failures + ' FAILED of ' + (passes + failures));
process.exit(failures === 0 ? 0 : 1);
