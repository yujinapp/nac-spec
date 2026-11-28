#!/usr/bin/env node
/* =====================================================================
   test-deploy-mirror.mjs -- the red of scripts/verify-deploy-mirror.mjs.

   PND-158 asked for exactly this and said why it could not be written
   the same evening: a lock nobody has seen fail is not a lock, and the
   owner machine has no rsync on PATH. It turned out to have one through
   WSL (3.4.1), and the CI runner has one natively, so the cases below
   run in both places -- with local directories, no SSH, no server.

   THE CASE THAT MATTERS MOST is not any of the three alterations: it is
   case 5. The upload runs with --no-times, so the server's
   modification times are NOT the tree's. A verifier that reported that
   as a difference would be red on every single deploy and would be
   switched off in a week. Case 5 holds the line that keeps this pass
   trustworthy: same bytes, different time, GREEN.

   Usage: node scripts/test-deploy-mirror.mjs
   Exit:  0 all assertions pass, 1 otherwise.
   ASCII only. No dependency beyond node core.
   ===================================================================== */

import { mkdirSync, writeFileSync, rmSync, utimesSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { classify, verdict, buildArgs, MIRROR_FLAGS, VERIFY_FLAGS } from './verify-deploy-mirror.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/verify-deploy-mirror.mjs';
const WORK = '.tmp/mirror-test';

let pass = 0;
const fails = [];
function ok(what, cond, detail) {
  if (cond) { pass++; console.log('ok    ' + what); }
  else { fails.push(what + (detail ? ' -- ' + detail : '')); console.log('FAIL  ' + what + (detail ? ' -- ' + detail : '')); }
}

/* ------------------------------------------------------------------ *
 * 0. which rsync, if any
 * ------------------------------------------------------------------ */
function findRsync() {
  for (const bin of ['rsync', 'wsl rsync']) {
    const parts = bin.split(' ');
    const r = spawnSync(parts[0], [...parts.slice(1), '--version'], { encoding: 'utf8', cwd: ROOT });
    if (r.status === 0) return { bin, version: (r.stdout || '').split('\n')[0] };
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * 1. the parser, with no rsync involved at all
 * ------------------------------------------------------------------ */
function parserCases() {
  ok('an itemized transfer is a content delta',
    classify('>f..t...... index.html').kind === 'content');
  ok('a new file is a content delta',
    classify('>f+++++++++ js/nac.js').kind === 'content');
  ok('a new directory is a content delta',
    classify('cd+++++++++ demos/').kind === 'content');
  const del = classify('*deleting   leftover.txt');
  ok('a deletion is a content delta and keeps the path', del.kind === 'content' && del.path === 'leftover.txt',
    JSON.stringify(del));
  const meta = classify('.f...p..... index.html');
  ok('an attribute-only line is NOT a content delta', meta.kind === 'meta' && meta.path === 'index.html',
    JSON.stringify(meta));
  ok('rsync preamble is noise', classify('sending incremental file list').kind === 'noise');
  ok('the byte count is noise', classify('sent 1,234 bytes  received 10 bytes').kind === 'noise');
  ok('a blank line is noise', classify('').kind === 'noise');
  ok('anything else is UNPARSABLE, not noise',
    classify('rsync: connection unexpectedly closed').kind === 'unparsable');
  ok('an unparsable line alone makes the verdict refuse',
    verdict('sending incremental file list\nrsync: some new warning\n').mirrored === false);
  ok('a clean run is mirrored',
    verdict('sending incremental file list\n\nsent 100 bytes\ntotal size is 50\n').mirrored === true);
  ok('and a run with one transfer is not',
    verdict('sending incremental file list\n>f..t...... a.txt\n').mirrored === false);

  /* the flags are the upload's flags plus the two this pass adds */
  ok('the pass compares by checksum, which is the only mode that answers the question',
    VERIFY_FLAGS.indexOf('--checksum') >= 0);
  ok('and it never writes: dry run is one of its own flags',
    VERIFY_FLAGS.indexOf('-n') >= 0);
  for (const f of ['--no-times', '--delete-after']) {
    ok('it mirrors the upload flag ' + f, MIRROR_FLAGS.indexOf(f) >= 0);
  }
  const args = buildArgs({ src: 'a/', dst: 'b/', rsh: 'ssh -i k' });
  ok('the ssh command is passed with -e, as the upload does',
    args.indexOf('-e') >= 0 && args[args.indexOf('-e') + 1] === 'ssh -i k');
  ok('and the source and destination are the last two arguments',
    args[args.length - 2] === 'a/' && args[args.length - 1] === 'b/');
}

/* ------------------------------------------------------------------ *
 * 2. the refusals that need no rsync either
 * ------------------------------------------------------------------ */
function run(args) {
  const r = spawnSync(process.execPath, [GATE, ...args], { encoding: 'utf8', cwd: ROOT });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function refusalCases() {
  const noArgs = run([]);
  ok('without a source and a destination it refuses', noArgs.code === 1 && /both required/.test(noArgs.out));

  const noRsync = run(['--src', WORK + '/src/', '--dst', WORK + '/dst/', '--rsync-bin', 'rsync-that-is-not-installed']);
  ok('an rsync that cannot be run is a REFUSAL, never a green',
    noRsync.code === 1 && /could not run rsync/.test(noRsync.out), noRsync.out.trim());
  ok('and it says the check was not made, which is a different thing from finding nothing',
    /was NOT made/.test(noRsync.out));
}

/* ------------------------------------------------------------------ *
 * 3. the real thing, against local directories
 * ------------------------------------------------------------------ */
function seed(dir, files) {
  rmSync(join(ROOT, dir), { recursive: true, force: true });
  for (const [rel, body] of Object.entries(files)) {
    const abs = join(ROOT, dir, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, body);
  }
}

const TREE = {
  'index.html': '<!doctype html><title>nac-spec</title>\n',
  'js/nac.js': 'var NAC = { version: "2.9.0" };\n',
  'docs/STATUS.md': '# status\n',
  '.htaccess': 'RewriteEngine On\n',
};

function mirrorCases(rsync) {
  const src = WORK + '/src';
  const dst = WORK + '/dst';
  const go = () => run(['--src', src + '/', '--dst', dst + '/', '--rsync-bin', rsync.bin]);

  /* (1) identical */
  seed(src, TREE);
  seed(dst, TREE);
  let r = go();
  ok('an identical destination is reported as mirrored', r.code === 0 && /byte for byte/.test(r.out), r.out.trim());
  ok('and the verdict says out loud what it does NOT cover',
    /not what a visitor receives/.test(r.out));

  /* (2) one byte changed */
  seed(dst, { ...TREE, 'js/nac.js': 'var NAC = { version: "2.9.1" };\n' });
  r = go();
  ok('a changed byte is red and names the file',
    r.code === 1 && /js\/nac\.js/.test(r.out), r.out.trim());
  ok('and it says the difference is the delivery, not the bot challenge',
    /not the bot challenge/.test(r.out));

  /* (3) a file the tree does not have */
  seed(dst, { ...TREE, 'leftover.txt': 'published by nobody\n' });
  r = go();
  ok('a file on the server that this tree does not have is red and named',
    r.code === 1 && /leftover\.txt/.test(r.out), r.out.trim());

  /* (4) a file missing on the server */
  const short = { ...TREE };
  delete short['docs/STATUS.md'];
  seed(dst, short);
  r = go();
  ok('a missing file is red and named', r.code === 1 && /docs\/STATUS\.md/.test(r.out), r.out.trim());

  /* (5) THE ONE THAT KEEPS THIS TRUSTWORTHY: same bytes, other time */
  seed(dst, TREE);
  const old = new Date('2020-01-01T00:00:00Z');
  for (const rel of Object.keys(TREE)) utimesSync(join(ROOT, dst, rel), old, old);
  r = go();
  ok('the same bytes with a different modification time are GREEN',
    r.code === 0, r.out.trim());
  ok('and nothing is reported as an attribute difference either',
    !/differ only in attributes/.test(r.out), r.out.trim());

  /* (6) an empty destination: every file is a delta */
  seed(dst, {});
  r = go();
  ok('an empty destination is red for every file',
    r.code === 1 && /index\.html/.test(r.out) && /js\/nac\.js/.test(r.out), r.out.trim());

  rmSync(join(ROOT, WORK), { recursive: true, force: true });
}

function main() {
  parserCases();
  refusalCases();

  const rsync = findRsync();
  if (!rsync) {
    const required = process.env.CI || process.argv.includes('--require-rsync');
    console.log('');
    console.log('NOTE  no rsync on this machine, through PATH or through WSL, so the six cases');
    console.log('      that need one did not run. They are the ones that matter.');
    if (required) {
      console.log('FAIL  rsync is REQUIRED here (CI, or --require-rsync): a run that skips the');
      console.log('      cases that need it is not this suite passing.');
      fails.push('rsync is required in this environment and was not found');
    }
  } else {
    console.log('');
    console.log('rsync: ' + rsync.version + '   (invoked as "' + rsync.bin + '")');
    mkdirSync(join(ROOT, WORK), { recursive: true });
    try { mirrorCases(rsync); }
    finally { if (existsSync(join(ROOT, WORK))) rmSync(join(ROOT, WORK), { recursive: true, force: true }); }
  }

  console.log('');
  console.log(pass + ' passed, ' + fails.length + ' failed');
  if (fails.length) { for (const f of fails) console.log('  FAIL ' + f); process.exit(1); }
}

main();
