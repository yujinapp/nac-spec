#!/usr/bin/env node
/**
 * Layer 2 demo runner: V29-02, SPEC 15.12.8 against a chart painted
 * into a <canvas> by a REAL third-party library (Chart.js 4.4.7).
 *
 * WHY A SECOND RECEIPT FOR THE SAME ROW. The other one is a drawing
 * editor, which is the surface 15.1 has named since v2.5. This one is
 * the commonest canvas in business software: a figure whose whole
 * content is numbers a person is meant to read, and which exposes
 * exactly one DOM element. If the index of the interior is a good
 * convention it has to fit both, and it was designed against both
 * rather than against one and hoped for.
 *
 * Every effect is checked twice: once through the protocol and once
 * against the library's own API (chart.data / getActiveElements /
 * isDatasetVisible).
 *
 * Evidence: evidence/v29-chartjs-canvas/<YYYY-MM-DD>/*.png + run-log.{json,txt}
 *
 * Exit codes: 0 pass, 1 assertion failed, 2 harness error.
 */

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const RUN_DATE  = new Date().toISOString().slice(0, 10);
const EVID_DIR  = path.join(REPO_ROOT, 'evidence', 'v29-chartjs-canvas', RUN_DATE);
const PORT      = Number(process.env.PORT || 8872);
const PINNED    = 'chart.js@4.4.7';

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
  log('V29-02 Layer 2 demo runner -- SPEC 15.12.8 against real Chart.js 4.4.7');
  log('  repo root  ', REPO_ROOT);
  log('  evidence   ', EVID_DIR);

  const bundle = path.join(REPO_ROOT, 'runtime', 'dist', 'nac.browser.js');
  if (!fs.existsSync(bundle)) {
    log('CRITICAL: runtime/dist/nac.browser.js is missing. Run: cd runtime && npm run build');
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

  const DEMO_URL = BASE + '/demos/v29-chartjs-canvas/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 45000 });

  try {
    await page.waitForFunction(() => window.__demo_ready === true, { timeout: 20000 });
  } catch {
    log('CRITICAL: the demo never booted. Chart.js is loaded from unpkg with a pinned SRI');
    log('  hash -- with no network, or with a hash the CDN no longer matches, the page');
    log('  cannot come up and this run measures nothing.');
    log('  external resource failures seen: ' + JSON.stringify(externalFailures.slice(0, 5)));
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  /* ---- the library under test is really here ---- */
  const pageSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'demos', 'v29-chartjs-canvas', 'index.html'), 'utf8');
  assert('the page pins the version of the library it claims (' + PINNED + ')',
    pageSrc.includes(PINNED) && /integrity="sha384-/.test(pageSrc), PINNED);

  const libVersion = await page.evaluate(() => (window.Chart && window.Chart.version) || null);
  assert('the real Chart.js loaded (version from the library itself)',
    libVersion === '4.4.7', libVersion);

  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(EVID_DIR, '01-initial.png') });

  /* ---- the surface: one node, eighteen objects ---- */
  const surface = await page.evaluate(async () => {
    const index = await NAC.read('chartjs.figure', 'objects.index');
    return {
      index,
      nodes_inside: document.querySelectorAll('#figure-box [data-nac-id]').length,
      canvases: document.querySelectorAll('#figure-box canvas').length,
      elements_inside: document.querySelectorAll('#figure-box *').length,
    };
  });
  assert('the figure is one canvas element and nothing else',
    surface.canvases === 1 && surface.elements_inside === 1,
    { canvases: surface.canvases, elements: surface.elements_inside });
  assert('the interior contributes ZERO addressable nodes to the DOM',
    surface.nodes_inside === 0, surface.nodes_inside);
  assert('and the index carries three series and fifteen points',
    surface.index.filter((o) => o['class'] === 'chart-series').length === 3 &&
    surface.index.filter((o) => o['class'] === 'chart-point').length === 15,
    surface.index.length);

  /* ---- the classes are the words the DOM half already declares ---- */
  const roles = fs.readFileSync(path.join(REPO_ROOT, 'SPEC.md'), 'utf8');
  assert('the classes it reports are roles the specification declares (chart-series, chart-point)',
    /\|\s*`chart-series`\s*\|/.test(roles) && /\|\s*`chart-point`\s*\|/.test(roles));

  /* ---- every point carries its label and its number ---- */
  const data = await page.evaluate(async () => {
    const index = await NAC.read('chartjs.figure', 'objects.index');
    const points = index.filter((o) => o['class'] === 'chart-point');
    const own = window.__demo.chart.data;
    return {
      named: points.map((p) => p.name),
      values: points.map((p) => p.value),
      own_values: own.datasets.reduce((acc, d) => acc.concat(d.data), []),
      labelled: points.every((p) => !!p.label),
      boxed: points.every((p) => p.box && typeof p.box.x === 'number'),
      series_of: points.every((p) => !!p.series),
    };
  });
  assert('every point is named from its series and its label, not from its position',
    data.named.indexOf('north_q3') !== -1 && data.named.indexOf('coast_q5') !== -1,
    data.named.slice(0, 4));
  assert('every point carries the number the chart painted',
    JSON.stringify(data.values) === JSON.stringify(data.own_values), data.values);
  assert('every point carries its label, its series and its box',
    data.labelled && data.series_of && data.boxed);

  /* ---- operate the objects ---- */
  const highlighted = await page.evaluate(async () => {
    await NAC.call('chartjs.figure', 'point.highlight', { object: 'coast_q5' });
    const names = await NAC.read('chartjs.figure', 'active.names');
    const own = window.__demo.chart.getActiveElements();
    return { names, own_count: own.length, own_ds: own[0] ? own[0].datasetIndex : null };
  });
  assert('point.highlight activates the datum through the protocol',
    highlighted.names.join(',') === 'coast_q5', highlighted.names);
  assert('and the chart itself reports that element as active',
    highlighted.own_count === 1 && highlighted.own_ds === 2, highlighted);

  await page.screenshot({ path: path.join(EVID_DIR, '02-highlighted.png') });

  const rewritten = await page.evaluate(async () => {
    await NAC.call('chartjs.figure', 'point.set_value', { object: 'north_q3', value: 260 });
    const ix = await NAC.read('chartjs.figure', 'objects.index');
    const p = ix.filter((o) => o.name === 'north_q3')[0];
    return { value: p.value, own: window.__demo.chart.data.datasets[0].data[2] };
  });
  assert('point.set_value rewrites the datum', rewritten.value === 260, rewritten.value);
  assert('and the library itself holds the new number', rewritten.own === 260, rewritten.own);

  const restyled = await page.evaluate(async () => {
    await NAC.call('chartjs.figure', 'series.restyle', { series: 'south', colour: 'amber' });
    const ix = await NAC.read('chartjs.figure', 'objects.index');
    return {
      colour: ix.filter((o) => o.name === 'south')[0].colour,
      own: window.__demo.chart.data.datasets[1].backgroundColor,
    };
  });
  assert('series.restyle recolours the series', restyled.colour === '#e8590c', restyled.colour);
  assert('and the library itself carries the colour', restyled.own === '#e8590c', restyled.own);

  await page.screenshot({ path: path.join(EVID_DIR, '03-rewritten-restyled.png') });

  /* ---- hidden is not missing: the 15.12.8 refusal ---- */
  const hidden = await page.evaluate(async () => {
    await NAC.call('chartjs.figure', 'series.toggle', { series: 'coast', visible: false });
    const ix = await NAC.read('chartjs.figure', 'objects.index');
    const refused = await NAC.call('chartjs.figure', 'point.highlight', { object: 'coast_q5' })
      .then(() => ({ code: null }), (e) => ({ code: e.code, msg: e.message }));
    return {
      refused,
      still_indexed: ix.filter((o) => o.series === 'coast').length,
      visible: ix.filter((o) => o.series === 'coast' && o.in_viewport).length,
      own_visible: window.__demo.chart.isDatasetVisible(2),
    };
  });
  assert('a point whose series is hidden is plugin.object_offscreen, NOT not_found',
    hidden.refused.code === 'plugin.object_offscreen', hidden.refused);
  assert('and it stays in the index while it is not painted',
    hidden.still_indexed === 5 && hidden.visible === 0 && hidden.own_visible === false, hidden);

  await page.screenshot({ path: path.join(EVID_DIR, '04-series-hidden.png') });

  const refusals = await page.evaluate(async () => {
    const grab = (p) => p.then(() => ({ code: null }), (e) => ({ code: e.code, msg: e.message }));
    return {
      missing: await grab(NAC.call('chartjs.figure', 'point.highlight', { object: 'nowhere_q9' })),
      no_series: await grab(NAC.call('chartjs.figure', 'series.toggle', { series: 'atlantis' })),
      bad_value: await grab(NAC.call('chartjs.figure', 'point.set_value',
        { object: 'north_q1', value: 'a lot' })),
      bad_colour: await grab(NAC.call('chartjs.figure', 'series.restyle',
        { series: 'north', colour: 'octarine' })),
    };
  });
  assert('a point the index does not carry is plugin.object_not_found',
    refusals.missing.code === 'plugin.object_not_found', refusals.missing);
  assert('a series the index does not carry is plugin.object_not_found',
    refusals.no_series.code === 'plugin.object_not_found', refusals.no_series);
  assert('a value that is not a number is `invalid` -- a contract error',
    refusals.bad_value.code === 'invalid', refusals.bad_value);
  assert('a colour the application does not declare is `invalid`',
    refusals.bad_colour.code === 'invalid', refusals.bad_colour);

  /* ---- the library's own lifecycle, declared as an event ---- */
  const evented = await page.evaluate(async () => {
    const seen = [];
    await NAC.subscribe('chartjs.figure', 'figure.updated', (p) => seen.push(p));
    await NAC.call('chartjs.figure', 'series.toggle', { series: 'coast', visible: true });
    await new Promise((r) => setTimeout(r, 300));
    const last = seen[seen.length - 1] || null;
    return { fired: seen.length, values: last && last.values ? last.values : last };
  });
  assert('subscribing to the figure own repaint hook delivers', evented.fired > 0, evented.fired);
  assert('and the event carries the observed state the manifest declared',
    !!(evented.values && evented.values['objects.count'] !== undefined), evented.values);

  const prov = await page.evaluate(() => {
    const rows = [];
    document.querySelectorAll('#log .entry .backend').forEach((el) => rows.push(el.textContent));
    return rows;
  });
  assert('provenance recorded the sdk-call dispatches',
    prov.filter((b) => b === 'sdk-call').length >= 6, prov.filter((b) => b === 'sdk-call').length);
  assert('provenance recorded the emitter-listen event',
    prov.filter((b) => b === 'emitter-listen').length >= 1,
    prov.filter((b) => b === 'emitter-listen').length);

  assert('zero console errors from the page or the contract',
    consoleErrors.length === 0, consoleErrors.slice(0, 5));
  if (externalFailures.length) {
    log('NOTE  ' + externalFailures.length + ' external resource failure(s) (CDN), not asserted: ' +
      JSON.stringify(externalFailures.slice(0, 3)));
  }

  await page.screenshot({ path: path.join(EVID_DIR, '05-final.png'), fullPage: true });

  const summary = {
    runner: 'run-demo-v29-chartjs-canvas.mjs',
    rfc: 'V29-02',
    spec_section: '15.12.8',
    run_at: new Date().toISOString(),
    third_party: { library: 'chart.js', version: libVersion, source: 'unpkg (pinned SRI)' },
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
    ? 'V29-02 DEMO PASS (' + summary.passed + ' of ' + results.length + ' assertions passed)'
    : 'V29-02 DEMO FAIL (' + failures + ' of ' + results.length + ' assertions failed)');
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
