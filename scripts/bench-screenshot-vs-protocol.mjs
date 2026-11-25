#!/usr/bin/env node
/* =====================================================================
   bench-screenshot-vs-protocol.mjs -- the measured half of the
   comparison PND-098 asked for: what it COSTS to drive this project's
   own pages through the protocol, and what it costs to drive the same
   three tasks the other way -- an agent that looks at pixels and moves
   a pointer, which is how the computer-use agents of the large
   providers work today.

   WHY A BENCH AND NOT A PARAGRAPH. The honest comparison is not prose:
   screenshots WIN on coverage (they work on any application, with no
   cooperation from its author) and LOSE on cost per action, on
   determinism and on verifiability. Saying that without numbers of our
   own would break rule 5 of the working agreement. So this measures
   what can be measured from here, and says plainly what it does not
   measure.

   WHAT IS MEASURED (exactly, by running it):
     - the bytes and characters an agent must read to drive each task
       through the protocol: the manifest, the plugin descriptor
     - the number of FRAMES the screenshot path needs, by running its
       loop for real in a browser until the target is visible
     - the pixels and the PNG bytes of those frames
     - the wall clock of the protocol path, and the wall clock of
       CAPTURING the frames (not of a model reading them)
     - frame instability: how many of 20 captures of one idle page
       differ byte for byte
     - coverage: how many interactive elements of the landing page
       carry a NAC3 name, which is where the screenshot path wins
     - determinism: 20 repetitions of the same protocol task

   WHAT IS **NOT** MEASURED, and why -- this list is published with
   the data and is as important as the data:
     - whether a vision model would SUCCEED at the task. That needs a
       provider key and real spend; it is the same blocker as PND-040.
     - the inference latency and the dollar cost of those model calls.
     - the silent-damage rate of the screenshot path. The 600-run
       benchmark on the landing page measured NAC3 against raw DOM
       selectors, not against pixels; quoting it here would be
       comparing against the wrong thing.
     - token counts. Tokens are a provider-specific function of the
       input, so the derived column states its arithmetic inline and
       the measured columns stay in bytes, pixels and frames.

   Usage:  node scripts/bench-screenshot-vs-protocol.mjs [--out <path>]
   Writes: bench/screenshot-vs-protocol.json  (the published raw data)
   Exit:   0 the bench ran, 1 a task could not be measured
   ASCII-only.
   ===================================================================== */

import { chromium } from 'playwright';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 8873);
const OUT = (() => {
  const i = process.argv.indexOf('--out');
  return i >= 0 && process.argv[i + 1]
    ? path.resolve(process.argv[i + 1])
    : path.join(ROOT, 'bench', 'screenshot-vs-protocol.json');
})();

const VIEWPORT = { width: 1280, height: 900 };

/* The arithmetic of the derived column, stated once, in the data. */
const DERIVED = {
  text_tokens_per_char: 1 / 4,
  text_note: 'Characters divided by four: the common English-text approximation. Not a tokenizer measurement.',
  image_pixels_per_token: 750,
  image_note: 'Pixels divided by 750, the approximation widely published for image tokens. Substitute your own provider number: the measured columns are pixels and bytes, and this one is arithmetic over them.',
};

function log(...a) { console.log(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')); }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function serveRepo(port) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const abs = path.resolve(ROOT, rel);
    if (!abs.startsWith(ROOT)) { res.writeHead(403).end('no'); return; }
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

/* ---------------------------------------------------------------------
   The screenshot path, run for real. The loop is the one a pixel agent
   has to run: look, decide, move, look again. We run the LOOKING and
   the MOVING; the DECIDING is the part we cannot measure without a
   model, so the loop uses the ground truth instead, which if anything
   UNDERSTATES the screenshot cost (a model needs retries; we grant it
   a perfect one).
   --------------------------------------------------------------------- */
async function screenshotHunt(page, opts) {
  const { isVisible, step, cap = 600 } = opts;
  let frames = 0, bytes = 0, pixels = 0;
  const t0 = Date.now();
  for (;;) {
    const shot = await page.screenshot();                  /* a frame the model would read */
    frames++; bytes += shot.length; pixels += VIEWPORT.width * VIEWPORT.height;
    if (await page.evaluate(isVisible)) break;
    if (frames >= cap) break;
    await page.evaluate(step);
    await page.waitForTimeout(16);
  }
  /* one more frame: a pixel agent cannot know the click landed without
     looking again. That is the verification half of every action. */
  const after = await page.screenshot();
  frames++; bytes += after.length; pixels += VIEWPORT.width * VIEWPORT.height;
  return { frames, png_bytes: bytes, pixels, capture_ms: Date.now() - t0 };
}

function derived(row) {
  return {
    protocol_text_tokens_estimate: Math.ceil((row.protocol.chars_read || 0) * DERIVED.text_tokens_per_char),
    screenshot_image_tokens_estimate: Math.ceil((row.screenshot.pixels || 0) / DERIVED.image_pixels_per_token),
  };
}

async function main() {
  log('bench: screenshot vs protocol -- measuring this project own pages');
  const bundle = path.join(ROOT, 'runtime', 'dist', 'nac.browser.js');
  if (!fs.existsSync(bundle)) {
    log('CRITICAL: runtime/dist/nac.browser.js missing. Run: npm --prefix runtime run build');
    process.exit(1);
  }

  let server;
  try { server = await serveRepo(PORT); }
  catch (e) { log('CRITICAL: cannot serve the repo: ' + e.message); process.exit(1); }
  const BASE = 'http://127.0.0.1:' + PORT;

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });
  } catch (e) {
    log('CRITICAL: cannot launch chromium: ' + e.message);
    server.close();
    process.exit(1);
  }

  const tasks = [];
  const notes = [];

  /* =============== task 1: a named action on the landing page =============== */
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'en-US' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(
      () => window.NAC && typeof window.NAC.manifest === 'function' &&
            window.NAC.manifest('nac_landing') !== null, null, { timeout: 15000 });

    const proto = await page.evaluate(async () => {
      const t0 = performance.now();
      /* what the agent reads: the page manifest, once */
      const manifest = window.NAC.manifest('nac_landing');
      const json = JSON.stringify(manifest);
      const d = window.NAC.describe();
      const pv = (d.plugins || []).filter((p) => p.plugin === 'nac_landing')[0];
      let ok = true, code = null;
      try {
        await window.NAC.click('nac_landing.limits.governance',
          { expected_plugin_version: pv && pv.plugin_version });
      } catch (e) { ok = false; code = e.code; }
      return {
        ms: performance.now() - t0,
        chars_read: json.length,
        bytes_read: new TextEncoder().encode(json).length,
        elements: (manifest.elements || []).length,
        steps: 2,
        ok, code,
        outcome: ok ? 'confirmed by the action lifecycle event' : 'failed: ' + code,
      };
    });

    /* the same task through pixels: the link lives far down the page, so
       a camera has to scroll to it one viewport at a time */
    const shots = await screenshotHunt(page, {
      isVisible: () => {
        const el = document.querySelector('[data-nac-id="nac_landing.limits.governance"]');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight;
      },
      step: () => window.scrollBy(0, Math.round(window.innerHeight * 0.9)),
    });

    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    tasks.push({
      id: 'landing.open_governance',
      what: 'Operate one named action on the published landing page (the in-page link to Governance).',
      page: '/index.html',
      page_scroll_height_px: pageHeight,
      protocol: proto,
      screenshot: {
        ...shots,
        steps: shots.frames,
        outcome: 'not measured: whether a vision model would find and hit the target',
        loop: 'one frame per viewport of scroll until the target is inside the viewport, plus one frame to verify the click',
      },
    });
    await ctx.close();
  }

  /* =============== task 2: row 4000 of a virtualised grid =============== */
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT });
    const page = await ctx.newPage();
    await page.goto(BASE + '/demos/v27-virtual-grid/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__demo_ready === true, null, { timeout: 15000 });

    const proto = await page.evaluate(async () => {
      const t0 = performance.now();
      const desc = window.NAC.describePlugin('grid.invoices');
      const json = JSON.stringify(desc);
      let ok = true, code = null;
      try {
        await window.NAC.call('grid.invoices', 'rows.materialize', { row_id: 'INV-04000' });
        await window.NAC.call('grid.invoices', 'rows.open', { row_id: 'INV-04000' });
      } catch (e) { ok = false; code = e.code; }
      return {
        ms: performance.now() - t0,
        chars_read: json.length,
        bytes_read: new TextEncoder().encode(json).length,
        steps: 3,
        ok, code,
        app_selected: window.__grid.selectedRow(),
        outcome: ok ? 'confirmed by reading the application own selected row' : 'failed: ' + code,
      };
    });

    /* back to the top, then hunt for row 4000 with the camera */
    await page.evaluate(() => { document.getElementById('scroller').scrollTop = 0; });
    await page.waitForTimeout(50);
    const shots = await screenshotHunt(page, {
      isVisible: () => !!document.querySelector('[data-nac-id="grid.row.INV-04000"]'),
      step: () => {
        const s = document.getElementById('scroller');
        s.scrollTop = s.scrollTop + Math.round(s.clientHeight * 0.9);
      },
      cap: 600,
    });
    const geom = await page.evaluate(() => {
      const s = document.getElementById('scroller');
      return { scroll_height_px: s.scrollHeight, viewport_px: s.clientHeight, rows: 10000 };
    });

    tasks.push({
      id: 'grid.open_row_4000',
      what: 'Open row 4000 of a 10,000 row virtualised grid, where only about twenty rows exist as nodes.',
      page: '/demos/v27-virtual-grid/index.html',
      geometry: geom,
      protocol: proto,
      screenshot: {
        ...shots,
        steps: shots.frames,
        outcome: 'not measured: whether a vision model would track its position across the scroll',
        loop: 'one frame per viewport of scrolling inside the grid container until row 4000 is painted, plus one frame to verify',
      },
    });
    await ctx.close();
  }

  /* =============== task 3: seek a media player to second four =============== */
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT });
    const page = await ctx.newPage();
    await page.goto(BASE + '/demos/v27-media-player/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__demo_ready === true, null, { timeout: 15000 });

    const proto = await page.evaluate(async () => {
      const t0 = performance.now();
      const desc = window.NAC.describePlugin('media.player');
      const json = JSON.stringify(desc);
      let ok = true, code = null, r = null;
      try { r = await window.NAC.call('media.player', 'media.seek', { position: 4 }); }
      catch (e) { ok = false; code = e.code; }
      return {
        ms: performance.now() - t0,
        chars_read: json.length,
        bytes_read: new TextEncoder().encode(json).length,
        steps: 2,
        ok, code,
        app_position: document.getElementById('media').currentTime,
        outcome: ok ? 'confirmed by the element own seeked event, inside the declared tolerance' : 'failed: ' + code,
      };
    });

    const shots = await screenshotHunt(page, {
      isVisible: () => {
        const el = document.querySelector('.timeline');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight;
      },
      step: () => window.scrollBy(0, Math.round(window.innerHeight * 0.9)),
    });

    /* the geometry a pointer would have to hit, measured */
    const bar = await page.evaluate(() => {
      const el = document.querySelector('.timeline');
      const media = document.getElementById('media');
      const w = el.getBoundingClientRect().width;
      return {
        bar_width_px: Math.round(w),
        media_duration_s: media.duration,
        seconds_per_pixel: media.duration / w,
      };
    });

    tasks.push({
      id: 'media.seek_to_second_four',
      what: 'Move a media player to second four and have the move confirmed.',
      page: '/demos/v27-media-player/index.html',
      pointer_geometry: {
        ...bar,
        note: 'The protocol passes 4 with a declared unit of seconds. A pointer has to land on a pixel of this bar: ' +
              'one pixel is ' + bar.seconds_per_pixel.toFixed(3) + ' s of this 12 s clip, and the SAME bar holding a ' +
              'two hour recording would make one pixel ' + (7200 / bar.bar_width_px).toFixed(1) + ' s. ' +
              'That is geometry, not an opinion about vision models.',
      },
      protocol: proto,
      screenshot: {
        ...shots,
        steps: shots.frames,
        outcome: 'not measured: whether a vision model would hit the right pixel of the bar',
        loop: 'one frame per viewport of scroll until the timeline is visible, plus one frame to verify',
      },
    });
    await ctx.close();
  }

  /* =============== global: frame instability =============== */
  let instability = null;
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'en-US' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/index.html', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const hashes = [];
    for (let i = 0; i < 20; i++) {
      const shot = await page.screenshot();
      hashes.push(crypto.createHash('sha256').update(shot).digest('hex'));
      await page.waitForTimeout(120);
    }
    instability = {
      captures: hashes.length,
      distinct_frames: new Set(hashes).size,
      what: 'Twenty captures of the SAME idle page, with nothing touched between them. Every distinct frame is a different input a vision model would be reading for an unchanged page.',
    };
    await ctx.close();
  }

  /* =============== global: coverage -- where the screenshot path wins ===== */
  let coverage = null;
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'en-US' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(
      () => window.NAC && window.NAC.manifest('nac_landing') !== null, null, { timeout: 15000 });
    coverage = await page.evaluate(() => {
      const interactive = [...document.querySelectorAll(
        'a[href], button, input, select, textarea, [role="button"], [onclick]')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return cs.display !== 'none' && cs.visibility !== 'hidden' && (r.width > 0 || r.height > 0);
        });
      const named = interactive.filter((el) => el.hasAttribute('data-nac-id'));
      return {
        interactive_elements: interactive.length,
        carrying_a_nac3_name: named.length,
        what: 'Measured on this project own landing page, which is as marked up as a page gets. ' +
              'The protocol reaches what an author named; a camera sees every one of them with no cooperation at all. ' +
              'That is the axis where the screenshot path wins, and it is why it exists.',
      };
    });
    await ctx.close();
  }

  /* =============== global: determinism of the protocol path =============== */
  let determinism = null;
  {
    const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'en-US' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(
      () => window.NAC && window.NAC.manifest('nac_landing') !== null, null, { timeout: 15000 });
    determinism = await page.evaluate(async () => {
      const outcomes = [];
      for (let i = 0; i < 20; i++) {
        const d = window.NAC.describe();
        const pv = (d.plugins || []).filter((p) => p.plugin === 'nac_landing')[0];
        try {
          await window.NAC.click('nac_landing.limits.governance',
            { expected_plugin_version: pv && pv.plugin_version });
          outcomes.push('ok');
        } catch (e) { outcomes.push('err:' + e.code); }
      }
      return {
        runs: outcomes.length,
        distinct_outcomes: [...new Set(outcomes)],
        all_identical: new Set(outcomes).size === 1,
      };
    });
    await ctx.close();
  }

  const chromiumVersion = browser.version();
  await browser.close();
  server.close();

  const out = {
    bench: 'screenshot-vs-protocol',
    schema_version: 1,
    run_at: new Date().toISOString(),
    environment: {
      node: process.version,
      chromium: chromiumVersion,
      viewport: VIEWPORT,
      pages: 'served from this repository over localhost, so the subject is this tree and not the deployed site',
    },
    method: {
      why: 'PND-098: an evaluator arriving with a computer-use agent found nothing in this project vidriera to compare against. This is the measured half of that comparison.',
      protocol_path: 'The agent reads one manifest or plugin descriptor, then calls the verb. The confirmation is in band: a lifecycle event or the surface own settle event.',
      screenshot_path: 'The agent looks at a frame, moves, looks again. The loop below is run for real in the same browser, with the DECIDING step replaced by ground truth -- which understates the screenshot cost, because a model needs retries and this loop is granted a perfect one.',
      honest_limits: 'Capture cost is measured; model inference is not. Success rates are not measured on either path in this bench.',
    },
    derived_column_arithmetic: DERIVED,
    tasks: tasks.map((t) => ({ ...t, derived: derived(t) })),
    frame_instability: instability,
    coverage_where_screenshots_win: coverage,
    protocol_determinism: determinism,
    not_measured: [
      {
        what: 'Whether a vision model completes these tasks, and how often it damages something silently.',
        why: 'It needs provider keys and real spend, and a bench run on somebody else model is not a measurement of this protocol.',
        tracked_as: 'PND-127',
      },
      {
        what: 'Inference latency and dollar cost per action on the screenshot path.',
        why: 'Same reason: no model was called in this bench.',
        tracked_as: 'PND-127',
      },
      {
        what: 'Token counts, as opposed to the arithmetic over bytes and pixels published above.',
        why: 'Tokens are provider specific. The measured columns are bytes, pixels and frames; the derived column states its arithmetic so a reader can substitute their own.',
        tracked_as: null,
      },
    ],
    notes,
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');

  log('');
  for (const t of out.tasks) {
    log('task ' + t.id);
    log('  protocol   : ' + t.protocol.steps + ' steps, ' + t.protocol.bytes_read + ' bytes read, ' +
        Math.round(t.protocol.ms) + ' ms, ' + t.protocol.outcome);
    log('  screenshot : ' + t.screenshot.frames + ' frames, ' + t.screenshot.png_bytes + ' png bytes, ' +
        (t.screenshot.pixels / 1e6).toFixed(1) + ' megapixels, ' + t.screenshot.capture_ms + ' ms of capture alone');
    log('  derived    : ' + t.derived.protocol_text_tokens_estimate + ' text tokens vs ' +
        t.derived.screenshot_image_tokens_estimate + ' image tokens (arithmetic, not a tokenizer)');
  }
  log('');
  log('frame instability : ' + instability.distinct_frames + ' distinct frames out of ' + instability.captures + ' captures of an idle page');
  log('coverage          : ' + coverage.carrying_a_nac3_name + ' of ' + coverage.interactive_elements +
      ' interactive elements carry a NAC3 name; a camera sees all ' + coverage.interactive_elements);
  log('determinism       : ' + determinism.runs + ' protocol runs, ' + determinism.distinct_outcomes.length + ' distinct outcome(s)');
  log('');
  log('written: ' + path.relative(ROOT, OUT));

  const broken = out.tasks.filter((t) => !t.protocol.ok);
  if (broken.length) {
    log('RED -- ' + broken.length + ' task(s) could not be driven through the protocol');
    process.exit(1);
  }
  process.exit(0);
}

main().catch((e) => {
  log('CRITICAL: ' + (e && e.stack ? e.stack : e));
  process.exit(1);
});
