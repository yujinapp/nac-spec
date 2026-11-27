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
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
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

console.log('');
if (failures.length) {
  console.log('FAIL  ' + failures.length + ' assertion(s) of ' + (passed + failures.length));
  for (const f of failures) console.log('  - ' + f);
  console.log('');
  process.exit(1);
}
console.log('PASS  ' + passed + ' assertions -- the publisher refuses an unreachable registry, a');
console.log('      registry ahead of the tree, a missing release commit and a missing token,');
console.log('      and is NOT red on a push that has nothing to publish.');
console.log('');
