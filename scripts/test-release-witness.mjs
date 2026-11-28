#!/usr/bin/env node
/* =====================================================================
   test-release-witness.mjs -- the red of scripts/check-release-witness.mjs.

   A lock nobody has seen fail is not a lock. This one is measured
   against REAL DATA instead of a fixture, because the incident it
   exists for is in this repository's history (PND-159):

     e1f7910  release(2.9.0)  <- the cut of that afternoon
     cf2e55e  feat(2.9.0)     <- the four owner decisions, landed on top
     3538412  release(2.9.0)  <- the re-cut, the tree that really published

   So case (b) is not invented: it replays the night of 2026-11-28 and
   must name the same files the post-publish gate named AFTER the
   irreversible act. And case (a) is the asymmetry that matters just as
   much: between the re-cut and today's HEAD fourteen files moved and
   NONE of them decides the tarball, so the gate must stay quiet. A
   gate that fired there would be switched off in a week.

   The suite also CONFRONTS two declarations against their producers --
   the build input list against runtime/build.mjs, and the ALWAYS names
   against scripts/verify-npm-publication.mjs -- so that adding an input
   to the build and forgetting this gate turns THIS red and names it.

   Usage: node scripts/test-release-witness.mjs
   Exit:  0 all assertions pass, 1 otherwise.
   ASCII only. No dependency beyond node core.

   NOTE FOR WHOEVER ADDS A CASE WITH A SERVER IN IT: the local registry
   lives in THIS process, so the child must be spawned ASYNCHRONOUSLY.
   spawnSync blocks the parent's event loop and the server can never
   answer -- the suite hangs with no output. That defect has now cost
   three sessions in this project (the npm gate in October, the CI
   publisher in November). Use run() below.
   ===================================================================== */

import { readFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PACKAGE_INPUTS, PACKAGE_OUTPUTS, ALWAYS,
  staleWitness, shippedPathsAt, coveredByInputs, releaseCommit, report,
} from './check-release-witness.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = join(ROOT, 'scripts', 'check-release-witness.mjs');

const WITNESS_STALE = 'e1f7910';   /* the cut that went stale */
const HEAD_STALE = 'cf2e55e';      /* what landed on top of it */
const WITNESS_GOOD = '3538412';    /* the re-cut that really published */
/* The head of the SAME era, pinned 2026-11-28. Case 2 below is about a
   tree that advanced in files the tarball does not ship, and it used to
   read the live HEAD -- so the first release after it was written
   turned it red (the 2.9.1 cut moved 25 deciding paths) while the gate
   it guards was green and right. A case about an era is pinned at both
   ends: bb33aaa moved documents, the workflow, scripts and the root
   package.json, and not one file the package ships. */
const HEAD_GOOD = 'bb33aaa';

let pass = 0;
const fails = [];
function ok(what, cond, detail) {
  if (cond) { pass++; console.log('ok    ' + what); }
  else { fails.push(what + (detail ? ' -- ' + detail : '')); console.log('FAIL  ' + what + (detail ? ' -- ' + detail : '')); }
}

function run(args, env) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [GATE, ...args], {
      cwd: ROOT, env: { ...process.env, ...(env || {}) },
    });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => resolve({ code, out }));
  });
}

/* A registry that answers exactly what a case needs it to answer. */
function registry(packument) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      if (packument === null) { res.writeHead(404).end('{}'); return; }
      if (packument === 'broken') { res.writeHead(200, { 'content-type': 'application/json' }).end('not json'); return; }
      if (packument === 'teapot') { res.writeHead(418).end('{}'); return; }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(packument));
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ url: 'http://127.0.0.1:' + server.address().port, close: () => server.close() });
    });
  });
}

async function main() {
  const version = JSON.parse(readFileSync(join(ROOT, 'runtime', 'package.json'), 'utf8')).version;

  /* ---------------------------------------------------------------- *
   * 1. the incident, replayed (case b of PND-159)
   * ---------------------------------------------------------------- */
  const stale = staleWitness({ witnessRef: WITNESS_STALE, headRef: HEAD_STALE, skipWorkingTree: true });
  ok('the stale witness of the 2.9.0 night is reported stale', stale.stale === true);
  ok('and it names the shipped file the post-publish gate named after the fact',
    stale.committed.indexOf('runtime/dist/nac-mcp-interop.cjs') >= 0);
  for (const f of ['SPEC.md', 'runtime/SPEC.md', 'runtime/CHANGELOG.md', 'runtime/README.md',
                   'runtime/package.json', 'runtime/contract-head.json']) {
    ok('and it names ' + f, stale.committed.indexOf(f) >= 0);
  }
  ok('and it names the BUILD INPUT whose change would have been invisible in dist alone',
    stale.committed.indexOf('js/nac-mcp-interop.js') >= 0);
  ok('and it names the producer of the tarball itself',
    stale.committed.indexOf('runtime/build.mjs') >= 0);
  ok('twelve deciding paths moved that night, no more and no fewer',
    stale.committed.length === 12, 'got ' + stale.committed.length + ': ' + stale.committed.join(' '));

  /* the verdict a person reads */
  let text = '';
  const code = report(stale, '2.9.0', { sha: WITNESS_STALE, subject: 'release(2.9.0)' }, (s) => { text += s + '\n'; });
  ok('the stale verdict exits non-zero', code === 1);
  ok('and it says what to DO instead of describing the problem', /DO: commit what is pending/.test(text));
  ok('and it says what NOT to do, because the act is irreversible', /DO NOT: publish/.test(text));
  ok('and it names the gate that would have caught it too late', /verify-npm-publication/.test(text));

  /* ---------------------------------------------------------------- *
   * 2. the asymmetry (case a): the tree advances, the package does not
   * ---------------------------------------------------------------- */
  const good = staleWitness({ witnessRef: WITNESS_GOOD, headRef: HEAD_GOOD, skipWorkingTree: true });
  ok('the re-cut witness and the head of its era agree on every deciding path', good.stale === false,
    JSON.stringify(good.committed));
  const movedSince = execFileSync('git',
    ['diff', '--name-only', WITNESS_GOOD, HEAD_GOOD], { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
  ok('and it stays quiet even though the tree DID move since the cut',
    movedSince.length >= 5, movedSince.length + ' files moved');
  let gtext = '';
  const gcode = report(good, version, { sha: WITNESS_GOOD, subject: 'release(2.9.0)' }, (s) => { gtext += s + '\n'; });
  ok('the green verdict exits zero', gcode === 0);
  ok('and it says WHICH witness it compared, not just "ok"', gtext.indexOf(WITNESS_GOOD.slice(0, 7)) >= 0);

  /* an uncommitted change to a deciding path is the same mistake, local */
  const dirtyProbe = staleWitness({
    witnessRef: WITNESS_GOOD,
    headRef: 'HEAD',
    gitFn: (args) => {
      if (args[0] === 'status') return ' M runtime/dist/nac.mjs\n?? notes.txt\n';
      return execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
    },
  });
  ok('an UNCOMMITTED change to a shipped file makes the witness stale',
    dirtyProbe.stale === true && dirtyProbe.dirty.indexOf('runtime/dist/nac.mjs') >= 0,
    JSON.stringify(dirtyProbe.dirty));
  ok('and an uncommitted file that ships nothing does not',
    dirtyProbe.dirty.indexOf('notes.txt') < 0);

  /* ---------------------------------------------------------------- *
   * 3. when the gate must NOT opine (case c and the witness-less tree)
   * ---------------------------------------------------------------- */
  const published = await registry({ versions: { [version]: {} } });
  const r1 = await run(['--registry', published.url]);
  published.close();
  ok('a version already on the registry is not this gate\'s business', r1.code === 0, r1.out.trim());
  ok('and it says so naming the gate that owns that state',
    /does not opine/.test(r1.out) && /verify-npm-publication/.test(r1.out));
  /* The assertion that MATTERS here is that it STOPPED. A first version
     of this case only checked the exit code and the prose, and a
     mutation that deleted the early return passed it: the gate went on
     to resolve a witness and compare, and came out green by luck on a
     tree where nothing had moved. Not opining means producing no
     verdict at all. */
  ok('and it produced NO verdict: no witness resolved, nothing compared',
    !/^witness /m.test(r1.out) && !/OK    the release witness/.test(r1.out), r1.out.trim());

  const unpublished = await registry({ versions: { '0.0.1': {} } });
  const r2 = await run(['--registry', unpublished.url]);
  unpublished.close();
  ok('an unpublished version is compared against its release commit',
    r2.code === 0 && /witness     3538412|witness     [0-9a-f]{7}/.test(r2.out), r2.out.trim());
  /* Derived, not typed: this case runs the LIVE gate, so the subject it
     prints is the release commit of whatever version the tree declares.
     Pinning "2.9.0" here made the case red at the first cut after it was
     written, which is the same defect case 2 had -- an assertion about
     today's tree must read today's tree. */
  ok('and the run says which witness it used',
    new RegExp('release\\(' + version.replace(/\./g, '\\.') + '\\)').test(r2.out),
    r2.out.trim());

  const unknown = await registry(null);
  const r3 = await run(['--registry', unknown.url]);
  unknown.close();
  ok('a registry that does not know the package at all is a legitimate first publication',
    r3.code === 0 && /does not know/.test(r3.out), r3.out.trim());

  ok('a version with no release commit resolves to no witness',
    releaseCommit('99.99.99') === null);

  /* ---------------------------------------------------------------- *
   * 4. the refusals: an unreadable registry is never "not published"
   * ---------------------------------------------------------------- */
  const closed = await registry({ versions: {} });
  const deadUrl = closed.url;
  closed.close();
  await new Promise((r) => setTimeout(r, 100));
  const r4 = await run(['--registry', deadUrl, '--timeout', '2000']);
  ok('a registry that cannot be reached is a REFUSAL, not a green light', r4.code === 1, r4.out.trim());
  ok('and the refusal says why reading it as "unpublished" is the dangerous answer',
    /never read as "not published yet"/.test(r4.out));
  /* Same lesson as the case above, and found the same way: a mutation
     that turned the refusal into "assuming not published" still exited
     1 -- by crashing further down -- and still printed the right prose,
     so exit code plus prose was not enough. What distinguishes a
     refusal from a crash is that NOTHING downstream ran. */
  ok('and it refused BEFORE resolving a witness or comparing anything',
    !/^witness /m.test(r4.out) && !/unexpected:/.test(r4.out), r4.out.trim());
  ok('and it never says it is assuming anything', !/assum/i.test(r4.out));

  const broken = await registry('broken');
  const r5 = await run(['--registry', broken.url]);
  broken.close();
  ok('a registry answering something that is not JSON is a refusal', r5.code === 1, r5.out.trim());

  const teapot = await registry('teapot');
  const r6 = await run(['--registry', teapot.url]);
  teapot.close();
  ok('and so is any other HTTP status', r6.code === 1 && /HTTP 418/.test(r6.out), r6.out.trim());

  /* ---------------------------------------------------------------- *
   * 5. producer/consumer symmetry -- the part that keeps this honest
   * ---------------------------------------------------------------- */

  /* 5a. every path runtime/build.mjs resolves is a declared input, a
     declared output, or a file that ships. A new input added to the
     build and not declared here turns THIS red and names it. */
  const build = readFileSync(join(ROOT, 'runtime', 'build.mjs'), 'utf8');
  const resolved = [];
  const rx = /path\.(resolve|join)\(__dirname((?:\s*,\s*'[^']+')+)\s*\)/g;
  let m;
  while ((m = rx.exec(build))) {
    const parts = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    /* '..' means "out of runtime/" -- drop it and the path is already
       repo-relative; otherwise it is relative to runtime/. */
    resolved.push(parts[0] === '..' ? parts.slice(1).join('/') : 'runtime/' + parts.join('/'));
  }
  ok('the input extractor found the build paths at all', resolved.length >= 6, resolved.join(' '));
  const shippedNow = shippedPathsAt('HEAD');
  const isOutput = (p) => PACKAGE_OUTPUTS.some((o) => p.indexOf(o) === 0 || p === o.replace(/\/$/, ''));
  for (const p of [...new Set(resolved)]) {
    ok('build.mjs reads/writes ' + p + ' and this gate accounts for it',
      coveredByInputs(p) || isOutput(p) || shippedNow.has(p),
      'add it to PACKAGE_INPUTS or PACKAGE_OUTPUTS of check-release-witness.mjs');
  }

  /* 5b. the three always-shipped names are the same three the npm gate
     adds. Two lists of the same fact, confronted. */
  const npmGate = readFileSync(join(ROOT, 'scripts', 'verify-npm-publication.mjs'), 'utf8');
  const am = /const ALWAYS = \[([^\]]*)\]/.exec(npmGate);
  ok('the npm gate still declares an ALWAYS list', !!am);
  if (am) {
    const theirs = [...am[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    ok('and it is the same list this gate uses',
      JSON.stringify(theirs) === JSON.stringify(ALWAYS), theirs.join(',') + ' vs ' + ALWAYS.join(','));
  }

  /* 5c. the expansion itself: what ships today is what the published
     tarball had -- 29 files, measured against the registry on
     2026-11-28 by verify-npm-publication (29 of 29 identical). */
  ok('the files[] expansion at HEAD is the 29 files the 2.9.0 tarball shipped',
    shippedNow.size === 29, 'got ' + shippedNow.size);
  ok('and every one of them lives under runtime/',
    [...shippedNow].every((p) => p.indexOf('runtime/') === 0));

  /* ---------------------------------------------------------------- *
   * 6. the real tree, through the real CLI
   * ---------------------------------------------------------------- */
  const r7 = await run([]);
  ok('the gate runs green on this tree as it stands', r7.code === 0, r7.out.trim());

  console.log('');
  console.log(pass + ' passed, ' + fails.length + ' failed');
  if (fails.length) { for (const f of fails) console.log('  FAIL ' + f); process.exit(1); }
}

main().catch((e) => {
  console.error('FAIL  unexpected: ' + (e && e.message ? e.message : String(e)));
  process.exit(1);
});
