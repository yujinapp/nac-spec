#!/usr/bin/env node
/* run-all-demos.mjs -- the enumerator PROJECT.md 3.1 has named since
   May and that did not exist until 2026-11-27. (Discrepancy D-07)

   WHAT THIS IS AND IS NOT. It is NOT a new gate: the release chain
   runs the demo runners it needs, one named step each, and a single
   enumerator inside the chain would hide WHICH demo broke behind one
   red step. What this is, is the answer to a question nobody could
   answer in one command -- "are the thirteen layer-2 receipts still
   green?" -- which is the question PND-124 was: the only receipt for
   section 15 against a real application had been giving 33 of 37 for
   days and nothing said so, because a demo outside the chain is a
   receipt nobody runs.

   WHY IT ENUMERATES INSTEAD OF HARD-CODING. The list is derived from
   scripts/run-demo-*.mjs on disk, so a demo runner that lands is
   picked up without touching this file. The same reasoning as the
   demo shop window gate (PND-143): the disk is the producer.

   WHAT IT DECLARES RATHER THAN HIDES. For each runner it says whether
   the release chain already runs it. Those are the ones a push cannot
   break. The rest are dated evidence per block -- true, and worth
   knowing which is which, which is exactly what D-07 was about.

   Layer 3 (`--pilot`) drives the same demos with a real agent and
   costs money per run, so it is never part of a push. It is here so
   that the layer exists as a command and not only as a paragraph.

   Usage:
     node scripts/run-all-demos.mjs            run the 13 layer-2 runners
     node scripts/run-all-demos.mjs --list     enumerate, run nothing
     node scripts/run-all-demos.mjs --pilot    run the layer-3 runners
     node scripts/run-all-demos.mjs --only=v27 substring filter

   ASCII only.                                                      */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/* ---- the static server the OLDER runners expect ------------------
   Measured on the first real run of this enumerator (2026-11-27):
   eight of the thirteen runners -- the whole v24 / v25 family --
   refused with ERR_CONNECTION_REFUSED on http://localhost:8855 and
   printed "hint: run python -m http.server 8855". They expect a
   server somebody else started; the v26 / v27 / v28 runners start
   their own. So eight receipts could not be re-run without a manual
   step nobody documented in the chain, which is most of why nobody
   re-ran them.

   The fix belongs HERE and not in the eight: they are published
   receipts and rewriting them to serve themselves is a change to
   eight files to fix one missing precondition. This starts a server
   only if nothing is already listening, and closes it at the end --
   if the owner already has `npm run serve` up, nothing changes. */
const PORT = Number(process.env.NAC_DEMO_PORT || 8855);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.map': 'application/json',
};

function portInUse(port) {
  return new Promise((resolve) => {
    const s = net.createConnection({ host: 'localhost', port });
    s.on('connect', () => { s.destroy(); resolve(true); });
    s.on('error', () => resolve(false));
    setTimeout(() => { s.destroy(); resolve(false); }, 800);
  });
}

async function ensureServer() {
  if (await portInUse(PORT)) return { started: false, close: () => {} };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    let file = path.join(ROOT, rel);
    try {
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    } catch { /* reported as 404 below */ }
    if (!file.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('not found: ' + rel); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    });
  });
  /* No host on purpose: Windows resolves localhost to ::1 FIRST, and a
     server bound to 127.0.0.1 only answers a client that asked for IPv4.
     Measured 2026-11-27: the eight runners kept reporting
     ERR_CONNECTION_REFUSED against a server that was up and serving.
     Dual-stack, or from the browser's side it is not listening. */
  await new Promise((r) => server.listen(PORT, r));
  return { started: true, close: () => server.close() };
}

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const only = (argv.find((a) => a.startsWith('--only=')) || '').slice(7);

const LAYER = has('--pilot') ? 3 : 2;
const PREFIX = LAYER === 3 ? 'run-pilot-' : 'run-demo-';

const runners = fs.readdirSync(path.join(ROOT, 'scripts'))
  .filter((f) => f.startsWith(PREFIX) && f.endsWith('.mjs'))
  .filter((f) => !only || f.includes(only))
  .sort();

/* The chain is read, not remembered: whether a runner is gated is a
   fact about package.json, and a hand-kept copy here would be the
   kind of second list this project keeps finding. */
let chain = '';
try {
  chain = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts['check:release'] || '';
} catch { /* reported below as unknown */ }
const gated = (f) => chain.includes('scripts/' + f);

console.log('');
console.log('Layer ' + LAYER + ' receipts -- ' + runners.length + ' runner(s) under scripts/' + PREFIX + '*.mjs');
if (!chain) console.log('  (could not read check:release, so "in chain" is unknown below)');
console.log('');

if (runners.length === 0) {
  console.log('  no runner matched' + (only ? ' --only=' + only : '') + '.');
  console.log('');
  console.log('Nothing was run, so nothing is claimed.');
  process.exit(1);
}

if (has('--list')) {
  for (const f of runners) {
    console.log('  ' + (gated(f) ? '[in chain]  ' : '[dated   ]  ') + f);
  }
  console.log('');
  console.log(runners.filter(gated).length + ' of ' + runners.length
              + ' run on every push; the rest are dated evidence per block.');
  process.exit(0);
}

if (LAYER === 3) {
  console.log('  Layer 3 drives the demos with a REAL agent: it needs a provider key and');
  console.log('  spends money per run. That is why it is not part of a push. If a runner');
  console.log('  refuses below for want of a key, that is the runner being honest.');
  console.log('');
}

const served = await ensureServer();
console.log('  static server on :' + PORT + ': '
  + (served.started ? 'started by this runner' : 'already listening, left alone'));
console.log('');

/* spawn and AWAIT, never spawnSync: the static server above lives in
   THIS process, and spawnSync blocks this event loop -- so the server
   would accept no connection while a runner was running and every
   page would time out waiting for a file that was sitting right
   there. Measured the hard way on 2026-11-27. */
function runOne(file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', file)], { cwd: ROOT });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code, out }));
  });
}

const results = [];
for (const f of runners) {
  const started = Date.now();
  const r = await runOne(f);
  const out = r.out;
  /* The assertion count each runner prints on its last meaningful
     line: "V26-01 DEMO PASS (38/38 assertions)". Kept verbatim when
     present -- a summary that paraphrases a receipt is not one. */
  const lines = out.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const verdict = [...lines].reverse().find((l) => /\(\d+\/\d+/.test(l) || /\bPASS\b|\bFAIL\b/.test(l)) || '(no verdict line)';
  results.push({ f, code: r.code, ms: Date.now() - started, verdict, out });
  console.log('  ' + (r.code === 0 ? 'ok   ' : 'FAIL ') + f.padEnd(42)
              + String((Date.now() - started) / 1000).slice(0, 5) + 's  ' + verdict.slice(0, 80));
}

served.close();

const bad = results.filter((r) => r.code !== 0);
console.log('');
if (bad.length) {
  for (const b of bad) {
    console.log('---- ' + b.f + ' (exit ' + b.code + ') ----');
    console.log(b.out.trim().split('\n').slice(-25).join('\n'));
    console.log('');
  }
  console.log('Layer ' + LAYER + ': ' + (results.length - bad.length) + ' of ' + results.length
              + ' green. ' + bad.length + ' runner(s) failed, named above.');
  process.exit(1);
}
console.log('Layer ' + LAYER + ': ' + results.length + ' of ' + results.length + ' green ('
            + results.filter((r) => gated(r.f)).length + ' of them also run on every push).');
