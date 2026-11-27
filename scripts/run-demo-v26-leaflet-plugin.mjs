#!/usr/bin/env node
/**
 * Layer 2 demo runner: V26-01 plugin extension hooks against a REAL
 * third-party library.
 *
 * WHY THIS ONE IS DIFFERENT from run-demo-v25-canvas-api.mjs. That
 * runner drives a target WE wrote: an iframe mock that answers the way
 * our manifest says it should. This one drives Leaflet 1.9.4, which we
 * do not control, did not write, and cannot adjust if the contract
 * does not fit. Everything asserted below is checked TWICE where it
 * can be: once through the protocol (NAC.read / NAC.subscribe) and
 * once against the library's own API (map.getCenter / map.getZoom), so
 * a pass means the effect happened in the APP and not merely in our
 * own bookkeeping.
 *
 * It serves the repository itself over a local HTTP server, so there
 * is no step for a human to run first. Leaflet comes from unpkg with a
 * pinned SRI hash: no network, no run -- and the runner says so
 * instead of reporting a green it did not measure.
 *
 * Evidence: evidence/v26-leaflet-plugin/<YYYY-MM-DD>/*.png + run-log.{json,txt}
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
const EVID_DIR  = path.join(REPO_ROOT, 'evidence', 'v26-leaflet-plugin', RUN_DATE);
const PORT      = Number(process.env.PORT || 8866);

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
  log('V26-01 Layer 2 demo runner -- NAC3 v2.6 hooks against real Leaflet 1.9.4');
  log('  repo root  ', REPO_ROOT);
  log('  evidence   ', EVID_DIR);

  /* The runtime bundle the page loads is a build artefact. A stale one
     is the classic way a demo reports green over code that is not the
     code under test, so the runner refuses rather than guesses. */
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
    if (/tile\.openstreetmap\.org|unpkg\.com|ERR_/.test(text)) externalFailures.push(text);
    else consoleErrors.push(text);
  });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (/^https?:\/\/(?!127\.0\.0\.1)/.test(u)) externalFailures.push('requestfailed ' + u);
  });

  /* THE TILES, SERVED BY THIS RUNNER (PND-130).

     Measured 2026-11-25: 8 runs, 2 green. Re-measured 2026-11-27: 8
     runs, 5 green, and every red run was the same three E-5
     assertions. The tiles were one of the two candidate causes, and
     the measurement corrected the diagnosis the item carried: this
     machine DOES have a network -- unpkg answers, the library under
     test really loads -- and it is tile.openstreetmap.org that fails,
     16 requests a run. Nothing here asserts a tile, so they were
     noise in the evidence and a difference between one run and the
     next.

     Answered the way the item's third acceptance allows -- "either
     the tree serves them, or the demo declares it needs a network":
     the runner fulfils every tile request with a 1x1 PNG it carries
     in these bytes. The PUBLISHED page keeps the real tile layer,
     because that page is what an adopter copies and a real map is
     the point. What the runner stops doing is depending on a public
     tile service to produce a receipt.

     Leaflet itself is still fetched from unpkg with a pinned SRI
     hash, and THAT is declared rather than stubbed: the whole claim
     of this demo is that the contract works against a library this
     project does not control, and a local copy of it would be a
     different claim. So this demo needs a network for the library and
     not for the map, and docs/STATUS.md says so. */
  const TILE_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
    'base64');
  let tilesServed = 0;
  await page.route(/tile\.openstreetmap\.org/, async (route) => {
    tilesServed++;
    await route.fulfill({ status: 200, contentType: 'image/png', body: TILE_PNG });
  });

  const DEMO_URL = BASE + '/demos/v26-leaflet-plugin/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 30000 });

  try {
    await page.waitForFunction(() => window.__demo_ready === true, { timeout: 15000 });
  } catch {
    log('CRITICAL: the demo never booted. Leaflet is loaded from unpkg with a pinned');
    log('  SRI hash -- with no network, or with a hash the CDN no longer matches, the');
    log('  page cannot come up and this run measures nothing.');
    log('  external resource failures seen: ' + JSON.stringify(externalFailures.slice(0, 5)));
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  /* THE RUNNER'S OWN QUIESCENCE WAIT (PND-130, 2026-11-27).

     Installed here and not in the demo page on purpose: the page is
     what an adopter copies, and this is a property of DRIVING a
     library that animates, not of the contract being demonstrated.

     WHAT IT IS FOR, measured rather than reasoned. Leaflet drops a
     setView issued while it is animating a zoom -- and it drops it
     SILENTLY, reporting success: _tryAnimatedZoom() opens with
     `if (this._animatingZoom) { return true; }`, and setView treats
     that true as "moved" and returns. Instrumented on this tree on
     2026-11-27: at the start of E-5 the map had _animatingZoom true,
     left by the zoom_in of the previous step -- which NAC.expect
     confirms as soon as the zoom VALUE matches, because the library
     sets the value early and keeps animating -- the setView did
     nothing, no exception was raised, and the three E-5 assertions
     read the viewport the previous step had left. That is the whole
     of PND-130: 2 green runs of 8 on 2026-11-25, 5 of 8 on
     2026-11-27, and the split moved with how fast the tiles failed.

     It waits for the library to go QUIET -- no move or zoom event for
     `quietMs` -- rather than reading _animatingZoom, because a test
     that reads a private field of its subject breaks on the
     subject's next patch release and tells nobody why. Public events
     only, with a ceiling, so a library that never settles fails the
     step instead of hanging it. */
  await page.evaluate(() => {
    window.__settle = function (quietMs, ceilingMs) {
      const map = window.__demo.map;
      const quiet = quietMs || 150;
      const ceiling = ceilingMs || 3000;
      const names = ['movestart', 'move', 'moveend', 'zoomstart', 'zoom', 'zoomend'];
      return new Promise((resolve) => {
        let settled = false;
        let timer = null;
        const bump = () => { clearTimeout(timer); timer = setTimeout(() => done('quiet'), quiet); };
        const done = (how) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          clearTimeout(hard);
          names.forEach((n) => map.off(n, bump));
          resolve(how);
        };
        const hard = setTimeout(() => done('ceiling'), ceiling);
        names.forEach((n) => map.on(n, bump));
        timer = setTimeout(() => done('quiet'), quiet);
      });
    };
  });

  /* Leaflet itself answered -- the library under test is really here. */
  const leafletVersion = await page.evaluate(() => (window.L && window.L.version) || null);
  assert('the real Leaflet loaded (version from the library itself)',
    leafletVersion === '1.9.4', leafletVersion);
  const rt = await page.evaluate(() => ({ v: window.NAC.version, s: window.NAC.spec_version }));
  /* The contract this demo exercises arrived in 2.6, and the assertion
     pinned the literal '2.6.0' -- so it went red on 2026-11-25 against
     a 2.7.0 tree for no reason except the number. What matters is that
     the page is running a runtime that HAS the v2.6 extension contract,
     which is anything from 2.6 up; a runtime older than that is the
     real failure and is still caught. */
  const [maj, min] = String(rt.v || '').split('.').map(Number);
  assert('the page is running a runtime with the v2.6 plugin contract (>= 2.6)',
    maj === 2 && min >= 6 && Number(String(rt.s || '').split('.')[1]) >= 6, rt);

  await page.waitForTimeout(1200);   /* let the tiles paint for the screenshot */
  await page.screenshot({ path: path.join(EVID_DIR, '01-initial.png'), fullPage: false });

  /* ============ E-1 -- an agent discovers a plugin it never saw ============ */

  const discovered = await page.evaluate(() => {
    /* This is all an agent has: the runtime. It did not read the
       plugin file and nobody handed it the manifest. */
    const found = window.NAC.plugins();
    return {
      slugs: found.map((p) => p.slug),
      entry: found.filter((p) => p.slug === 'leaflet.map')[0] || null,
    };
  });
  assert('plugins() finds the plugin without the agent registering anything',
    discovered.slugs.indexOf('leaflet.map') >= 0, discovered.slugs);
  const entry = discovered.entry || { verbs: [], state: [], events: [] };
  assert('the descriptor carries the surface label',
    entry.label === 'Leaflet map', entry.label);
  assert('every verb the plugin declares is listed, sorted',
    entry.verbs.map((v) => v.verb_path).join(',') ===
      'overlay.require,view.fit_all,view.set,view.zoom_in,view.zoom_out',
    entry.verbs.map((v) => v.verb_path));
  assert('the state paths are listed with their fallback chains',
    entry.state.filter((s) => s.state_path === 'view.zoom')[0].backends.join(',') === 'sdk-call,dom-mirror',
    entry.state.filter((s) => s.state_path === 'view.zoom')[0]);
  assert('the events are listed with the LIBRARY event name they listen to',
    entry.events.filter((e) => e.event_path === 'view.moved')[0].event === 'moveend',
    entry.events.filter((e) => e.event_path === 'view.moved')[0]);

  const copyProof = await page.evaluate(() => {
    const d = window.NAC.describePlugin('leaflet.map');
    d.verbs[0].backend = 'postmessage';
    d.slug = 'hijacked';
    const again = window.NAC.describePlugin('leaflet.map');
    return { slug: again.slug, backend: again.verbs[0].backend };
  });
  assert('the descriptor is a copy: a reader cannot rewrite the live registry',
    copyProof.slug === 'leaflet.map' && copyProof.backend === 'sdk-call', copyProof);

  /* ============ E-2 -- and UNDERSTANDS what the verbs take ============ */

  const setViewDesc = entry.verbs.filter((v) => v.verb_path === 'view.set')[0];
  assert('the verb has a human label an agent can say out loud',
    setViewDesc && setViewDesc.label === 'Move the view', setViewDesc && setViewDesc.label);
  assert('the verb declares its arguments: a coordinate and a zoom',
    setViewDesc && setViewDesc.params && setViewDesc.params.length === 2 &&
    setViewDesc.params[0].name === 'center' && setViewDesc.params[0].type === 'array' &&
    setViewDesc.params[0].required === true,
    setViewDesc && setViewDesc.params);
  assert('the argument declares its UNIT and its range -- the thing a map needs',
    setViewDesc.params[0].unit === 'degrees' &&
    setViewDesc.params[1].unit === 'zoom level' &&
    setViewDesc.params[1].min === 0 && setViewDesc.params[1].max === 19,
    setViewDesc.params);
  const cityDesc = entry.verbs.filter((v) => v.verb_path === 'view.fit_all')[0];
  assert('a closed set of values travels as an enum',
    cityDesc && cityDesc.params[0].enum && cityDesc.params[0].enum.join(',') === 'bue,mvd,scl',
    cityDesc && cityDesc.params[0]);
  const zoomState = entry.state.filter((s) => s.state_path === 'view.zoom')[0];
  assert('a state path is named and carries its unit',
    zoomState.label === 'Zoom level' && zoomState.unit === 'zoom level', zoomState);
  await page.screenshot({ path: path.join(EVID_DIR, '02-discovered.png') });

  /* ============ E-4 -- positional call on an off-window object ============ */

  const moved = await page.evaluate(async () => {
    await window.NAC.call('leaflet.map', 'view.set', { center: [-34.6037, -58.3816], zoom: 12 });
    /* Read the LIBRARY, not the protocol: did the app actually move? */
    const c = window.__demo.map.getCenter();
    return {
      lib: { lat: Number(c.lat.toFixed(4)), lng: Number(c.lng.toFixed(4)), zoom: window.__demo.map.getZoom() },
      viaProtocol: {
        lat: await window.NAC.read('leaflet.map', 'view.center.lat'),
        zoom: await window.NAC.read('leaflet.map', 'view.zoom'),
      },
    };
  });
  assert('map.setView(center, zoom) really moved the real map (library API says so)',
    moved.lib.lat === -34.6037 && moved.lib.lng === -58.3816 && moved.lib.zoom === 12,
    moved.lib);
  assert('and the protocol reads the same values back',
    Math.abs(moved.viaProtocol.lat - (-34.6037)) < 0.001 && moved.viaProtocol.zoom === 12,
    moved.viaProtocol);

  /* The positional half, proved by its absence: with only `center` in
     the args, the second slot is undefined, and Leaflet's documented
     behaviour for setView(center, undefined) is to keep the zoom. If
     the runtime were still passing ONE object argument, Leaflet would
     have read no centre at all. */
  const positional = await page.evaluate(async () => {
    await window.NAC.call('leaflet.map', 'view.set', { center: [-34.9011, -56.1645] });
    const c = window.__demo.map.getCenter();
    return { lat: Number(c.lat.toFixed(4)), zoom: window.__demo.map.getZoom() };
  });
  assert('one positional argument given, the other left out: centre moved, zoom kept',
    positional.lat === -34.9011 && positional.zoom === 12, positional);

  const glueCall = await page.evaluate(async () => {
    const r = await window.NAC.call('leaflet.map', 'view.fit_all', { city: 'scl', zoom: 9 });
    return { r, zoom: window.__demo.map.getZoom(), lat: Number(window.__demo.map.getCenter().lat.toFixed(2)) };
  });
  assert('a verb routed to the plugin own facade (a second handle) also lands',
    glueCall.r && glueCall.r.ok === true && glueCall.zoom === 9 && glueCall.lat === -33.45,
    glueCall);
  await page.screenshot({ path: path.join(EVID_DIR, '03-after-calls.png') });

  /* ============ E-3 -- Leaflet's own event, declared ============ */

  const eventProof = await page.evaluate(async () => {
    const seen = [];
    const h = window.NAC.subscribe('leaflet.map', 'view.moved', (snap) => seen.push(snap));
    /* Move the map through the LIBRARY, the way a user would -- no
       NAC call involved, so only a real moveend can deliver this. */
    window.__demo.map.panBy([160, 90], { animate: false });
    await new Promise((r) => setTimeout(r, 900));
    const afterSub = seen.length;
    window.NAC.unsubscribe(h);
    window.__demo.map.panBy([-160, -90], { animate: false });
    await new Promise((r) => setTimeout(r, 900));
    return { afterSub, afterUnsub: seen.length, first: seen[0] || null, handleBackend: h.backend };
  });
  assert('a real Leaflet moveend reaches the protocol through emitter-listen',
    eventProof.afterSub >= 1, eventProof);
  assert('the subscription handle names the backend that served it',
    eventProof.handleBackend === 'emitter-listen', eventProof.handleBackend);
  assert('the callback receives the observed state, re-read at event time',
    eventProof.first && typeof eventProof.first['view.zoom'] === 'number' &&
    typeof eventProof.first['view.center.lat'] === 'number',
    eventProof.first);
  assert('after unsubscribe the library stops delivering to us',
    eventProof.afterUnsub === eventProof.afterSub, eventProof);

  /* The 2.5 effect-confirmation surface, over plugin state, on a real
     library: this is what makes a continuous value confirmable. */
  const expectProof = await page.evaluate(async () => {
    const before = window.__demo.map.getZoom();
    await window.NAC.call('leaflet.map', 'view.zoom_in');
    const got = await window.NAC.expect('leaflet.map', 'view.zoom', before + 1,
      { timeout_ms: 4000, comparator: (cur, want) => Math.abs(cur - want) < 0.01 });
    /* And then let the library finish. NAC.expect answered as soon as
       the zoom VALUE matched, which is correct -- that IS the effect
       it was asked to confirm -- and Leaflet sets the value early and
       keeps animating. Leaving the animation in flight is what made
       the next step unreliable (PND-130). */
    const settled = await window.__settle();
    return { before, got, settled };
  });
  assert('NAC.expect confirms the EFFECT on the real map, by tolerance',
    expectProof.got === expectProof.before + 1, expectProof);
  await page.screenshot({ path: path.join(EVID_DIR, '04-events-and-expect.png') });

  /* ============ E-5 -- the observer that used to observe nothing ============ */

  /* Put Santiago out of the viewport so its row unmounts: the exact
     lifecycle of a virtualised grid row, produced by the real map. */
  const rowGone = await page.evaluate(async () => {
    /* WAIT FOR THIS MOVE'S EVENT, not for the next one that happens
       to arrive (PND-130).

       The history of this step is worth keeping, because the first
       correction was right and insufficient. Originally it setView'd
       and slept 600 ms: Leaflet fires 'moveend' from inside a
       requestAnimationFrame callback, a headless browser throttles
       rAF, renderRows -- wired to 'moveend' -- had not run yet, and
       the assertion read a stale DOM. That was replaced on 2026-11-25
       by map.once('moveend'), which fixed the sleep and left a race:
       `once` takes the FIRST moveend to arrive, and the previous step
       of this demo zooms the map. A zoom that is still animating ends
       with its own moveend, `once` consumed THAT one, and the step
       resolved before this setView had moved anything -- so the row
       for Santiago was still painted and the same three assertions
       went red. Measured 2026-11-27 over 8 runs: 5 green, 3 red, and
       in every red run `rows` was 1 and the one row was `scl`, which
       is the viewport the step was supposed to have left.

       So the wait is for the event WHOSE CENTRE IS THE TARGET.
       renderRows is registered on 'moveend' before this listener, so
       by the time this one runs the rows have been re-rendered for
       the same bounds. The 4 s ceiling stays: a real failure has to
       still fail, and it does -- the assertion below reads the DOM
       either way. */
    const map = window.__demo.map;
    const TARGET = { lat: -34.6037, lng: -58.3816 };
    /* Wait for the library to be quiet BEFORE touching it: an
       animation in flight swallows the move below without saying so. */
    const quiet = await window.__settle();
    const arrived = await new Promise((resolve) => {
      let done = false;
      const finish = (how) => {
        if (done) return;
        done = true;
        map.off('moveend', onMove);
        resolve(how);
      };
      const onMove = () => {
        const c = map.getCenter();
        if (Math.abs(c.lat - TARGET.lat) < 0.01 && Math.abs(c.lng - TARGET.lng) < 0.01) {
          /* One turn of the event loop, so any other 'moveend'
             listener registered after this one has also run. */
          setTimeout(() => finish('moveend'), 0);
        }
      };
      map.on('moveend', onMove);
      setTimeout(() => finish('ceiling'), 4000);
      /* animate:false, so the move is THIS step's and not an
         animation's: with animation on, 'moveend' arrives at the end
         of a transition that renderRows and the assertions then have
         to race. map.stop() was tried here first and is NOT the
         answer -- it cancels a pan but leaves _animatingZoom set, so
         the move was still dropped, ten runs out of ten. What fixes
         it is the __settle() above, which waits for the animation to
         END instead of trying to cancel it. */
      map.setView([TARGET.lat, TARGET.lng], 12, { animate: false });
    });
    const c = map.getCenter();
    return {
      painted: !!document.querySelector('[data-marker-row="scl"]'),
      rows: document.querySelectorAll('[data-marker-row]').length,
      /* Reported so a red run says WHICH of the two things failed: the
         protocol claim, or the move that was supposed to set it up.
         Until today every red run blamed the protocol. */
      quiet,
      arrived,
      centre: { lat: Math.round(c.lat * 1000) / 1000, lng: Math.round(c.lng * 1000) / 1000 },
    };
  });

  /* The precondition of the three assertions below, asserted instead
     of assumed. Until 2026-11-27 a failed wait was reported as a
     failure of the protocol: the three E-5 lines went red and said
     nothing about the map never having moved. */
  assert('the map really moved: this step own move, not an animation left running',
    rowGone.arrived === 'moveend'
      && Math.abs(rowGone.centre.lat - (-34.604)) < 0.01
      && Math.abs(rowGone.centre.lng - (-58.382)) < 0.01, rowGone);
  assert('the row for a city outside the viewport is not painted',
    rowGone.painted === false, rowGone);

  const unrooted = await page.evaluate(() => {
    try {
      const h = window.NAC.subscribe('leaflet.map', 'markers.row.scl.changed_unrooted', () => {});
      return { threw: false, handle: !!h };
    } catch (e) { return { threw: true, code: e.code, message: e.message }; }
  });
  assert('subscribing to the unpainted row is REFUSED, not answered with a dead handle',
    unrooted.threw === true && unrooted.code === 'backend_target_missing', unrooted);
  assert('and the refusal names what did not resolve',
    unrooted.threw && /data-marker-row="scl"/.test(unrooted.message || ''), unrooted.message);

  const rooted = await page.evaluate(async () => {
    const seen = [];
    const h = window.NAC.subscribe('leaflet.map', 'markers.row.scl.changed', (s) => seen.push(s));
    /* Now bring Santiago back into view: the row MOUNTS, inside the
       container the subscription is observing. */
    window.__demo.map.setView([-34.2, -64.0], 5, { animate: false });
    await new Promise((r) => setTimeout(r, 1200));
    const afterMount = seen.slice();
    /* And move again, so the mounted row's value changes. */
    window.__demo.map.setView([-33.9, -67.0], 5, { animate: false });
    await new Promise((r) => setTimeout(r, 1200));
    window.NAC.unsubscribe(h);
    return {
      subscribed: !!h,
      afterMount: afterMount.length,
      total: seen.length,
      last: seen[seen.length - 1] || null,
      painted: !!document.querySelector('[data-marker-row="scl"]'),
    };
  });
  assert('with a root declared, the subscription on an unpainted row is accepted',
    rooted.subscribed === true, rooted);
  assert('the row remounts and the subscription taken BEFORE it existed fires',
    rooted.afterMount >= 1, rooted);
  assert('and keeps firing as the mounted row changes value',
    rooted.total > rooted.afterMount, rooted);
  assert('the value delivered is the row state, read through the chain',
    rooted.last && typeof rooted.last['markers.row.scl'] === 'string', rooted.last);
  await page.screenshot({ path: path.join(EVID_DIR, '05-rooted-row.png') });

  /* ============ E-6 -- the plugin's own error code ============ */

  const errs = await page.evaluate(async () => {
    const out = {};
    try { await window.NAC.call('leaflet.map', 'overlay.require', { overlay: 'heatmap' }); }
    catch (e) { out.plugin = { code: e.code, message: e.message }; }
    try { await window.NAC.call('leaflet.map', 'view.fit_all', { city: 'atlantis' }); }
    catch (e) { out.contract = { code: e.code }; }
    try { await window.NAC.call('leaflet.map', 'view.nonexistent', {}); }
    catch (e) { out.undeclared = { code: e.code }; }
    return out;
  });
  assert('an application failure comes back in the plugin code space',
    errs.plugin && errs.plugin.code === 'plugin.overlay_not_attached', errs.plugin);
  assert('and it is distinguishable from a routing failure of the protocol',
    errs.plugin.code !== 'backend_target_missing' && errs.plugin.code !== 'invalid', errs.plugin);
  assert('a wrong ARGUMENT still comes back as the contract code `invalid`',
    errs.contract && errs.contract.code === 'invalid', errs.contract);
  assert('an undeclared verb is still verb_not_declared',
    errs.undeclared && errs.undeclared.code === 'verb_not_declared', errs.undeclared);

  /* ============ provenance + console hygiene ============ */

  const prov = await page.evaluate(() => {
    const rows = [];
    /* The page logged every nac:plugin:* event into the panel; read
       the backends it recorded straight off the DOM. */
    document.querySelectorAll('#log .entry .backend').forEach((el) => rows.push(el.textContent));
    return rows;
  });
  assert('provenance recorded the sdk-call dispatches',
    prov.filter((b) => b === 'sdk-call').length >= 3, prov.length);
  assert('provenance recorded the emitter-listen events',
    prov.filter((b) => b === 'emitter-listen').length >= 1, prov.filter((b) => b === 'emitter-listen').length);
  assert('provenance recorded the synthetic-mutation events',
    prov.filter((b) => b === 'synthetic-mutation').length >= 1,
    prov.filter((b) => b === 'synthetic-mutation').length);

  assert('zero console errors from the page or the contract',
    consoleErrors.length === 0, consoleErrors.slice(0, 5));
  /* Printed on EVERY run, not only when something failed: the number
     of tiles this runner served is what makes "the tiles are not a
     variable of this receipt" a measurement instead of a claim. */
  log('NOTE  ' + tilesServed + ' tile request(s) served by this runner from its own 1x1 PNG');
  if (externalFailures.length) {
    log('NOTE  ' + externalFailures.length + ' external resource failure(s) (tiles / CDN), not asserted: ' +
      JSON.stringify(externalFailures.slice(0, 3)));
  }

  await page.screenshot({ path: path.join(EVID_DIR, '06-final.png'), fullPage: true });

  /* ---------- receipts ---------- */
  const summary = {
    runner: 'run-demo-v26-leaflet-plugin.mjs',
    rfc: 'V26-01',
    run_at: new Date().toISOString(),
    runtime_version: rt.v,
    spec_version: rt.s,
    third_party: { library: 'leaflet', version: leafletVersion, source: 'unpkg (pinned SRI)' },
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
    ? 'V26-01 DEMO PASS (' + summary.passed + '/' + results.length + ' assertions)'
    : 'V26-01 DEMO FAIL (' + failures + ' of ' + results.length + ' assertions)');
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
