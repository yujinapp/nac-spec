#!/usr/bin/env node
/**
 * Layer 2 demo runner: V28-01 -- NAC.register_role end to end
 * (SPEC.md 1.4, v2.8.0). The receipt PND-132 was missing.
 *
 * WHY IT EXISTS. The v2.8 release declared 65 roles because 52 were in
 * use and declared nowhere, and the reason those 52 existed is that
 * adding a role used to mean editing the protocol: six layers, two of
 * them published, one in nine languages. register_role is the door
 * that opens instead. It shipped with 68 assertions over a stub DOM
 * and 13 red mutations -- and with no demo exercising it on a page,
 * which is the one thing a stub cannot do:
 *
 *   1. that `click()` on an element carrying a REGISTERED role waits
 *      for THAT role's completion event. The whole cost of the 52
 *      undeclared roles was this: an unknown role falls back to the
 *      `action` family, waits five seconds for an event the widget
 *      never sends, and reports that the WIDGET did not confirm.
 *   2. that the two declarations -- the runtime one and the
 *      nac3.roles.json the static validator reads -- agree, measured
 *      by running the validator over the demo directory.
 *   3. that the four refusals refuse in a browser: a canonical role,
 *      a declared alias, an illegal name, an event outside this
 *      protocol. And that a conflicting re-registration throws while
 *      an identical one is idempotent.
 *
 * It needs NO network: the widget is written by hand in
 * demos/v28-register-role/gantt-nac-plugin.js and the runtime is
 * served from this repository.
 *
 * Evidence: evidence/v28-register-role/<YYYY-MM-DD>/*.png + run-log.{json,txt}
 *
 * Exit codes:
 *   0 -- every assertion passed
 *   1 -- one or more assertions failed
 *   2 -- harness error (no browser, page never booted)
 */

import { chromium } from 'playwright';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import { extractRoles } from './spec-levels.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const RUN_DATE = new Date().toISOString().slice(0, 10);
const EVID_DIR = path.join(REPO_ROOT, 'evidence', 'v28-register-role', RUN_DATE);
const DEMO_DIR = path.join(REPO_ROOT, 'demos', 'v28-register-role');
const PORT = Number(process.env.PORT || 8873);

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

/* The static half, run as the adopter runs it: the built CLI over the
   demo directory. Not a library call -- the artefact. */
function validate(dir, extraArgs) {
  const cli = path.join(REPO_ROOT, 'runtime', 'dist', 'cli.js');
  const r = spawnSync(process.execPath, [cli, 'validate', dir, '--json'].concat(extraArgs || []),
    { encoding: 'utf8', timeout: 60000 });
  let parsed = null;
  try { parsed = JSON.parse(r.stdout); } catch (_) { parsed = null; }
  return { code: r.status, json: parsed, out: (r.stdout || '') + (r.stderr || '') };
}

async function main() {
  log('V28-01 Layer 2 demo runner -- SPEC 1.4, a page declaring its own role');
  log('  repo root  ', REPO_ROOT);
  log('  evidence   ', EVID_DIR);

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

  const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

  const DEMO_URL = BASE + '/demos/v28-register-role/index.html';
  await page.goto(DEMO_URL, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction(() => window.__demo_refusals_done === true, { timeout: 15000 });
  } catch {
    log('CRITICAL: the demo never finished booting.');
    await page.screenshot({ path: path.join(EVID_DIR, '00-boot-failed.png') });
    await browser.close(); server.close();
    process.exit(2);
  }

  const rt = await page.evaluate(() => ({ v: window.NAC.version, s: window.NAC.spec_version }));
  const [maj, min] = String(rt.v || '').split('.').map(Number);
  assert('the page runs a runtime with the role registry (>= 2.8)',
    maj === 2 && min >= 8, rt);
  await page.screenshot({ path: path.join(EVID_DIR, '01-initial.png') });

  /* ============ E-1 -- the vocabulary, with provenance ============ */

  const vocab = await page.evaluate(() => {
    const v = window.NAC.roles();
    return {
      spec_version: v.spec_version,
      canonical: v.canonical.length,
      aliases: Object.keys(v.aliases).length,
      registered: v.registered,
      gantt_events: v.click_events['gantt-bar'] || null,
      canonical_click_events: Object.keys(v.click_events).length,
      canonical_has_gantt: v.canonical.indexOf('gantt-bar') >= 0,
      registration: window.__demo.registration,
      reregistration: window.__demo.reregistration,
    };
  });
  assert('the registration answered ok and said it was new',
    vocab.registration && vocab.registration.ok === true && vocab.registration.already === false,
    vocab.registration);
  assert('an identical re-registration is idempotent, not a failure',
    vocab.reregistration && vocab.reregistration.ok === true
      && vocab.reregistration.already === true,
    vocab.reregistration);
  assert('NAC.roles() reports the role with its provenance: registered, not canonical',
    vocab.registered.length === 1 && vocab.registered[0].role === 'gantt-bar'
      && vocab.registered[0].source === 'registered' && vocab.canonical_has_gantt === false,
    { registered: vocab.registered, canonical_has_gantt: vocab.canonical_has_gantt });
  /* READ, not typed: the count moved from 65 to 70 with v2.9.0 and this
     assertion went red over a correct tree. What it is really for is
     that register_role does NOT grow the closed set, so the expected
     number comes from the normative table itself -- the same source
     scripts/check-role-registries.mjs reads. */
  const specRoleCount = extractRoles(
    fs.readFileSync(path.join(REPO_ROOT, 'SPEC.md'), 'utf8')).length;
  assert('and the closed vocabulary is untouched: ' + specRoleCount
    + ' canonical roles (read from the SPEC.md section 1 table), 7 aliases',
    vocab.canonical === specRoleCount && vocab.aliases === 7,
    Object.assign({ expected_canonical: specRoleCount }, vocab));
  /* WHERE an agent reads the events of a registered role, measured
     rather than assumed: they travel on the registry entry, and
     roles().click_events carries the CANONICAL half only. That split
     is deliberate -- introspection can always say which half of the
     vocabulary a word came from -- and it is written down here
     because the first version of this assertion looked in the wrong
     place and the demo told it so. */
  assert('the completion events of the registered role are published on its entry',
    Array.isArray(vocab.registered[0] && vocab.registered[0].events)
      && vocab.registered[0].events.indexOf('nac:gantt:bar_moved') >= 0,
    vocab.registered[0]);
  assert('and click_events keeps carrying the canonical half only, so provenance is readable',
    vocab.gantt_events === null && vocab.canonical_click_events > 0,
    { gantt: vocab.gantt_events, canonical_families: vocab.canonical_click_events });
  assert('describes() travels with it, so an agent can read what the role IS',
    typeof vocab.registered[0].describes === 'string'
      && vocab.registered[0].describes.length > 10,
    vocab.registered[0]);

  /* ============ E-2 -- the manifest validator accepts it ============ */

  const manifest = await page.evaluate(() => {
    const m = window.NAC.manifest('gantt');
    return {
      found: !!m,
      roles: (m && m.elements || []).map((e) => e.role),
      ids: (m && m.elements || []).map((e) => e.id),
      global: window.NAC.validate_global ? window.NAC.validate_global() : null,
    };
  });
  assert('a manifest declaring the registered role REGISTERS instead of being refused',
    manifest.found && manifest.roles.length === 3
      && manifest.roles.every((r) => r === 'gantt-bar'), manifest);
  assert('and validate_global() reports no error about the unknown role it used to',
    manifest.global && (manifest.global.errors || []).every(
      (e) => !/role/i.test(JSON.stringify(e))),
    manifest.global && (manifest.global.errors || []).slice(0, 3));

  /* ============ E-3 -- click() waits for THIS role's event ============
     The point of the whole item. An unknown role falls back to the
     action family, waits five seconds for nac:action:succeeded and
     blames the widget. */
  const driven = await page.evaluate(async () => {
    /* STRICT_VERSIONING is on by default since 2.4, so a mutating
       verb needs an expectation. Passing it is what an agent that
       read the manifest does -- turning strict off would have been
       the easy way and would have made this demo exercise less of
       the protocol than it claims. */
    const pv = (window.NAC.describe().plugins || [])
      .filter((p) => p.plugin === 'gantt')[0];
    window.__demo.plugin_version = pv && pv.plugin_version;
    const before = window.__demo.startOf('build');
    const seen = [];
    const rec = (e) => seen.push(e.type);
    document.addEventListener('nac:gantt:bar_moved', rec);
    const t0 = Date.now();
    let error = null;
    try {
      await window.NAC.click('gantt.bar.build',
        { timeout: 2500, expected_plugin_version: pv && pv.plugin_version });
    }
    catch (e) { error = (e && e.code) + ': ' + (e && e.message); }
    const ms = Date.now() - t0;
    document.removeEventListener('nac:gantt:bar_moved', rec);
    return { before, after: window.__demo.startOf('build'), seen, ms, error };
  });
  assert('click() on an element with a registered role resolves',
    !driven.error, driven);
  assert('and it resolved on THIS role completion event',
    driven.seen.indexOf('nac:gantt:bar_moved') >= 0, driven.seen);
  assert('fast, not after the action-family timeout: the fallback is gone',
    driven.ms < 1500, driven.ms + ' ms');
  assert('and the APPLICATION state really changed -- the bar moved one day',
    driven.after === driven.before + 1, driven);
  await page.screenshot({ path: path.join(EVID_DIR, '02-after-click.png') });

  /* Every element carrying the registered role, driven one by one:
     three bars, three confirmations, three state changes. A sample of
     one is not a receipt that a vocabulary works. */
  const all = await page.evaluate(async () => {
    const out = [];
    for (const slug of ['design', 'build', 'ship']) {
      const id = 'gantt.bar.' + slug;
      const before = window.__demo.startOf(slug);
      const seen = [];
      const rec = () => seen.push(1);
      document.addEventListener('nac:gantt:bar_moved', rec);
      let error = null;
      try {
        await window.NAC.click(id,
          { timeout: 2500, expected_plugin_version: window.__demo.plugin_version });
      } catch (e) { error = String(e && e.code); }
      document.removeEventListener('nac:gantt:bar_moved', rec);
      out.push({ id, before, after: window.__demo.startOf(slug), confirmed: seen.length, error });
    }
    return out;
  });
  for (const r of all) {
    assert('driving ' + r.id + ' confirms and moves it',
      !r.error && r.confirmed > 0 && r.after === r.before + 1, r);
  }

  /* ============ E-4 -- what it refuses, in a browser ============ */

  const refused = await page.evaluate(() => {
    const out = {};
    const tryIt = (name, spec) => {
      try { window.NAC.register_role(name, spec); return { threw: false }; }
      catch (e) { return { threw: true, code: e.code, message: String(e.message || '') }; }
    };
    out.canonical = tryIt('action', { events: ['nac:x:y'] });
    out.alias = tryIt('panel', { events: ['nac:x:y'] });
    out.illegal = tryIt('Gantt Bar', { events: ['nac:x:y'] });
    out.foreign_event = tryIt('whatever-widget', { events: ['moved'] });
    out.conflict = tryIt('gantt-bar', { events: ['nac:gantt:something_else'] });
    return out;
  });
  assert('a canonical role cannot be redefined',
    refused.canonical.threw && refused.canonical.code === 'role_is_canonical', refused.canonical);
  assert('a declared alias cannot be redefined either',
    refused.alias.threw && refused.alias.code === 'role_is_alias', refused.alias);
  assert('an illegal role name is refused',
    refused.illegal.threw && refused.illegal.code === 'invalid_role', refused.illegal);
  assert('a completion event outside this protocol is refused',
    refused.foreign_event.threw && refused.foreign_event.code === 'invalid_role',
    refused.foreign_event);
  assert('a SECOND definition of one role is refused',
    refused.conflict.threw && refused.conflict.code === 'role_conflict', refused.conflict);
  assert('and the refusals name the specification section',
    /1\.4|1\.5|section 1/.test(refused.canonical.message + refused.alias.message),
    [refused.canonical.message.slice(0, 60), refused.alias.message.slice(0, 60)]);

  /* The role survived every refusal: a rejected registration must not
     damage the one that worked. */
  const after = await page.evaluate(() => window.NAC.roles().registered.map((r) => r.role));
  assert('the registered role is intact after five refusals',
    after.length === 1 && after[0] === 'gantt-bar', after);

  /* ============ E-5 -- the two declarations agree ============
     The static half, run through the built CLI over the demo
     directory. This is the half a stub DOM cannot reach. */
  const lint = validate(DEMO_DIR);
  assert('the static validator reads the demo directory',
    lint.json && lint.json.files_read >= 1, lint.json ? lint.json.files_read : lint.out.slice(0, 200));
  assert('and reports NO role_registration_undeclared: the two declarations agree',
    lint.json && !lint.json.findings.some((f) => f.code === 'role_registration_undeclared'),
    lint.json && lint.json.findings.map((f) => f.code));
  assert('nor dom_role_unknown for the registered role',
    lint.json && !lint.json.findings.some((f) => f.code === 'dom_role_unknown'
      && /gantt-bar/.test(f.message)),
    lint.json && lint.json.findings.filter((f) => f.code === 'dom_role_unknown')
      .map((f) => f.message.slice(0, 80)));
  assert('and nothing in the demo fails the default severity',
    lint.json && lint.json.failing === 0,
    lint.json && lint.json.findings.filter((f) => f.severity === 'error'));

  /* And the OTHER direction, measured rather than asserted: take the
     JSON away and the lint has to refuse. That is what makes the pass
     above mean something. */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nac3-v28-'));
  for (const f of fs.readdirSync(DEMO_DIR)) {
    if (f === 'nac3.roles.json') continue;
    fs.copyFileSync(path.join(DEMO_DIR, f), path.join(tmp, f));
  }
  const without = validate(tmp);
  fs.rmSync(tmp, { recursive: true, force: true });
  assert('without nac3.roles.json the validator REFUSES the same page',
    without.code !== 0
      && without.json.findings.some((f) => f.code === 'role_registration_undeclared'
        && f.severity === 'error'),
    without.json ? without.json.findings.map((f) => f.code) : without.out.slice(0, 200));
  assert('and it says where it looked for the declaration',
    without.json && without.json.findings.some((f) =>
      f.code === 'role_registration_undeclared' && /beside it/.test(f.message)),
    without.json && without.json.findings
      .filter((f) => f.code === 'role_registration_undeclared')
      .map((f) => f.message.slice(0, 90)));

  /* The parent-directory case, which is how this defect was found:
     linting demos/ must read the registry beside the page. */
  const fromParent = validate(path.join(REPO_ROOT, 'demos'));
  assert('linting the PARENT directory still reads the registry beside the page',
    fromParent.json && !fromParent.json.findings.some(
      (f) => f.code === 'role_registration_undeclared'),
    fromParent.json && fromParent.json.findings
      .filter((f) => f.code === 'role_registration_undeclared').map((f) => f.file));

  assert('zero console errors across the whole run',
    consoleErrors.length === 0, consoleErrors.slice(0, 3));
  await page.screenshot({ path: path.join(EVID_DIR, '03-final.png') });

  /* ---------- receipt ---------- */
  const summary = {
    demo: 'V28-01 register_role (SPEC 1.4)',
    run_at: new Date().toISOString(),
    runtime: rt,
    url: DEMO_URL,
    vocabulary: { canonical: vocab.canonical, aliases: vocab.aliases,
                  registered: vocab.registered.map((r) => r.role) },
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
