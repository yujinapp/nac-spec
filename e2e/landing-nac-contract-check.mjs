#!/usr/bin/env node
/* =====================================================================
   landing-nac-contract-check.mjs -- drive the landing page the way an
   agent would, and refuse a tree where the page does not keep the
   contract it documents.

   WHY THIS EXISTS. Two pending items asked for the same missing lock
   from opposite directions, and neither could be closed without it.

   PND-038 / TF-E09 -- the id gap. The registry recorded 116 painted
   ids against 50 declared, then 130 against 64. Re-measured in a real
   browser on 2026-11-24 the gap was ZERO: 63 painted, 63 declared.
   Both numbers can have been true on their dates -- the page was
   rewritten in between -- and the item's own last note said it had to
   be re-measured. So the defect left is not the gap: it is that
   NOTHING MEASURES IT, so tomorrow it comes back and nobody hears.
   A number in a document is not a lock.

   PND-048 / TF-E06 -- the actions that never confirm. SPEC sec 6.2
   requires a role='action' handler to emit nac:action:succeeded after
   its side effect. The page declared 34 actions and emitted that event
   zero times. An agent that does exactly what the protocol says waits
   out a five-second timeout per control and then blames the widget.

   Both are the same kind of claim -- "the page keeps its own contract"
   -- and both are only answerable by LOADING it. Reading the markup
   cannot tell you which ids a <details> paints once opened, and it
   cannot tell you whether a listener emits.

   WHAT THIS CHECKS, with the page served under its real mount:
     1. every data-nac-id painted in the DOM is declared in a manifest
     2. every id a manifest declares is painted somewhere
     3. every on-page action confirms -- clicking it emits
        nac:action:succeeded with its own action_id, inside the
        protocol timeout, not after it
     4. the page loads with zero console errors and zero failed
        requests

   Rule 3 covers the controls that STAY on the page. A link that
   navigates away has its navigation as its outcome and is listed as
   such below, not quietly skipped.

   Usage:  node e2e/landing-nac-contract-check.mjs [--base <url>]
   Exit:   0 the page keeps its contract, 1 it does not
   ===================================================================== */

import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { chromium } from '../node_modules/playwright/index.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MOUNT = '/nac-spec/';

/* The protocol's own timeout for an action, from SPEC sec 15. A
   confirmation that arrives after it is a failure, not a slow pass --
   the whole defect was a five-second wait. */
const ACTION_TIMEOUT_MS = 5000;

/* Which controls leave the page is DERIVED FROM THE DOM, not from a
   list of id names. The first version of this check carried a regex
   over the ids and it was wrong on the first run: it let a link
   through, the click navigated, and the whole check died with
   "Execution context was destroyed" -- a gate that crashes instead of
   reporting. The page is also allowed to change which of its controls
   are links without this file having to be edited, which a name list
   would not survive.

   An anchor whose href is anything but a pure fragment leaves the
   document, and its navigation IS its outcome. Everything else stays
   and owes a confirmation. */

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS  ' + name);
  else { failures++; console.error('FAIL  ' + name + (detail ? '   ' + detail : '')); }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function baseFromArgv() {
  const i = process.argv.indexOf('--base');
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  const inline = process.argv.find((a) => a.startsWith('--base='));
  return inline ? inline.slice('--base='.length) : null;
}

/* Serve the tree under the mount it declares, because the generated
   pages load the runtime by root-absolute path (owner decision D-02).
   A server rooted anywhere else 404s the runtime and this check would
   be measuring a page that never ran. */
async function serveTree() {
  const server = createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (!p.startsWith(MOUNT)) { res.writeHead(404).end('off mount'); return; }
    p = p.slice(MOUNT.length) || 'index.html';
    let file = path.join(ROOT, p);
    try {
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { res.writeHead(404).end('no such file'); return; }
      const body = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch (e) {
      res.writeHead(500).end(String(e.message));
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: 'http://127.0.0.1:' + server.address().port + MOUNT };
}

const explicitBase = baseFromArgv();
const served = explicitBase ? null : await serveTree();
const BASE = explicitBase || served.base;

console.log('landing NAC contract -- driving ' + BASE);

const browser = await chromium.launch();
const page = await browser.newPage();

const consoleErrors = [];
const failedRequests = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => failedRequests.push(r.url() + ' ' + (r.failure() || {}).errorText));
page.on('response', (r) => { if (r.status() >= 400) failedRequests.push(r.url() + ' HTTP ' + r.status()); });

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.NAC, null, { timeout: 15000 });

/* Paint everything the page can paint: an agent can open a <details>
   and the chat, so the ids inside them are part of the surface. The
   original measurement of this gap was wrong partly because it read
   the page closed. */
await page.evaluate(() => {
  document.querySelectorAll('details').forEach((d) => { d.open = true; });
  const t = document.getElementById('chat-toggle');
  if (t) t.click();
});
await page.waitForTimeout(600);

const survey = await page.evaluate(() => {
  const painted = [...document.querySelectorAll('[data-nac-id]')]
    .map((el) => el.getAttribute('data-nac-id'));
  /* The declared set comes from EVERY registered plugin's manifest,
     one at a time.

     NAC.describe() is the wrong source and that matters: it returns
     only the ACTIVE plugin. This page registers two -- nac_landing and
     chat -- so describe() reports 7 of the 63 declared ids. Reading
     the gap that way produces a number like "116 painted against 50
     declared" out of a page with no gap at all, which is the most
     likely explanation of the figures PND-038 carried for months. A
     measurement is only as good as the surface it asked. */
  const declared = [];
  const actions = [];
  let slugs = [];
  let how = 'list_registered_plugins';
  try {
    slugs = window.NAC.list_registered_plugins() || [];
  } catch (_) { how = 'unavailable'; }
  for (const slug of slugs) {
    let man = null;
    try { man = window.NAC.manifest(slug); } catch (_) { /* counted as missing below */ }
    for (const e of ((man && man.elements) || [])) {
      const id = e.id || e.nac_id;
      if (!id) continue;
      declared.push(id);
      if (e.role === 'action' || e.role === 'button') actions.push(id);
    }
  }
  return {
    painted: [...new Set(painted)].sort(),
    declared: [...new Set(declared.filter(Boolean))].sort(),
    actions: [...new Set(actions.filter(Boolean))].sort(),
    slugs, how,
  };
});

console.log('  ' + survey.slugs.length + ' registered plugin(s): ' + survey.slugs.join(', '));
console.log('  painted ' + survey.painted.length
  + ' id(s), declared ' + survey.declared.length
  + ', of which ' + survey.actions.length + ' action(s)');

/* ---- 1 + 2: the gap, both directions ------------------------------ */
const paintedNotDeclared = survey.painted.filter((id) => survey.declared.indexOf(id) < 0);
const declaredNotPainted = survey.declared.filter((id) => survey.painted.indexOf(id) < 0);

check('every painted data-nac-id is declared in a manifest',
  paintedNotDeclared.length === 0,
  paintedNotDeclared.length + ': ' + paintedNotDeclared.slice(0, 12).join(', '));
check('every declared id is painted somewhere on the page',
  declaredNotPainted.length === 0,
  declaredNotPainted.length + ': ' + declaredNotPainted.slice(0, 12).join(', '));
check('the page declares a manifest at all',
  survey.declared.length > 0,
  'zero declared ids -- the runtime registered nothing, so the two assertions above are vacuous');

/* ---- 3: every on-page action confirms ------------------------------ */
const classified = await page.evaluate((ids) => {
  const out = { onPage: [], navigating: [], missing: [] };
  for (const id of ids) {
    const el = document.querySelector('[data-nac-id="' + id + '"]');
    if (!el) { out.missing.push(id); continue; }
    const href = el.tagName === 'A' ? (el.getAttribute('href') || '') : '';
    const leaves = href && !href.startsWith('#') && !href.startsWith('javascript:');
    (leaves ? out.navigating : out.onPage).push(id);
  }
  return out;
}, survey.actions);
const onPage = classified.onPage;
const navigating = classified.navigating;
check('every declared action is findable in the DOM',
  classified.missing.length === 0, classified.missing.join(', '));
console.log('  of those, ' + onPage.length + ' stay on the page and '
  + navigating.length + ' navigate away');
check('at least one action stays on the page to be tested',
  onPage.length > 0, 'nothing to drive -- rule 3 would be vacuous');

const silent = [];
const slow = [];
const navigatedUnexpectedly = [];

/* Click one control and wait for ITS confirmation. The listener filters
   on action_id: a page that emits one blanket success for everything
   would otherwise satisfy this for all 22 controls at once. */
function drive(id) {
  return page.evaluate(async ({ id, timeout }) => {
    const el = document.querySelector('[data-nac-id="' + id + '"]');
    if (!el) return { missing: true };
    const started = performance.now();
    return await new Promise((resolve) => {
      let done = false;
      function onOk(ev) {
        const d = ev.detail || {};
        if (d.action_id === id) { done = true; cleanup(); resolve({ ok: true, ms: performance.now() - started }); }
      }
      function onFail(ev) {
        const d = ev.detail || {};
        if (d.action_id === id) { done = true; cleanup(); resolve({ ok: false, error: d.error, ms: performance.now() - started }); }
      }
      function cleanup() {
        document.removeEventListener('nac:action:succeeded', onOk);
        document.removeEventListener('nac:action:failed', onFail);
      }
      document.addEventListener('nac:action:succeeded', onOk);
      document.addEventListener('nac:action:failed', onFail);
      el.click();
      setTimeout(() => { if (!done) { cleanup(); resolve({ silent: true, ms: performance.now() - started }); } }, timeout);
    });
  }, { id, timeout: ACTION_TIMEOUT_MS });
}

/* Bring the page back to the state the survey measured. Called after a
   control that turns out to navigate despite looking on-page: the
   check reports that as a finding instead of dying, which is what the
   first version of this file did on its first run. */
async function reopen() {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.NAC, null, { timeout: 15000 });
  await page.evaluate(() => {
    document.querySelectorAll('details').forEach((d) => { d.open = true; });
    const t = document.getElementById('chat-toggle');
    if (t) t.click();
  });
  await page.waitForTimeout(400);
}

for (const id of onPage) {
  let res;
  try {
    res = await drive(id);
  } catch (e) {
    if (/Execution context was destroyed|frame was detached|navigat/i.test(e.message)) {
      res = null;
      await reopen();
    } else {
      throw e;
    }
  }
  if (res === null) { navigatedUnexpectedly.push(id); continue; }
  if (res.missing) { silent.push(id + ' (not in the DOM)'); continue; }
  if (res.silent) { silent.push(id); continue; }
  if (!res.ok) { silent.push(id + ' (emitted failed: ' + res.error + ')'); continue; }
  if (res.ms >= ACTION_TIMEOUT_MS) slow.push(id + ' (' + Math.round(res.ms) + 'ms)');
}

check('no control classified as on-page actually left the document',
  navigatedUnexpectedly.length === 0, navigatedUnexpectedly.join(', '));
check('every on-page action confirms with nac:action:succeeded',
  silent.length === 0,
  silent.length + ' silent: ' + silent.join(', '));
check('no confirmation arrives only after the protocol timeout',
  slow.length === 0, slow.join(', '));

/* ---- 4: the page ran cleanly while we did all that ---------------- */
check('zero console errors while driving the page',
  consoleErrors.length === 0,
  consoleErrors.slice(0, 5).join(' | '));
/* Third-party font requests are a separate finding (TF-E07) and are
   not this check's business when the tree is served locally. */
const localFailures = failedRequests.filter((u) => !/fonts\.(googleapis|gstatic)\.com/.test(u));
check('zero failed requests for anything this tree serves',
  localFailures.length === 0,
  localFailures.slice(0, 5).join(' | '));

await browser.close();
if (served) served.server.close();

console.log('');
if (failures === 0) {
  console.log('GREEN -- the landing paints what it declares, declares what it paints,');
  console.log('         and every on-page action confirms inside the protocol timeout.');
} else {
  console.error('RED -- ' + failures + ' assertion(s): the landing does not keep its own contract.');
}
process.exit(failures === 0 ? 0 : 1);
