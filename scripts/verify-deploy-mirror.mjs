#!/usr/bin/env node
/* =====================================================================
   verify-deploy-mirror.mjs -- the server holds, byte for byte, the tree
   that was just uploaded.

   WHY THIS EXISTS (PND-158). PND-157 fixed a false accusation: the web
   host answers the CI runner with a bot challenge -- HTTP 200 with a
   ~7 KB interstitial where the file should be -- and the external
   verifiers used to hash THAT and announce "the host serves different
   bytes". They now classify it: a withheld body is "I could not read",
   never "the site serves another tree". Correct, and it left a new
   state: when the host challenges EVERYTHING the runner asks for, the
   deploy ends green with the run summary saying that nothing was
   verified from outside. Said plainly, the external verification of a
   delivery depended on the host feeling like answering a datacenter
   address.

   WHAT THIS ADDS. A channel the challenge cannot withhold: a SECOND
   rsync pass, in dry-run and checksum mode, against the same server the
   upload just wrote to. The job already holds the SSH key and the host
   (the GODADDY_* secrets), rsync is already on the runner, and a pass
   that reports nothing to do means the tree on the server is byte for
   byte the tree that was staged.

   AND WHAT IT IS NOT, which has to be said in the verdict itself: this
   is not what a VISITOR receives. It does not see .htaccess rewrites,
   the mount prefix, the host cache or any CDN in front. It is a real
   verification of the DELIVERY, not of the service. Saying more than
   that would be the same overclaim PND-157 removed.

   WHY CHECKSUM MODE IS NOT OPTIONAL. The upload runs with
   --no-times --no-perms --no-owner --no-group, so the modification
   times on the server are NOT the ones in the tree. A pass that
   compared by size and time would report every file as different; one
   that compared by size alone would miss a changed byte. --checksum is
   the only mode that answers the question actually being asked.

   HOW A DIFFERENCE IS CLASSIFIED. rsync's itemized output is read, not
   grepped. The first character is the verdict:
     < > c h   a transfer or creation WOULD happen -> content delta
     *         a message, e.g. "*deleting" -> the server holds a file
               this tree does not
     .         no transfer; only attributes would change -> reported,
               but not a content delta (with the --no-* flags above
               this should never appear, and if it does the honest
               thing is to say so rather than hide it)
   Anything else is UNPARSABLE and refuses: a verifier that cannot read
   its own tool's output must not report success. Fail closed.

   WHICH CHANNEL THE VERDICT READS, and why it is not both. Measured on
   this verifier's first production run (46165760696, 2026-11-28): the
   itemized list is rsync's STDOUT, and what arrived on STDERR was one
   line --
     "tput: No value for $TERM and no -T specified"
   -- which is not rsync. It is the server's own login shell. This
   workflow's header has documented it since the first deploy: the
   GoDaddy cPanel shell init calls tput on a non-interactive session
   where TERM is empty. The step already asks for TERM with
   "-o SendEnv=TERM"; the server does not accept it, and that is not
   ours to change. The upload step above hides the same line only
   because it pipes through tail.

   Reading the two channels as one made this refuse a delivery that was
   correct -- the same failure mode PND-157 removed one layer up: a
   verifier confusing "something else talked" with "the tree is wrong".
   So the verdict is computed from STDOUT; STDERR is printed verbatim
   as the remote shell talking.

   That is safe for a reason, not a preference: rsync reports ITS OWN
   failures through the exit code, which is checked before any verdict
   is computed, and a non-zero exit refuses whatever either channel
   says. And fail-closed does not move -- an unreadable line on the
   itemized channel still refuses, and so does a run whose stdout
   carries no file list at all: without the listing there is nothing to
   find nothing in, and a green would mean nothing.

   Usage:
     node scripts/verify-deploy-mirror.mjs --src _deploy_stage/ \
       --dst user@host:/home/user/public_html/yujin.app/nac-spec/ \
       --rsh "ssh -i ~/.ssh/godaddy_key -o ..."
     node scripts/verify-deploy-mirror.mjs --src a/ --dst b/      (local)
     node scripts/verify-deploy-mirror.mjs --rsync-bin "wsl rsync" ...
   Exit: 0 the server mirrors the staged tree. 1 it does not, or the
   check could not be made.
   ASCII only. No dependency beyond node core.
   ===================================================================== */

import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

/* The upload's own flags, so the comparison is about the same mirror
   the upload creates. Kept next to the two flags this pass adds. */
export const MIRROR_FLAGS = [
  '-a', '-z', '--delete-after',
  '--no-times', '--no-perms', '--no-owner', '--no-group',
];
/* -v is not cosmetic here and the red found it: without it rsync says
   NOTHING on stdout for a tree with no differences, which is exactly
   the answer this pass hopes for -- and an empty stdout is also what a
   run that never listed anything looks like. With -v the listing is
   announced, so "nothing to transfer" can be told apart from "nothing
   happened" (see sawListing). The upload runs -avz, so this is also
   the same verbosity the upload uses. */
export const VERIFY_FLAGS = ['-n', '-i', '-v', '--checksum'];

/* Lines rsync prints that are not itemized entries. Matched narrowly on
   purpose: everything not recognised here and not itemized is a reason
   to refuse, not noise to drop. */
const NOISE = [
  /^sending incremental file list$/,
  /^receiving incremental file list$/,
  /^$/,
  /^sent [\d,]+ bytes/,
  /^total size is/,
  /^building file list/,
  /^created directory/,
  /^\s*$/,
];

/* The file-list preamble. Its ABSENCE is a refusal: the verdict here is
   "nothing would be transferred", and that only means something if the
   listing actually happened. */
export const PREAMBLE = /^(sending|receiving) incremental file list$|^building file list/;

export function sawListing(stdout) {
  return String(stdout).split('\n').some((l) => PREAMBLE.test(l.trim()));
}

export function classify(line) {
  const raw = String(line).replace(/\r$/, '');
  for (const rx of NOISE) if (rx.test(raw.trim())) return { kind: 'noise', raw };

  /* "*deleting   some/path" and friends */
  if (raw.charAt(0) === '*') {
    const path = raw.replace(/^\*\S*\s+/, '').trim();
    return { kind: 'content', why: raw.slice(0, raw.indexOf(' ') > 0 ? raw.indexOf(' ') : 9).trim(), path, raw };
  }

  /* Itemized: eleven flag characters, a space, the path. */
  const m = /^([<>ch.][fdLDS][\w.+?]{9})\s+(.+)$/.exec(raw);
  if (m) {
    const flags = m[1];
    const path = m[2].trim();
    if (flags.charAt(0) === '.') return { kind: 'meta', why: flags, path, raw };
    return { kind: 'content', why: flags, path, raw };
  }
  return { kind: 'unparsable', raw };
}

export function verdict(output) {
  const content = [];
  const meta = [];
  const unparsable = [];
  for (const line of String(output).split('\n')) {
    const c = classify(line);
    if (c.kind === 'content') content.push(c);
    else if (c.kind === 'meta') meta.push(c);
    else if (c.kind === 'unparsable') unparsable.push(c);
  }
  return { content, meta, unparsable, mirrored: content.length === 0 && unparsable.length === 0 };
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

export function buildArgs(opts) {
  const a = [...MIRROR_FLAGS, ...VERIFY_FLAGS];
  if (opts.rsh) a.push('-e', opts.rsh);
  a.push(opts.src, opts.dst);
  return a;
}

export function runRsync(opts) {
  const bin = (opts.rsyncBin || 'rsync').split(/\s+/);
  const args = [...bin.slice(1), ...buildArgs(opts)];
  const r = spawnSync(bin[0], args, { encoding: 'utf8', maxBuffer: 1 << 28, cwd: opts.cwd });
  return {
    status: r.status,
    error: r.error ? r.error.message : null,
    /* Kept apart on purpose: see "WHICH CHANNEL THE VERDICT READS". */
    out: r.stdout || '',
    remote: r.stderr || '',
    command: bin[0] + ' ' + args.join(' '),
  };
}

function summarise(text) {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  try { appendFileSync(process.env.GITHUB_STEP_SUMMARY, text); }
  catch (e) { console.log('(the run summary could not be written: ' + e.message + ')'); }
}

function main() {
  const src = arg('--src', null);
  const dst = arg('--dst', null);
  if (!src || !dst) {
    console.error('FAIL  --src and --dst are both required');
    console.error('      this verifies that --dst holds what --src holds. Without both there is');
    console.error('      nothing to compare and a green here would mean nothing.');
    process.exit(1);
  }
  const opts = {
    src, dst,
    rsh: arg('--rsh', null),
    rsyncBin: arg('--rsync-bin', 'rsync'),
    cwd: arg('--cwd', null) || process.cwd(),
  };

  console.log('verifying the delivery, not the service');
  console.log('  staged    ' + src);
  console.log('  server    ' + (opts.rsh ? dst.replace(/:.*/, ':<path>') : dst));
  console.log('  mode      dry run, checksum, same flags as the upload');
  console.log('');

  const r = runRsync(opts);
  if (r.error) {
    console.error('FAIL  could not run rsync: ' + r.error);
    console.error('      command: ' + r.command);
    console.error('      This check was NOT made. It is not reported as a green: a verifier that');
    console.error('      cannot run is not a verifier that found nothing (PND-158).');
    process.exit(1);
  }
  /* 24/25 are the "some files vanished / partial transfer" codes, which
     in dry-run mode mean the listing itself was incomplete. */
  if (r.status !== 0) {
    console.error('FAIL  rsync exited ' + r.status + ', so the comparison is incomplete');
    console.error('      This is rsync failing, which is what the exit code is for, so it refuses');
    console.error('      whatever either channel says.');
    console.error(((r.remote || '') + r.out).split('\n').slice(-12).join('\n'));
    process.exit(1);
  }

  if (r.remote.trim()) {
    const lines = r.remote.trim().split('\n');
    console.log('NOTE  the server login shell wrote ' + lines.length + ' line(s) on stderr:');
    for (const l of lines.slice(0, 10)) console.log('        ' + JSON.stringify(l));
    console.log('      This is not rsync and it decides nothing here. rsync reports its own');
    console.log('      failures through the exit code, checked above. The known one is the cPanel');
    console.log('      shell init calling tput with no TERM, documented in this workflow since the');
    console.log('      first deploy; "-o SendEnv=TERM" is already asked for and the server does');
    console.log('      not accept it.');
    console.log('');
  }

  if (!sawListing(r.out)) {
    console.error('FAIL  rsync exited 0 but printed no file list on stdout, so there is nothing to');
    console.error('      read a verdict from. Refusing: "no differences" only means something if');
    console.error('      the listing happened.');
    console.error('      stdout was ' + JSON.stringify(r.out.slice(0, 200)));
    process.exit(1);
  }

  const v = verdict(r.out);

  if (v.unparsable.length) {
    console.error('FAIL  rsync printed ' + v.unparsable.length + ' line(s) this verifier cannot read,');
    console.error('      so it will not report a result. Fail closed.');
    for (const u of v.unparsable.slice(0, 10)) console.error('        ' + JSON.stringify(u.raw));
    process.exit(1);
  }

  if (v.content.length) {
    console.error('FAIL  the server does NOT hold the tree that was just uploaded.');
    console.error('      ' + v.content.length + ' path(s) differ:');
    for (const c of v.content.slice(0, 40)) {
      console.error('        ' + c.why + '  ' + c.path);
    }
    if (v.content.length > 40) console.error('        ... and ' + (v.content.length - 40) + ' more');
    console.error('');
    console.error('      A "*deleting" line means the server holds a file this tree does not.');
    console.error('      Any other line means the bytes on the server differ from the staged tree.');
    console.error('      This is the delivery itself, not the bot challenge: rsync went over SSH,');
    console.error('      which no bot rule withheld.');
    summarise('### Deploy mirror: DIFFERENT\n\nThe server does not hold the uploaded tree: '
      + v.content.length + ' path(s) differ. See the step log.\n');
    process.exit(1);
  }

  if (v.meta.length) {
    console.log('NOTE  ' + v.meta.length + ' path(s) differ only in attributes, not content:');
    for (const m of v.meta.slice(0, 10)) console.log('        ' + m.why + '  ' + m.path);
    console.log('      The upload does not sync times, permissions, owner or group, so this is');
    console.log('      expected to be empty; it is printed rather than hidden.');
  }

  console.log('OK    the server holds byte for byte the tree that was staged and uploaded.');
  console.log('');
  console.log('WHAT THIS DOES NOT SAY: this is not what a visitor receives. It does not cover');
  console.log('.htaccess rewrites, the mount prefix, the host cache or anything in front of the');
  console.log('server. The visitor side is smoke-live-landing.mjs and verify-contract-api.mjs,');
  console.log('and when the host withholds their bodies they say so instead of guessing.');
  summarise('### Deploy mirror: VERIFIED\n\nThe server holds byte for byte the tree that was '
    + 'uploaded (second rsync pass, checksum mode, over SSH -- a channel the host bot challenge '
    + 'cannot withhold).\n\nThis verifies the DELIVERY, not the service: it does not cover '
    + '.htaccess, the mount prefix or the host cache. What a visitor receives is verified by the '
    + 'two steps after this one, and if they could not read it they say so.\n');
}

const INVOKED_DIRECTLY = process.argv[1]
  && process.argv[1].replace(/\\/g, '/').endsWith('scripts/verify-deploy-mirror.mjs');
if (INVOKED_DIRECTLY) main();
