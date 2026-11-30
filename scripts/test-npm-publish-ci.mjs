#!/usr/bin/env node
/* =====================================================================
   test-npm-publish-ci.mjs -- the red of the publisher.

   WHY THIS EXISTS. PND-067 criterion 1 (owner decision D-32,
   2026-11-27) moved the publication into CI, and a publication is the
   one act in this project that cannot be undone: npm never lets a
   version be republished. So the program that decides WHETHER to
   publish is exactly the kind that must be seen refusing before it is
   trusted -- and every case below asserts a refusal, except the two
   that assert the opposite mistake: being red on an ordinary push.

   Every case runs against a LOCAL registry served from this file. No
   case can reach registry.npmjs.org, and no case publishes anything:
   the happy path stops at --dry-run, which decides and then says what
   it would have run.

   Usage:  node scripts/test-npm-publish-ci.mjs
   Exit:   0 all assertions hold, 1 one does not
   ===================================================================== */

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts', 'npm-publish-if-new.mjs');
const pkg = JSON.parse(readFileSync(join(ROOT, 'runtime', 'package.json'), 'utf8'));
const NAME = pkg.name;
const VERSION = pkg.version;

let passed = 0;
const failures = [];
function check(label, cond, detail) {
  if (cond) { passed += 1; return; }
  failures.push(label + (detail ? '\n      ' + detail : ''));
}

/* A packument with exactly the versions a case wants the registry to
   know about. 404 when the list is null -- the first-publication
   state, which this program must NOT read as an error. */
function serve(versionList) {
  return new Promise((resolve) => {
    const srv = createServer((req, res) => {
      if (versionList === null) {
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end('{"error":"Not found"}');
        return;
      }
      const versions = {};
      for (const v of versionList) versions[v] = { name: NAME, version: v };
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ name: NAME, versions }));
    });
    srv.listen(0, '127.0.0.1', () => resolve({
      srv,
      base: 'http://127.0.0.1:' + srv.address().port,
      close: () => new Promise((r) => srv.close(r)),
    }));
  });
}

/* ASYNCHRONOUS on purpose, and this is the second time this project
   pays for it: with spawnSync the parent's event loop is blocked while
   the child runs, so the local registry above can never answer and the
   case hangs until a timeout. The npm publication gate hit exactly
   this in October (PND-067, first defect) and the note is repeated here
   rather than referenced, because the next person writing a case with
   a server in the parent will read THIS file. */
function run(args, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SCRIPT].concat(args), {
      cwd: ROOT,
      env: Object.assign({}, process.env, { NODE_AUTH_TOKEN: '', NPM_TOKEN: '' }, env || {}),
    });
    let out = '';
    child.stdout.on('data', (b) => { out += b.toString('utf8'); });
    child.stderr.on('data', (b) => { out += b.toString('utf8'); });
    child.on('close', (code) => resolve({ code, out }));
  });
}

/* ---- 1. the ordinary push: the version is already out ------------- */
{
  const reg = await serve([VERSION, '2.8.0']);
  const r = await run(['--registry', reg.base]);
  await reg.close();
  check('1a a published version is not an error', r.code === 0, 'exit ' + r.code + '\n' + r.out.slice(0, 500));
  check('1b and it says so', /already on the registry/.test(r.out), r.out.slice(0, 400));
  check('1c and it did not run npm', !/RUN  npm publish/.test(r.out));
}

/* ---- 2. the first publication ever -------------------------------- */
{
  const reg = await serve(null);
  const r = await run(['--registry', reg.base, '--dry-run']);
  await reg.close();
  check('2a a 404 packument is the first-publication state, not a failure',
    r.code === 0, 'exit ' + r.code + '\n' + r.out.slice(0, 500));
  check('2b it names that state', /does not know .* yet/.test(r.out), r.out.slice(0, 400));
  check('2c and would publish', /would publish/.test(r.out), r.out.slice(0, 400));
}

/* ---- 3. a version to publish, everything in place ---------------- */
{
  const reg = await serve(['2.8.0']);
  const r = await run(['--registry', reg.base, '--dry-run']);
  await reg.close();
  check('3a it decides to publish a version the registry lacks', r.code === 0,
    'exit ' + r.code + '\n' + r.out.slice(0, 600));
  check('3b it resolved the release commit as the witness',
    /witness     [0-9a-f]{7} "release\(/.test(r.out), r.out.slice(0, 600));
  check('3c the dry run published nothing',
    /nothing was published/.test(r.out) && !/^PUBLISHED/m.test(r.out), r.out.slice(0, 600));
}

/* ---- 4. the registry is AHEAD of the tree ------------------------- */
{
  const reg = await serve(['2.8.0', '2.99.0']);
  const r = await run(['--registry', reg.base, '--dry-run']);
  await reg.close();
  check('4a a registry ahead of the tree is a refusal', r.code === 1, 'exit ' + r.code);
  check('4b it names the version it found', /2\.99\.0/.test(r.out), r.out.slice(0, 500));
  check('4c and says it is not a script call', /not a script call/.test(r.out), r.out.slice(0, 500));
}

/* ---- 5. a registry that cannot be asked --------------------------- */
{
  /* A port nobody listens on. The one answer that must never come back
     is "not published yet": that is how a second copy gets published. */
  const r = await run(['--registry', 'http://127.0.0.1:9', '--dry-run']);
  check('5a an unreachable registry is a refusal', r.code === 1, 'exit ' + r.code);
  check('5b it is reported as unreachable, never as "not published"',
    /could not reach the registry/.test(r.out) && !/would publish/.test(r.out), r.out.slice(0, 500));
}

/* ---- 6. no release commit (the shallow-clone case) ---------------- */
{
  const empty = mkdtempSync(join(tmpdir(), 'nac3-nogit-'));
  const reg = await serve(['2.8.0']);
  /* GIT_DIR at something that is not a repository makes `git log` fail,
     which is exactly what a shallow checkout does to the witness
     search -- the real cause this refusal exists for. */
  const r = await run(['--registry', reg.base, '--dry-run'], { GIT_DIR: empty, GIT_CEILING_DIRECTORIES: empty });
  await reg.close();
  rmSync(empty, { recursive: true, force: true });
  check('6a with no release commit it refuses', r.code === 1, 'exit ' + r.code + '\n' + r.out.slice(0, 400));
  check('6b it names the subject it looked for',
    r.out.indexOf('release(' + VERSION + ')') >= 0, r.out.slice(0, 500));
  check('6c and says why it matters: the gate could not verify the result',
    /no gate can\s*\n?\s*verify|verify-npm-publication/.test(r.out), r.out.slice(0, 600));
}

/* ---- 7. no credential: say which secret ---------------------------- */
{
  const reg = await serve(['2.8.0']);
  const r = await run(['--registry', reg.base]);
  await reg.close();
  check('7a without a token it refuses', r.code === 1, 'exit ' + r.code);
  check('7b and names the secret', /NPM_TOKEN/.test(r.out), r.out.slice(0, 500));
  check('7c with the command that sets it', /gh secret set NPM_TOKEN/.test(r.out), r.out.slice(0, 500));
  check('7d and it never got to npm', !/RUN  npm publish/.test(r.out));
}

/* ---- 8. the token is never printed -------------------------------- */
{
  const reg = await serve(['2.8.0']);
  const secret = 'npm_SECRETVALUE_that_must_never_be_echoed';
  const r = await run(['--registry', reg.base, '--dry-run'], { NODE_AUTH_TOKEN: secret });
  await reg.close();
  check('8a the credential is reported as present', /credential  present/.test(r.out), r.out.slice(0, 500));
  check('8b and its value is nowhere in the output', r.out.indexOf(secret) < 0,
    'the token leaked into the log');
}

/* ---- 9. npm really STARTS ----------------------------------------- */
{
  /* The eight cases above all stop before the spawn, and that is how a
     publisher that could not run npm at all stayed green for three days
     (PND-184, 2026-11-30): on Windows it spawned the .cmd shim without a
     shell, node refused it with EINVAL since 20.12, and the program
     reported "exited null" -- a sentence that sends the reader to an npm
     output that never existed.

     So this case lets the program reach the spawn, with a SHIM named npm
     first on PATH. Nothing is published: the shim prints a marker and
     exits 0. What is asserted is that the real spawn line of the real
     program ran a real executable -- on this platform, whichever it is. */
  const bin = mkdtempSync(join(tmpdir(), 'nac3-npmshim-'));
  const win = process.platform === 'win32';
  if (win) {
    writeFileSync(join(bin, 'npm.cmd'), '@echo off\r\necho SHIM_NPM_RAN %*\r\nexit /b 0\r\n');
  } else {
    writeFileSync(join(bin, 'npm'), '#!/bin/sh\necho "SHIM_NPM_RAN $@"\nexit 0\n', { mode: 0o755 });
  }
  /* Windows spells it Path and node keeps the spelling it found; setting
     PATH as well would leave the child with two of them. Reuse the key. */
  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const reg = await serve(['2.8.0']);
  const env = { NODE_AUTH_TOKEN: 'npm_shimtoken_not_a_real_credential' };
  env[pathKey] = bin + (process.platform === 'win32' ? ';' : ':') + process.env[pathKey];
  const r = await run(['--registry', reg.base], env);
  await reg.close();
  rmSync(bin, { recursive: true, force: true });
  check('9a npm is actually started -- the spawn line runs an executable',
    /SHIM_NPM_RAN/.test(r.out), 'exit ' + r.code + '\n' + r.out.slice(-800));
  check('9b and it never reports a spawn that failed as an exit status',
    !/exited null/.test(r.out) && !/EINVAL/.test(r.out), r.out.slice(-800));
  check('9c the arguments reach it, registry included',
    /SHIM_NPM_RAN[^\n]*publish[^\n]*--registry/.test(r.out), r.out.slice(-800));
  check('9d and the program reports the publication it just made',
    r.code === 0 && /^PUBLISHED/m.test(r.out), 'exit ' + r.code + '\n' + r.out.slice(-800));
}

/* ---- 10. a registry that would become a command ------------------- */
{
  /* The shell of case 9 is the reason this refusal exists: a shell joins
     arguments with spaces and quotes none of them, and the registry is
     the one argument this program does not write itself. */
  const r = await run(['--registry', 'http://127.0.0.1:1 & calc.exe', '--dry-run']);
  check('10a a registry carrying a shell metacharacter is a refusal', r.code === 1, 'exit ' + r.code);
  check('10b it is named as not a plain URL, and nothing was published',
    /not a plain http\(s\) URL/.test(r.out) && !/would publish/.test(r.out), r.out.slice(0, 600));
  const ok = await run(['--registry', 'http://127.0.0.1:9/', '--dry-run']);
  check('10c and an ordinary URL still passes that guard',
    !/not a plain http\(s\) URL/.test(ok.out), ok.out.slice(0, 400));
}

/* ---- 11. npm cannot be run at all -------------------------------- */
{
  /* The other half of PND-184: a spawn that never happened used to be
     reported as "npm publish exited null", which reads as a refusal BY
     npm and sends the reader to an output that does not exist. Forced
     here by taking away everything the spawn needs -- PATH, and on
     Forced by putting a shim named npm first on PATH that exists and
     cannot be executed: the spawn fails with EACCES before npm runs.
     PATH itself stays otherwise intact, because the witness step above
     runs git through it and emptying it refuses three steps earlier --
     measured while writing this case.

     ONLY ON POSIX, and the limit is declared rather than worked around.
     On Windows the spawn goes through a shell, and a shell that cannot
     find or run npm reports it as ITS OWN exit status, not as a spawn
     error -- so the branch below cannot be reached from there without
     breaking the shell itself, which on this machine made node fall
     back to cmd.exe and run a real publish (two minutes, and the wrong
     thing measured). The CI chain runs on ubuntu, so the branch is
     covered there on every push; on Windows it is not, and that is
     printed below instead of being quietly skipped. */
  if (process.platform === 'win32') {
    console.log('SKIP  11 "npm never started" is not forceable on win32 -- covered by the');
    console.log('      ubuntu run of this same file in CI. See the note in case 11.');
  } else {
    const empty = mkdtempSync(join(tmpdir(), 'nac3-nonpm-'));
    const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
    const reg = await serve(['2.8.0']);
    writeFileSync(join(empty, 'npm'), '#!/bin/sh\nexit 0\n', { mode: 0o444 });
    /* PATH is REPLACED, not prepended, and the reason matters: execvp
       does not stop at a file it may not execute -- it remembers the
       EACCES and keeps walking PATH, so the real npm further down would
       be found and a real publish would run. The only entry kept is the
       one that carries git, which the witness step above needs. */
    const gitDir = (process.env[pathKey] || '').split(':')
      .find((d) => d && existsSync(join(d, 'git')));
    if (!gitDir) {
      /* No git on PATH means the witness step refuses three steps before
         the spawn, and this case would be red for a reason that has
         nothing to do with what it asserts. Say that it did not measure
         -- the alternative is the failure shape PND-157 was closed for:
         reporting "could not look" as "it is broken". */
      await reg.close();
      rmSync(empty, { recursive: true, force: true });
      console.log('SKIP  11 no git on PATH, so the witness step refuses before the spawn and');
      console.log('      this case cannot measure what it asserts. Nothing was verified by it.');
    } else {
    const env = { NODE_AUTH_TOKEN: 'npm_shimtoken_not_a_real_credential' };
    env[pathKey] = empty + ':' + gitDir;
    const r = await run(['--registry', reg.base], env);
    await reg.close();
    rmSync(empty, { recursive: true, force: true });
    check('11a a publish that could not start is a refusal', r.code === 1,
      'exit ' + r.code + '\n' + r.out.slice(-600));
    check('11b it is named as npm never having started, not as an exit status',
      /npm never started/.test(r.out) && !/exited null/.test(r.out), r.out.slice(-600));
    check('11c and it does not claim a publication', !/^PUBLISHED/m.test(r.out), r.out.slice(-600));
    }
  }
}

console.log('');
if (failures.length) {
  console.log('FAIL  ' + failures.length + ' assertion(s) of ' + (passed + failures.length));
  for (const f of failures) console.log('  - ' + f);
  console.log('');
  process.exit(1);
}
console.log('PASS  ' + passed + ' assertions -- the publisher refuses an unreachable registry, a');
console.log('      registry ahead of the tree, a missing release commit, a missing token and a');
console.log('      registry that would become a shell command; it is NOT red on a push that has');
console.log('      nothing to publish; and it really starts npm on this platform.');
console.log('');
