#!/usr/bin/env node
/* =====================================================================
   probe-htaccess-redirect.mjs -- run the project's own .htaccess
   through a real Apache and ask it what it answers.

   WHY THIS EXISTS. .htaccess is the one file in this tree that can take
   the whole site down on its own: a syntax error there is a 500 for
   every URL under the mount, and there is no test environment to catch
   it (production is the only destination, owner decision). Until
   2026-11-25 nothing in this repository had ever read it except a
   human. That mattered the day owner decision D-24 added a rewrite to
   it: 62 de-published documents plus 123 pilot captures now answer a
   301 to the landing instead of a 404, and "I believe Apache parses
   this" is not a receipt.

   WHAT IT DOES. Copies the real .htaccess into a throwaway tree that
   mimics the mount (a landing page, one public document, one
   translated public document), serves it with the official httpd:2.4
   image with AllowOverride All and mod_rewrite on, and asserts ten
   requests: what must still be served, what must redirect, and --the
   one that matters most-- that a missing file OUTSIDE the rule still
   404s instead of being swallowed by it.

   NOT IN THE CHAIN, and that is a declaration. It needs a container
   runtime, and `check:release` is what a developer runs before a push
   on a machine where Docker may well be stopped. Run it by hand
   (`npm run probe:htaccess`) whenever .htaccess changes. If it ever
   earns a place in CI, the runner has Docker and the step is this same
   command.

   Usage:  node scripts/probe-htaccess-redirect.mjs
   Exit:   0 every probe answered as declared, 1 one did not,
           2 no container runtime (skipped, and it says so)
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 18080;
const NAME = 'nac-htaccess-probe';
const STAGE = path.join(ROOT, '_htaccess_probe');

/* path, expected status, expected Location (null = none) */
const PROBES = [
  ['/nac-spec/', 200, null, 'the landing'],
  ['/nac-spec/index.html', 200, null, 'the landing by name'],
  ['/nac-spec/docs/ACCESSIBILITY.md', 200, null, 'a public document'],
  ['/nac-spec/i18n/es/docs/ACCESSIBILITY.md', 200, null, 'a public document, translated'],
  ['/nac-spec/docs/ELIGIBILITY.md', 301, '/nac-spec/', 'a de-published document'],
  ['/nac-spec/docs/DECISIONS.md', 301, '/nac-spec/', 'the owner decision log'],
  ['/nac-spec/docs/internal/whatever.md', 301, '/nac-spec/', 'the internal directory'],
  ['/nac-spec/i18n/es/docs/HUMAN_OK_CHECKLIST.md', 301, '/nac-spec/', 'a de-published translation'],
  ['/nac-spec/evidence/v24-01/x.png', 301, '/nac-spec/', 'a pilot capture'],
  ['/nac-spec/SPEC.md', 404, null, 'a missing file OUTSIDE the rule -- must NOT be swallowed'],
];

function sh(cmd) { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }

function haveDocker() {
  try { sh('docker info'); return true; } catch { return false; }
}

function buildStage() {
  fs.rmSync(STAGE, { recursive: true, force: true });
  const mount = path.join(STAGE, 'nac-spec');
  fs.mkdirSync(path.join(mount, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(mount, 'i18n', 'es', 'docs'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, '.htaccess'), path.join(mount, '.htaccess'));
  fs.writeFileSync(path.join(mount, 'index.html'), '<!doctype html><title>landing</title>\n');
  fs.copyFileSync(path.join(ROOT, 'docs', 'ACCESSIBILITY.md'),
    path.join(mount, 'docs', 'ACCESSIBILITY.md'));
  fs.copyFileSync(path.join(ROOT, 'i18n', 'es', 'docs', 'ACCESSIBILITY.md'),
    path.join(mount, 'i18n', 'es', 'docs', 'ACCESSIBILITY.md'));
}

async function head(url) {
  const res = await fetch(url, { redirect: 'manual' });
  return { status: res.status, location: res.headers.get('location') };
}

async function waitReady() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await head('http://localhost:' + PORT + '/nac-spec/');
      if (r.status === 200) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function main() {
  if (!haveDocker()) {
    console.log('htaccess probe -- SKIPPED: no container runtime answering `docker info`.');
    console.log('  This probe needs one. Start it and run `npm run probe:htaccess` again.');
    return 2;
  }
  buildStage();
  try { sh('docker rm -f ' + NAME); } catch { /* not running */ }

  const init = "sed -i 's|^#LoadModule rewrite_module|LoadModule rewrite_module|;"
    + " s|^#LoadModule headers_module|LoadModule headers_module|;"
    + " s|AllowOverride None|AllowOverride All|' conf/httpd.conf && httpd -t && httpd-foreground";
  execFileSync('docker', ['run', '--rm', '-d', '--name', NAME, '-p', PORT + ':80',
    '-v', STAGE.replace(/\\/g, '/') + ':/usr/local/apache2/htdocs',
    'httpd:2.4', 'sh', '-c', init], { stdio: ['ignore', 'pipe', 'pipe'] });

  let failures = 0;
  try {
    if (!await waitReady()) {
      console.log('htaccess probe -- Apache never came up. Its own log:');
      console.log(sh('docker logs ' + NAME));
      return 1;
    }
    console.log('htaccess probe -- real Apache, the tree\'s own .htaccess, '
      + PROBES.length + ' request(s)');
    for (const [p, wantStatus, wantLoc, why] of PROBES) {
      const { status, location } = await head('http://localhost:' + PORT + p);
      const locPath = location ? location.replace(/^https?:\/\/[^/]+/, '') : null;
      const ok = status === wantStatus && (wantLoc === null ? !locPath : locPath === wantLoc);
      if (!ok) failures++;
      console.log('  ' + (ok ? 'ok  ' : 'FAIL') + ' ' + String(status)
        + (locPath ? ' -> ' + locPath : '').padEnd(14)
        + '  ' + p + '  (' + why + ')');
      if (!ok) {
        console.log('       expected ' + wantStatus + (wantLoc ? ' -> ' + wantLoc : ' with no Location'));
      }
    }
  } finally {
    try { sh('docker rm -f ' + NAME); } catch { /* already gone */ }
    fs.rmSync(STAGE, { recursive: true, force: true });
  }

  if (failures === 0) {
    console.log('  Apache answers what .htaccess declares');
    return 0;
  }
  console.log('\nhtaccess probe FAILED: ' + failures + ' request(s) answered otherwise.');
  return 1;
}

process.exit(await main());
