#!/usr/bin/env node
/**
 * Layer 2 demo runner: V27-01 -- the surface SPEC 15.12.1 assigns to
 * the extension contract. A VIRTUALISED collection of 10,000 rows,
 * where about twenty nodes exist at a time and the row's identity has
 * to outlive its node.
 *
 * WHY IT EXISTS. 15.12.1 is published text now, so it needs a receipt
 * that is not a paragraph. Everything below is asserted against the
 * APPLICATION's own state -- the grid's selected row, the real
 * scrollTop, the real DOM -- and not only against the protocol's
 * bookkeeping, so a pass means the effect happened in the app.
 *
 * It needs NO network: the virtualiser is written by hand in
 * demos/v27-virtual-grid/virtual-grid-nac-plugin.js. The only external
 * dependency is Chromium through Playwright.
 *
 * Evidence: evidence/v27-virtual-grid/<YYYY-MM-DD>/*.png + run-log.{json,txt}
 *
 * Exit codes:
 *   0 -- every assertion passed
 *   1 -- one or more assertions failed
 *   2 -- harness error (no browser, page never booted, stale bundle)
 */

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const RUN_DATE = new Date().toISOString().slice(0, 10);
const EVID_DIR = path.join(REPO_ROOT, 'evidence', 'v27-virtual-grid', RUN_DATE);
const PORT = Number(process.env.PORT || 8871);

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

async function main() {
  log('V27-01 Layer 2 demo runner -- SPEC 15.12.1, a virtualised collection');
  log('  repo root  ', REPO_ROOT);
  log('  evidence   ', EVID_DIR);

  const bundle = path.join(REPO_ROOT, 'runtime', 'dist', 'nac.browser.js');
  if (!fs.existsSync(bundle)) {
    log('CRITICAL: runtime/dist/nac.browser.js is missing. Run: npm --prefix runtime run build');
    process.exit(2);
  }
  const bundleSrc = fs.readFileSync(bundle, 'utf8');
  if (!/registerApiHandle/.test(bundleSrc) || !/emitter-listen/.test(bundleSrc)) {
    log('CRITICAL: the bundle predates the v2.6 hooks. Run: npm --prefix runtime run build');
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
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

  const DEMO_URL = BASE + '/demos/v27-virtual-grid/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction(() => window.__demo_ready === true, { timeout: 15000 });
  } catch {
    log('CRITICAL: the demo never booted.');
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  const rt = await page.evaluate(() => ({ v: window.NAC.version, s: window.NAC.spec_version }));
  const [maj, min] = String(rt.v || '').split('.').map(Number);
  assert('the page runs a runtime with the plugin contract (>= 2.6)',
    maj === 2 && min >= 6, rt);

  await page.screenshot({ path: path.join(EVID_DIR, '01-initial.png') });

  /* ============ discovery: an agent that never saw the plugin file ============ */

  const disc = await page.evaluate(() => {
    const found = window.NAC.plugins();
    const entry = found.filter((p) => p.slug === 'grid.invoices')[0] || null;
    return { slugs: found.map((p) => p.slug), entry };
  });
  assert('plugins() finds grid.invoices without the agent registering anything',
    disc.slugs.indexOf('grid.invoices') >= 0, disc.slugs);
  assert('the descriptor carries the surface label',
    disc.entry && disc.entry.label === 'Virtualised invoice grid',
    disc.entry && disc.entry.label);
  assert('every verb is listed, sorted',
    disc.entry && disc.entry.verbs.map((v) => v.verb_path).join(',') ===
      'rows.clear_selection,rows.materialize,rows.open,rows.scroll_top',
    disc.entry && disc.entry.verbs.map((v) => v.verb_path));
  const matParams = disc.entry &&
    (disc.entry.verbs.filter((v) => v.verb_path === 'rows.materialize')[0] || {}).params;
  assert('materialisation declares its argument, so an agent can compose the call',
    !!matParams && matParams.length === 1 && matParams[0].name === 'row_id' &&
    matParams[0].type === 'string' && matParams[0].required === true, matParams);

  /* ============ G-1 -- identity comes from the data, not the screen ============ */

  const shape = await page.evaluate(async () => {
    const total = await window.NAC.read('grid.invoices', 'rows.total');
    const mounted = await window.NAC.read('grid.invoices', 'rows.mounted');
    const painted = [...document.querySelectorAll('[data-nac-id^="grid.row."]')]
      .map((e) => e.getAttribute('data-nac-id'));
    return { total, mounted, painted };
  });
  assert('the collection has 10,000 rows, read through the protocol',
    shape.total === 10000, shape.total);
  assert('only a handful of them exist as nodes',
    shape.mounted > 0 && shape.mounted < 40 && shape.painted.length === shape.mounted,
    { mounted: shape.mounted, painted: shape.painted.length });
  assert('no painted id names two rows',
    new Set(shape.painted).size === shape.painted.length, shape.painted.length);
  assert('the first row is named after the invoice, not after the position',
    shape.painted.indexOf('grid.row.INV-00001') >= 0, shape.painted.slice(0, 3));

  /* ============ G-2 -- the DOM door keeps its meaning ============ */

  const domHit = await page.evaluate(async () => {
    const before = document.getElementById('scroller').scrollTop;
    /* The OCC gate is on by default in this runtime (RFC V24-04): a
       caller states the plugin version it saw. That is the agent flow,
       so the demo uses it rather than switching the gate off. */
    const pv = window.__pluginVersion();
    let ok = null, err = null;
    try { ok = await window.NAC.click('grid.row.INV-00001', { expected_plugin_version: pv }); }
    catch (e) { err = { code: e.code, message: e.message }; }
    return {
      ok, err, before,
      after: document.getElementById('scroller').scrollTop,
      appSelected: window.__grid.selectedRow()
    };
  });
  assert('NAC.click works on a mounted row and the APP selected it',
    !domHit.err && domHit.appSelected === 'INV-00001',
    { err: domHit.err, appSelected: domHit.appSelected });

  const domMiss = await page.evaluate(async () => {
    const before = document.getElementById('scroller').scrollTop;
    let code = null, message = null;
    const pv = window.__pluginVersion();
    try { await window.NAC.click('grid.row.INV-04000', { expected_plugin_version: pv }); }
    catch (e) { code = e.code; message = e.message; }
    return {
      code, message, before,
      after: document.getElementById('scroller').scrollTop,
      appSelected: window.__grid.selectedRow()
    };
  });
  assert('NAC.click on an unmounted row fails closed instead of guessing',
    domMiss.code === 'not_found', { code: domMiss.code, message: domMiss.message });
  assert('the failed lookup did NOT scroll the page on the user behalf',
    domMiss.before === domMiss.after, { before: domMiss.before, after: domMiss.after });
  assert('and it did not change what the app had selected',
    domMiss.appSelected === 'INV-00001', domMiss.appSelected);

  /* ============ G-3 -- the two failures are distinguishable ============ */

  const codes = await page.evaluate(async () => {
    const out = {};
    try { await window.NAC.call('grid.invoices', 'rows.open', { row_id: 'INV-04000' }); out.unmounted = 'resolved'; }
    catch (e) { out.unmounted = e.code; out.unmounted_msg = e.message; }
    try { await window.NAC.call('grid.invoices', 'rows.open', { row_id: 'INV-99999' }); out.missing = 'resolved'; }
    catch (e) { out.missing = e.code; out.missing_msg = e.message; }
    return out;
  });
  assert('a row that exists and is not painted answers plugin.row_not_materialized',
    codes.unmounted === 'plugin.row_not_materialized', codes.unmounted);
  assert('a row that does not exist answers plugin.row_not_found',
    codes.missing === 'plugin.row_not_found', codes.missing);
  assert('the two answers are DIFFERENT -- the rule 15.12.1(3) exists for this',
    codes.unmounted !== codes.missing, codes);

  /* ============ G-4 -- materialisation is the adopter's verb ============ */

  const mat = await page.evaluate(async () => {
    const before = document.getElementById('scroller').scrollTop;
    const r = await window.NAC.call('grid.invoices', 'rows.materialize', { row_id: 'INV-04000' });
    const painted = !!document.querySelector('[data-nac-id="grid.row.INV-04000"]');
    const opened = await window.NAC.call('grid.invoices', 'rows.open', { row_id: 'INV-04000' });
    return {
      r, painted, opened,
      before, after: document.getElementById('scroller').scrollTop,
      appSelected: window.__grid.selectedRow()
    };
  });
  assert('rows.materialize brings the row into the DOM',
    mat.painted === true && mat.r && mat.r.scrolled === true, mat.r);
  assert('and then the same call that failed succeeds, with the effect in the APP',
    mat.opened && mat.opened.ok === true && mat.appSelected === 'INV-04000',
    { opened: mat.opened, appSelected: mat.appSelected });

  const idem = await page.evaluate(async () => {
    const before = document.getElementById('scroller').scrollTop;
    const r = await window.NAC.call('grid.invoices', 'rows.materialize', { row_id: 'INV-04000' });
    return { r, before, after: document.getElementById('scroller').scrollTop };
  });
  assert('materialising a row already on screen moves nothing (idempotent)',
    idem.r && idem.r.scrolled === false && idem.before === idem.after, idem);

  await page.screenshot({ path: path.join(EVID_DIR, '02-row-4000-materialised.png') });

  /* ============ G-5 -- a name taken before the scroll still works after ============ */

  const survives = await page.evaluate(async () => {
    const name = 'grid.row.INV-00001';
    const paintedNow = !!document.querySelector('[data-nac-id="' + name + '"]');
    let awayCode = null, awayPlugin = null;
    const pv = () => window.__pluginVersion();
    try { await window.NAC.click(name, { expected_plugin_version: pv() }); } catch (e) { awayCode = e.code; }
    try { await window.NAC.call('grid.invoices', 'rows.open', { row_id: 'INV-00001' }); }
    catch (e) { awayPlugin = e.code; }
    await window.NAC.call('grid.invoices', 'rows.materialize', { row_id: 'INV-00001' });
    let backErr = null;
    try { await window.NAC.click(name, { expected_plugin_version: pv() }); } catch (e) { backErr = e.code; }
    return {
      paintedNow, awayCode, awayPlugin, backErr,
      appSelected: window.__grid.selectedRow(),
      sameNamePainted: !!document.querySelector('[data-nac-id="' + name + '"]')
    };
  });
  assert('while the row is away the name is unreachable by DOM and named by the plugin',
    survives.paintedNow === false && survives.awayCode === 'not_found' &&
    survives.awayPlugin === 'plugin.row_not_materialized', survives);
  assert('the SAME name works again once the row is back, and the app acted on it',
    survives.backErr === null && survives.appSelected === 'INV-00001' &&
    survives.sameNamePainted === true, survives);

  /* ============ G-6 -- observers: refused without a root, fires with one ============ */

  const unrooted = await page.evaluate(async () => {
    /* scroll far away so the watched row is not mounted */
    await window.NAC.call('grid.invoices', 'rows.scroll_top');
    let code = null, message = null;
    try {
      await window.NAC.subscribe('grid.invoices', 'rows.row.INV-04000.changed_unrooted', () => {});
    } catch (e) { code = e.code; message = e.message; }
    return { code, message, painted: !!document.querySelector('[data-nac-id="grid.row.INV-04000"]') };
  });
  assert('an observer with nothing to observe is REFUSED, not handed back',
    unrooted.painted === false && unrooted.code === 'backend_target_missing',
    { code: unrooted.code, message: unrooted.message });
  assert('and the refusal names the selector that did not resolve',
    /INV-04000/.test(unrooted.message || ''), unrooted.message);

  const rooted = await page.evaluate(async () => {
    window.__events = [];
    const handle = await window.NAC.subscribe(
      'grid.invoices', 'rows.row.INV-04000.changed',
      (d) => { window.__events.push(d); });
    const attached = !!handle;
    /* now bring the row in: the unknown -> known transition is an emit */
    await window.NAC.call('grid.invoices', 'rows.materialize', { row_id: 'INV-04000' });
    await new Promise((r) => setTimeout(r, 400));
    const fired = window.__events.length;
    window.NAC.unsubscribe(handle);
    return { attached, fired, sample: window.__events[0] || null };
  });
  assert('the same observer WITH a root is accepted while the row is absent',
    rooted.attached === true, rooted);
  assert('and it fires when the row mounts (unknown -> known is the change)',
    rooted.fired > 0, { fired: rooted.fired, sample: rooted.sample });

  /* a real event source that is not postMessage: the scroll container */
  const scrolled = await page.evaluate(async () => {
    window.__scrollEvents = [];
    const handle = await window.NAC.subscribe('grid.invoices', 'rows.scrolled',
      (d) => { window.__scrollEvents.push(d); });
    document.getElementById('scroller').scrollTop = 1200;
    await new Promise((r) => setTimeout(r, 400));
    const got = window.__scrollEvents.length;
    const sample = window.__scrollEvents[0] || null;
    window.NAC.unsubscribe(handle);
    return { got, sample };
  });
  assert('emitter-listen hears the real scroll event of the real container',
    scrolled.got > 0, scrolled.got);
  assert('and the payload carries the observed state, not the raw event',
    !!(scrolled.sample && scrolled.sample['rows.visible_range']), scrolled.sample);

  /* ============ the state fallback chain still answers ============ */

  const chain = await page.evaluate(async () => {
    const mounted = await window.NAC.read('grid.invoices', 'rows.mounted');
    const range = await window.NAC.read('grid.invoices', 'rows.visible_range');
    const selected = await window.NAC.read('grid.invoices', 'rows.selected');
    return { mounted, range, selected };
  });
  assert('state reads answer through the SDK and the DOM mirror alike',
    typeof chain.mounted === 'number' && /^[0-9]+-[0-9]+$/.test(String(chain.range)),
    chain);

  await page.screenshot({ path: path.join(EVID_DIR, '03-final.png') });
  assert('zero console errors across the whole run',
    consoleErrors.length === 0, consoleErrors.slice(0, 3));

  /* ---------- receipt ---------- */
  const summary = {
    demo: 'V27-01 virtual grid (SPEC 15.12.1)',
    run_at: new Date().toISOString(),
    runtime: rt,
    url: DEMO_URL,
    passed: results.filter((r) => r.ok).length,
    failed: failures,
    total: results.length,
    results,
    console_errors: consoleErrors,
  };
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.json'), JSON.stringify(summary, null, 2));
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.txt'), log_lines.join('\n') + '\n');

  await browser.close();
  server.close();

  log('');
  log(failures === 0 ? 'GREEN' : 'RED', summary.passed + ' of ' + summary.total + ' assertions passed');
  log('  evidence: ' + EVID_DIR);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  log('CRITICAL harness error: ' + (e && e.stack ? e.stack : e));
  process.exit(2);
});
