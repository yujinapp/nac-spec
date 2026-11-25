#!/usr/bin/env node
/**
 * Layer 2 demo runner: V27-02 -- the surfaces SPEC 15.12.2 and
 * 15.12.4 describe. A MEDIA PLAYER, where half of what is actionable
 * is an instant in time and not an element, and where the browser's
 * own control bar is a declared limit rather than an oversight.
 *
 * WHY IT EXISTS. 15.12.2 makes two claims that are easy to write and
 * easy to get wrong: a position travels as a declared ARGUMENT with a
 * unit, and an effect on a moving value is confirmed by the surface's
 * own settle event -- never by an equality test. Both are measured
 * here against the media element's own state. So is the limit: the
 * native control bar is counted, and the count is zero.
 *
 * No network and no media file: the audio is a WAV the page
 * synthesises in memory and the subtitles are a Blob. The only
 * external dependency is Chromium through Playwright.
 *
 * Evidence: evidence/v27-media-player/<YYYY-MM-DD>/*.png + run-log.{json,txt}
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
const EVID_DIR = path.join(REPO_ROOT, 'evidence', 'v27-media-player', RUN_DATE);
const PORT = Number(process.env.PORT || 8872);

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
  log('V27-02 Layer 2 demo runner -- SPEC 15.12.2 + 15.12.4, a media player');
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
  try {
    /* Muted media is allowed to start without a gesture, but the flag
       makes the run independent of the default policy of the Chromium
       the operator happens to have installed. */
    browser = await chromium.launch({
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });
  } catch (e) {
    log('CRITICAL: failed to launch chromium: ' + e.message);
    log('  hint: npx playwright install chromium');
    server.close();
    process.exit(2);
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 980 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

  const DEMO_URL = BASE + '/demos/v27-media-player/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction(() => window.__demo_ready === true, { timeout: 15000 });
  } catch {
    log('CRITICAL: the demo never booted -- the media never reported its metadata.');
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  const rt = await page.evaluate(() => ({ v: window.NAC.version, s: window.NAC.spec_version }));
  const [maj, min] = String(rt.v || '').split('.').map(Number);
  assert('the page runs a runtime with the plugin contract (>= 2.6)',
    maj === 2 && min >= 6, rt);

  await page.screenshot({ path: path.join(EVID_DIR, '01-initial.png') });

  /* ============ the media is real: it decoded and has a duration ============ */

  const meta = await page.evaluate(async () => ({
    duration: await window.NAC.read('media.player', 'media.duration'),
    readyState: document.getElementById('media').readyState,
    tracks: [...document.getElementById('media').textTracks].map((t) => t.language),
  }));
  assert('the synthesised WAV decoded and reports a real duration',
    meta.duration > 11 && meta.duration < 13 && meta.readyState >= 1, meta);
  assert('both subtitle tracks are attached',
    meta.tracks.join(',') === 'en,de', meta.tracks);

  /* ============ M-1 -- the instant is a declared argument ============ */

  const disc = await page.evaluate(() => {
    const entry = window.NAC.plugins().filter((p) => p.slug === 'media.player')[0] || null;
    const seek = entry && entry.verbs.filter((v) => v.verb_path === 'media.seek')[0];
    const track = entry && entry.verbs.filter((v) => v.verb_path === 'media.text_track')[0];
    return {
      slugs: window.NAC.plugins().map((p) => p.slug),
      verbs: entry && entry.verbs.map((v) => v.verb_path),
      seekParam: seek && seek.params && seek.params[0],
      trackParam: track && track.params && track.params[0],
    };
  });
  assert('plugins() finds media.player without the agent registering anything',
    disc.slugs.indexOf('media.player') >= 0, disc.slugs);
  assert('every verb is listed, sorted',
    (disc.verbs || []).join(',') ===
      'media.pause,media.play,media.rate,media.seek,media.text_track', disc.verbs);
  assert('the position declares its UNIT, so an agent never guesses seconds vs milliseconds',
    !!disc.seekParam && disc.seekParam.unit === 'second' &&
    disc.seekParam.type === 'number' && disc.seekParam.required === true, disc.seekParam);
  assert('the position declares its RANGE, measured from the media itself',
    !!disc.seekParam && disc.seekParam.min === 0 && disc.seekParam.max === 12,
    disc.seekParam);
  assert('the subtitle argument declares the tags it accepts',
    !!disc.trackParam && (disc.trackParam.enum || []).join(',') === 'en,de,off',
    disc.trackParam);

  /* ============ M-2 + M-3 -- confirmed by the event, inside a tolerance ====== */

  const seek = await page.evaluate(async () => {
    const el = document.getElementById('media');
    window.__order = [];
    el.addEventListener('seeked', () => window.__order.push('seeked'), { once: true });
    const r = await window.NAC.call('media.player', 'media.seek', { position: 4 });
    window.__order.push('resolved');
    return { r, order: window.__order, appPosition: el.currentTime };
  });
  assert('the seek resolved only AFTER the element own seeked event',
    seek.order.join(',') === 'seeked,resolved', seek.order);
  assert('the answer names what confirmed it, and the tolerance it used',
    seek.r && seek.r.confirmed_by === 'seeked' && seek.r.tolerance_s === 0.25, seek.r);
  assert('and the APP really moved: its currentTime is within the tolerance',
    Math.abs(seek.appPosition - 4) <= 0.25, seek.appPosition);

  const outOfRange = await page.evaluate(async () => {
    let code = null, message = null;
    try { await window.NAC.call('media.player', 'media.seek', { position: 900 }); }
    catch (e) { code = e.code; message = e.message; }
    return { code, message, appPosition: document.getElementById('media').currentTime };
  });
  assert('an instant past the end answers with a code of the plugin own space',
    outOfRange.code === 'plugin.position_out_of_range', outOfRange);
  assert('and it did not move the media at all',
    Math.abs(outOfRange.appPosition - 4) <= 0.3, outOfRange.appPosition);

  const rate = await page.evaluate(async () => {
    const r = await window.NAC.call('media.player', 'media.rate', { rate: 1.5 });
    return { r, appRate: document.getElementById('media').playbackRate };
  });
  assert('the speed is confirmed by ratechange, and the APP carries it',
    rate.r && rate.r.confirmed_by === 'ratechange' && rate.appRate === 1.5, rate);

  /* ============ M-4 -- a track by its BCP 47 tag ============ */

  const track = await page.evaluate(async () => {
    const r = await window.NAC.call('media.player', 'media.text_track', { lang: 'de' });
    const el = document.getElementById('media');
    const showing = [...el.textTracks].filter((t) => t.mode === 'showing').map((t) => t.language);
    const read = await window.NAC.read('media.player', 'media.track');
    return { r, showing, read };
  });
  assert('the German track became the active one in the ELEMENT, not in our books',
    track.showing.join(',') === 'de' && track.read === 'de', track);

  const missingTrack = await page.evaluate(async () => {
    let code = null;
    try { await window.NAC.call('media.player', 'media.text_track', { lang: 'fr' }); }
    catch (e) { code = e.code; }
    const showing = [...document.getElementById('media').textTracks]
      .filter((t) => t.mode === 'showing').map((t) => t.language);
    return { code, showing };
  });
  assert('a language the media does not carry answers plugin.track_not_available',
    missingTrack.code === 'plugin.track_not_available', missingTrack.code);

  /* ============ M-5 -- a continuous value moves while you read it ============ */

  const moving = await page.evaluate(async () => {
    const el = document.getElementById('media');
    el.playbackRate = 1;
    await window.NAC.call('media.player', 'media.seek', { position: 0.5 });
    await window.NAC.call('media.player', 'media.play');
    const a = await window.NAC.read('media.player', 'media.position');
    await new Promise((r) => setTimeout(r, 450));
    const b = await window.NAC.read('media.player', 'media.position');
    const playing = !el.paused;
    await window.NAC.call('media.player', 'media.pause');
    return { a, b, playing };
  });
  assert('the media really played (the app says it was not paused)',
    moving.playing === true, moving);
  assert('two reads of the same state give two DIFFERENT answers -- rule 3 measured',
    moving.b > moving.a, moving);

  /* ============ the event source is the element itself ============ */

  const events = await page.evaluate(async () => {
    window.__ev = [];
    const handle = await window.NAC.subscribe('media.player', 'media.seeked',
      (d) => { window.__ev.push(d); });
    await window.NAC.call('media.player', 'media.seek', { position: 7 });
    await new Promise((r) => setTimeout(r, 300));
    const got = window.__ev.length;
    const sample = window.__ev[0] || null;
    window.NAC.unsubscribe(handle);
    return { got, sample };
  });
  assert('emitter-listen hears the media element own seeked event',
    events.got > 0, events.got);
  assert('and the payload carries the observed position, not the raw event',
    !!(events.sample && typeof events.sample['media.position'] === 'number'),
    events.sample);

  /* ============ M-6 -- the declared limit, measured ============ */

  const nativeBar = await page.evaluate(async () => ({
    nodes: await window.NAC.read('media.player', 'media.native_bar_nodes'),
    nacInside: document.querySelectorAll('#native [data-nac-id]').length,
    hasControls: document.getElementById('native').hasAttribute('controls'),
    pausedBefore: document.getElementById('media').paused,
  }));
  assert('the native control bar is painted (the element declares controls)',
    nativeBar.hasControls === true, nativeBar);
  assert('and it exposes ZERO addressable nodes -- the limit is measured, not claimed',
    nativeBar.nodes === 0 && nativeBar.nacInside === 0, nativeBar);

  const throughElement = await page.evaluate(async () => {
    await window.NAC.call('media.player', 'media.play');
    const playing = !document.getElementById('media').paused;
    const r = await window.NAC.call('media.player', 'media.pause');
    return { playing, r, paused: document.getElementById('media').paused };
  });
  assert('the same effect IS reachable through the element: play then pause',
    throughElement.playing === true && throughElement.paused === true, throughElement);

  /* ============ the DOM half of the player ============ */

  const domDoor = await page.evaluate(async () => {
    const pv = window.__pluginVersion();
    let err = null;
    try { await window.NAC.click('mp.action.play', { expected_plugin_version: pv }); }
    catch (e) { err = { code: e.code, message: e.message }; }
    const paused = document.getElementById('media').paused;
    document.getElementById('media').pause();
    return { err, paused };
  });
  assert('the buttons the page drew are ordinary section-5 elements and work',
    domDoor.err === null && domDoor.paused === false, domDoor);

  await page.screenshot({ path: path.join(EVID_DIR, '02-final.png') });
  assert('zero console errors across the whole run',
    consoleErrors.length === 0, consoleErrors.slice(0, 3));

  const summary = {
    demo: 'V27-02 media player (SPEC 15.12.2 + 15.12.4)',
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
