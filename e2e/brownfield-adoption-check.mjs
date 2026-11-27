#!/usr/bin/env node
/* =====================================================================
   brownfield-adoption-check.mjs -- adopt a LEGACY page in a real
   browser and refuse a tree where the adoption plants vocabulary the
   protocol does not declare.

   WHY THIS EXISTS (PND-135). Measured 2026-11-26 against an ERP with
   920 interface modules: `_deriveRole()` in js/nac-v2-extensions.js
   returned four words no registry of this protocol declares -- `link`
   for an <a href>, `toggle` for a checkbox, `select` for a <select>,
   `interactive` for anything else -- and autoRegister WROTE the word
   onto the adopter's element. SPEC 1.3 says a NAC-strict runtime
   SHOULD refuse an unknown role at register time, and strict is the
   default since 2.3: the path this project opened in 2.0 to adopt a
   legacy tree produced exactly what the adopter's own runtime rejects.

   AND WHY IN A BROWSER, when runtime/test/autoregister-roles.mjs
   already covers the derivation with 52 assertions over a stub DOM.
   Three claims in that fix are claims ABOUT THE BROWSER, and a stub
   cannot be asked any of them:

     1. The fix moved the role from the ARIA `role` attribute to
        `data-nac-role`. The argument for that being safe is that the
        four words were never valid ARIA tokens, so no assistive
        technology ever saw them -- a user agent ignores an unknown
        role and keeps the element's implicit one. That is a statement
        about a real accessibility tree. Checked here through CDP,
        against the browser's own computed role.
     2. `<select multiple>` -> listbox and `<input type=range>` ->
        slider depend on attributes a stub harness is told about and a
        browser reads for itself.
     3. An adopted element has to be DRIVABLE: NAC.click() picks the
        completion event from the role, which was the mechanism the
        undeclared words broke (an unknown role falls back to the
        `action` family and waits five seconds for an event the widget
        never emits). The only honest way to assert that is to click
        every adopted control and see which event arrives.

   WHAT IT CHECKS, with a legacy fixture served under the real mount:
     1. every element the adoption touched carries data-nac-role, and
        every one of those words is declared in SPEC.md section 1
     2. none of the four words of PND-135 appears anywhere in the DOM
     3. the ARIA role attribute is left exactly as the page wrote it
     4. the browser's computed role confirms the claim in (1) above:
        role="interactive" is ignored, role="checkbox" is not
     5. every adopted control with a completion event is CLICKED and
        confirms with the event ITS role declares, inside the protocol
        timeout
     6. an element whose role cannot be derived is reported, not
        guessed, and is still registered with its id
     7. zero console errors, zero failed requests

   Usage:  node e2e/brownfield-adoption-check.mjs
   Exit:   0 the adoption keeps the vocabulary, 1 it does not
   ASCII-only.
   ===================================================================== */

import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { chromium } from '../node_modules/playwright/index.mjs';
import { extractRoles } from '../scripts/spec-levels.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MOUNT = '/nac-spec/';
const FIXTURE = 'e2e/fixtures/brownfield-page.html';

/* The declared vocabulary, read from the normative text and never
   typed here: a copy would pass while the document and the code
   disagreed, which is the failure the v2.8 release exists to close. */
const DECLARED = extractRoles(fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8'));
const PND135_WORDS = ['link', 'toggle', 'select', 'interactive'];

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS  ' + name);
  else { failures++; console.error('FAIL  ' + name + (detail ? '   ' + detail : '')); }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

async function serveTree() {
  const server = createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (!p.startsWith(MOUNT)) { res.writeHead(404).end('off mount'); return; }
    p = p.slice(MOUNT.length) || 'index.html';
    const file = path.join(ROOT, p);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('no such file');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    });
    res.end(fs.readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: 'http://127.0.0.1:' + server.address().port + MOUNT };
}

const served = await serveTree();
console.log('brownfield adoption -- driving ' + served.base + FIXTURE);
console.log('');

const browser = await chromium.launch();
const page = await browser.newPage();
const consoleErrors = [];
const failedRequests = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('requestfailed', (r) => failedRequests.push(r.url()));
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

await page.goto(served.base + FIXTURE, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ADOPTION_DONE__ === true, null, { timeout: 15000 });

/* ---- 1 + 2: the vocabulary that landed in the DOM ----------------- */
const adopted = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('[data-nac-id]').forEach((el) => {
    out.push({
      id: el.getAttribute('data-nac-id'),
      nac_role: el.getAttribute('data-nac-role'),
      aria_role: el.getAttribute('role'),
      tag: el.tagName.toLowerCase(),
      probe: el.getAttribute('data-probe') || null,
    });
  });
  return out;
});

check('the adoption ran and registered the legacy controls',
  adopted.length >= 12, adopted.length + ' element(s) carry data-nac-id');

const withRole = adopted.filter((e) => e.nac_role);
check('every role that landed in the DOM is declared in SPEC.md section 1',
  withRole.length > 0 && withRole.every((e) => DECLARED.includes(e.nac_role)),
  JSON.stringify(withRole.filter((e) => !DECLARED.includes(e.nac_role))));

/* The four words, on the side the adoption writes. The fixture
   deliberately carries role="interactive" in its own markup -- that is
   the legacy tree this fix has to live with, and asserting it away
   would be asserting about the fixture instead of about the code. What
   must be empty is data-nac-role. */
const planted = adopted.filter((e) => PND135_WORDS.includes(e.nac_role));
check('none of the four words of PND-135 reached data-nac-role',
  planted.length === 0, JSON.stringify(planted));

/* The specific derivations a browser decides for itself. */
const byProbe = {};
for (const e of adopted) if (e.probe) byProbe[e.probe] = e;
const expected = [
  ['anchor', 'action', 'an <a href> adopts as action'],
  ['checkbox', 'option', 'a checkbox adopts as option'],
  ['text', 'field', 'a text input adopts as field'],
  ['range', 'slider', 'a range input adopts as slider'],
  ['select-one', 'combobox', 'a <select> adopts as combobox'],
  ['select-multi', 'listbox', 'a <select multiple> adopts as listbox'],
  ['card', 'action', 'a div carrying data-nac-action adopts as action'],
  ['aria-checkbox', 'option', 'role="checkbox" maps to the NAC role option'],
];
for (const [probe, role, label] of expected) {
  check(label, byProbe[probe] && byProbe[probe].nac_role === role,
    byProbe[probe] ? 'got ' + byProbe[probe].nac_role : 'no element with data-probe=' + probe);
}

/* ---- 3: the ARIA attribute is the page's, not ours ---------------- */
check('an ARIA role the page wrote is left exactly as the page wrote it',
  byProbe['aria-checkbox'] && byProbe['aria-checkbox'].aria_role === 'checkbox',
  byProbe['aria-checkbox'] ? String(byProbe['aria-checkbox'].aria_role) : 'missing');
/* Every element whose probe name does NOT say the page wrote an ARIA
   role must have none: those four (aria-checkbox, aria-tooltip,
   legacy-aria-panel, legacy-aria-interactive) are the fixture's own,
   and the rest are the ones the old code would have written on. */
const pageWroteAria = (e) => e.probe && e.probe.indexOf('aria') >= 0;
const addedAria = adopted.filter((e) => !pageWroteAria(e) && e.aria_role !== null);
check('the adoption adds no ARIA role of its own',
  addedAria.length === 0,
  JSON.stringify(addedAria.map((e) => (e.probe || e.id) + '=' + e.aria_role)));

/* ---- 4: the browser's own accessibility tree ----------------------
   The claim being verified: an unknown role token is IGNORED by the
   user agent, which keeps the element's implicit role. That is the
   reason moving the NAC role out of the ARIA attribute costs no
   assistive technology anything -- it had never reached one. Asked of
   Chromium through CDP rather than asserted in a comment. */
const cdp = await page.context().newCDPSession(page);
async function computedRole(selector) {
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  if (!nodeId) return null;
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  const n = (nodes || [])[0];
  return n && n.role ? n.role.value : null;
}
const roleInteractive = await computedRole('[data-probe="legacy-aria-interactive"]');
const roleCheckbox = await computedRole('[data-probe="aria-checkbox"]');
check('the browser IGNORES role="interactive": it is not a WAI-ARIA token',
  roleInteractive !== 'interactive',
  'computed role was ' + JSON.stringify(roleInteractive));
check('and it HONOURS role="checkbox", so the probe above is not vacuous',
  roleCheckbox === 'checkbox', 'computed role was ' + JSON.stringify(roleCheckbox));

/* ---- 5: every adopted control is DRIVEN ---------------------------
   Not a sample: every element whose role has a completion event in
   NAC.roles().click_events gets clicked, and the event its role
   declares has to arrive inside the protocol timeout. This is the
   mechanism the undeclared words broke. */
const driven = await page.evaluate(async () => {
  const out = [];
  const vocab = window.NAC.roles();
  const clickable = vocab.click_events || {};
  const els = [...document.querySelectorAll('[data-nac-id][data-nac-role]')];
  for (const el of els) {
    const role = el.getAttribute('data-nac-role');
    const id = el.getAttribute('data-nac-id');
    const events = clickable[role];
    if (!events || !events.length) { out.push({ id, role, skipped: 'no completion event' }); continue; }
    const seen = [];
    const listener = (ev) => seen.push(ev.type);
    events.forEach((n) => document.addEventListener(n, listener));
    let error = null;
    try {
      await window.NAC.click(id, { timeout: 2000 });
    } catch (e) { error = String((e && e.message) || e); }
    events.forEach((n) => document.removeEventListener(n, listener));
    out.push({ id, role, expected: events, seen, error });
  }
  return out;
});

const drivenReal = driven.filter((d) => !d.skipped);
check('there was something to drive: the fixture has clickable roles',
  drivenReal.length >= 3, JSON.stringify(driven.map((d) => d.role)));
for (const d of drivenReal) {
  check('clicking ' + d.id + ' (' + d.role + ') confirms with the event its role declares',
    !d.error && d.seen.length > 0 && d.seen.some((s) => d.expected.includes(s)),
    'expected one of ' + JSON.stringify(d.expected) + ', saw ' + JSON.stringify(d.seen)
      + (d.error ? ', error ' + d.error : ''));
}

/* ---- 6: what it refused to guess ---------------------------------- */
const refusals = await page.evaluate(() => window.__UNDERIVABLE__ || []);
check('an element whose role cannot be derived is REPORTED',
  refusals.length > 0, JSON.stringify(refusals));
check('and the report names the element and how to answer it',
  refusals.every((r) => r.slug && /data-nac-role/.test(r.hint || '')),
  JSON.stringify(refusals));
const plainEl = byProbe['plain'];
check('and it is still registered with its id, which does not depend on the vocabulary',
  plainEl && plainEl.nac_role === null,
  plainEl ? 'data-nac-role=' + plainEl.nac_role : 'the plain div was not registered at all');

/* ---- 7: the page itself ------------------------------------------- */
check('the page loaded with zero console errors', consoleErrors.length === 0,
  JSON.stringify(consoleErrors.slice(0, 3)));
check('and zero failed requests', failedRequests.length === 0,
  JSON.stringify(failedRequests.slice(0, 3)));

await browser.close();
served.server.close();

console.log('');
if (failures) {
  console.error('brownfield adoption FAILED: ' + failures + ' check(s).');
  process.exit(1);
}
console.log('brownfield adoption PASSED: ' + adopted.length + ' legacy elements adopted, '
  + withRole.length + ' with a declared role, ' + drivenReal.length + ' driven.');
