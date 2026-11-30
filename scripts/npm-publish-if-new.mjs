#!/usr/bin/env node
/* =====================================================================
   npm-publish-if-new.mjs -- the publisher. One construction produces
   both channels and neither is published by hand.

   WHY THIS EXISTS. PND-067 criterion 1, open since 2026-10-28 and
   decided by the owner on 2026-11-27 (D-32, "SI"). The npm channel
   already had its gate: scripts/verify-npm-publication.mjs brings the
   published tarball back from the registry and compares it, file by
   file and in both directions, against the tree at the release commit.
   So a divergent publication could no longer pass UNNOTICED. What it
   could still do was HAPPEN -- because the publish itself was a human
   typing `npm publish` on one machine, at a moment of their choosing,
   from whatever the working tree held.

   This closes that half. The CI job that runs it is the only publisher,
   and it runs AFTER the deploy, so the two doors of the delivery
   contract move in one direction and in one order: the site first, the
   package second, both from the same commit.

   WHAT IT REFUSES, AND WHY EACH REFUSAL IS CLOSED. Publishing is the
   one irreversible act in this project -- npm does not allow a version
   to be republished, ever -- so every uncertainty here is a refusal and
   never a guess:

     - the version is already on the registry: NOT an error. That is
       the normal state of every push that does not bump, and the
       answer is exit 0 with a notice. A publisher that failed here
       would paint every ordinary push red.
     - no "release(<version>)" commit: refuse. The post-publish gate
       finds the tree to compare against by that subject, so
       publishing without it would leave a package nothing can verify
       -- and it would turn the next push red with the wrong
       diagnosis.
     - no token: refuse. `npm publish` without credentials fails
       anyway; failing here says which secret is missing instead of
       leaving an npm error for someone to decode.
     - the version on the registry is NEWER than the tree: refuse.
       That means somebody published by hand from a tree this commit
       does not contain, and continuing would be guessing which one is
       the truth.
     - the release(<version>) commit exists but is STALE -- work that
       changes what the tarball contains landed after it: refuse.
       Added 2026-11-28 (PND-159) after the 2.9.0 went out with a
       witness cut three hours before the tree that actually got
       published. Nothing was wrong with what shipped that night, but
       the post-publish gate could only say so AFTER the irreversible
       act. The judgement lives in scripts/check-release-witness.mjs,
       which is also a chain step of its own; it is imported here
       rather than re-implemented, so there is one definition of "the
       witness is stale".

   The publish itself runs runtime/package.json prepublishOnly (build +
   version coherence + the whole battery) and postpublish (the gate
   above, with retries, because the registry takes a few seconds to
   serve what it has just accepted). This program adds no checks of its
   own on the content: it decides WHETHER to publish, not whether the
   content is good. Two programs, two jobs.

   Usage:
     node scripts/npm-publish-if-new.mjs
     node scripts/npm-publish-if-new.mjs --dry-run
     node scripts/npm-publish-if-new.mjs --registry http://127.0.0.1:1234
   Exit: 0 published, or nothing to do. 1 refused.
   ASCII only. No dependency beyond node core.
   ===================================================================== */

import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staleWitness, report } from './check-release-witness.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG_DIR = join(ROOT, 'runtime');

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const DRY = process.argv.includes('--dry-run');
const REGISTRY = arg('--registry', 'https://registry.npmjs.org').replace(/\/+$/, '');
const TIMEOUT_MS = Number(arg('--timeout', '30000'));

/* On Windows the publish below runs through a shell (see the note at the
   spawn), and there the registry is the one argument this file does not
   write itself. A shell joins arguments with spaces and does not quote
   them, so a registry carrying whitespace or a shell metacharacter
   would stop being an argument and start being a command. Refuse it
   here, at the single place the value is produced -- a publication is
   irreversible, so an unusable registry is a refusal and never a guess. */
if (!/^https?:\/\/[^\s"'`;&|<>()$]+$/.test(REGISTRY)) {
  console.error('FAIL  --registry is not a plain http(s) URL: ' + JSON.stringify(REGISTRY));
  console.error('      the publish runs through a shell on Windows, so a registry with');
  console.error('      whitespace or a shell metacharacter is refused instead of passed on.');
  console.error('      Nothing was published.');
  process.exit(1);
}

function die(msg, ...more) {
  console.error('FAIL  ' + msg);
  for (const m of more) console.error('      ' + m);
  process.exit(1);
}
const notice = (msg) => console.log('NOTICE  ' + msg);

const pkg = JSON.parse(readFileSync(join(PKG_DIR, 'package.json'), 'utf8'));
const NAME = pkg.name;
const VERSION = pkg.version;

/* A released version is a SORTABLE thing only if it parses. Anything
   else (a tag, a build metadata suffix) is not something this program
   is willing to reason about. */
function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([A-Za-z0-9.]+))?$/.exec(String(v));
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] || null };
}
function compare(a, b) {
  for (const k of ['major', 'minor', 'patch']) if (a[k] !== b[k]) return a[k] - b[k];
  if (a.pre && !b.pre) return -1;
  if (!a.pre && b.pre) return 1;
  return 0;
}

async function get(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'Cache-Control': 'no-cache' } });
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, text: buf.toString('utf8') };
  } finally {
    clearTimeout(t);
  }
}

function releaseCommit(version) {
  let log = '';
  try {
    log = execFileSync('git', ['log', '--format=%H%x09%s', '-400'], {
      cwd: ROOT, maxBuffer: 1 << 28,
    }).toString('utf8');
  } catch (e) {
    return null;
  }
  for (const line of log.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const subject = line.slice(tab + 1);
    if (subject.indexOf('release(' + version + ')') === 0) {
      return { sha: line.slice(0, tab), subject };
    }
  }
  return null;
}

async function main() {
  console.log('package     ' + NAME + '@' + VERSION);
  console.log('registry    ' + REGISTRY);
  console.log('mode        ' + (DRY ? 'dry run (decide, do not publish)' : 'publish'));
  console.log('');

  const tree = parseVersion(VERSION);
  if (!tree) {
    die('runtime/package.json declares a version this program will not reason about: "' + VERSION + '"',
        'expected <major>.<minor>.<patch> with an optional prerelease suffix.');
  }

  /* ---- 1. what the registry already has ---- */
  const url = REGISTRY + '/' + NAME.replace('/', '%2f');
  let res;
  try {
    res = await get(url);
  } catch (e) {
    die('could not reach the registry at ' + url + ': ' + e.message,
        'a registry that cannot be asked is never read as "not published yet": that is how a',
        'second copy of a version gets published. Nothing was published.');
  }
  if (res.status === 404) {
    notice('the registry does not know ' + NAME + ' yet: this would be the first publication');
  } else if (res.status !== 200) {
    die('the registry answered HTTP ' + res.status + ' for ' + url,
        'nothing was published.');
  }

  let versions = [];
  if (res.status === 200) {
    let packument;
    try { packument = JSON.parse(res.text); }
    catch (e) { die('the registry answer is not JSON: ' + e.message); }
    versions = Object.keys(packument.versions || {});
    if (versions.indexOf(VERSION) >= 0) {
      notice(VERSION + ' is already on the registry: nothing to publish.');
      console.log('');
      console.log('This is the normal answer for a push that does not bump the version. The');
      console.log('published copy is verified on every push by scripts/verify-npm-publication.mjs,');
      console.log('which is a different program and runs whether or not this one does anything.');
      return;
    }
    /* Somebody published, by hand, from a tree this commit does not
       have. Which of the two is the truth is not a decision a script
       gets to make. */
    const newer = versions
      .map((v) => ({ raw: v, p: parseVersion(v) }))
      .filter((x) => x.p && compare(x.p, tree) > 0)
      .map((x) => x.raw);
    if (newer.length) {
      die('the registry already serves a version NEWER than this tree: ' + newer.join(', '),
          'this tree declares ' + VERSION + '. Either the publication came from somewhere this',
          'commit does not contain, or the version in runtime/package.json went backwards.',
          'Nothing was published: deciding which of the two is right is not a script call.');
    }
  }

  /* ---- 2. the witness the post-publish gate will need ---- */
  const rel = releaseCommit(VERSION);
  if (!rel) {
    die('no "release(' + VERSION + ')" commit found in the last 400 commits',
        'scripts/verify-npm-publication.mjs finds the tree to compare the published tarball',
        'against by that subject. Publishing without it would leave a package no gate can',
        'verify, and would turn the next push red with the wrong diagnosis.',
        'Cut the release commit first (its subject must start with "release(' + VERSION + ')").');
  }
  console.log('witness     ' + rel.sha.slice(0, 7) + ' "' + rel.subject + '"');

  /* ---- 2b. and that witness has to still BE the tree (PND-159) ---- */
  const drift = staleWitness({ witnessRef: rel.sha });
  if (drift.stale) {
    const lines = [];
    report(drift, VERSION, rel, (s) => lines.push(s));
    for (const l of lines) console.error(l);
    die('the release witness is stale, so nothing was published',
        'the refusal above is scripts/check-release-witness.mjs, which is also a chain step',
        'of its own and would have said this before the push.');
  }

  /* ---- 3. the credential ---- */
  const token = process.env.NODE_AUTH_TOKEN || process.env.NPM_TOKEN || '';
  if (!token && !DRY) {
    die('no npm credential in the environment (NODE_AUTH_TOKEN or NPM_TOKEN)',
        'this job publishes with a granular, publish-only automation token kept as the',
        'NPM_TOKEN secret of this repository (owner decision D-32, 2026-11-27).',
        'Set it with:  gh secret set NPM_TOKEN',
        'Nothing was published.');
  }
  console.log('credential  ' + (token ? 'present (' + token.length + ' chars, never printed)' : 'absent -- dry run'));
  console.log('');

  /* ---- 4. publish ---- */
  const args = ['publish', '--access', 'public'];
  if (REGISTRY !== 'https://registry.npmjs.org') args.push('--registry', REGISTRY);
  if (DRY) {
    notice('would publish ' + NAME + '@' + VERSION + ' with: npm ' + args.join(' '));
    notice('dry run: nothing was published.');
    return;
  }
  console.log('RUN  npm ' + args.join(' ') + '   (in runtime/)');
  console.log('     this runs prepublishOnly -- build, version coherence, the whole battery --');
  console.log('     and postpublish, which brings the tarball back and compares it.');
  console.log('');
  /* `shell: true` on Windows, and it is not optional: since Node 20.12 a
     .cmd shim cannot be spawned without a shell and the attempt dies with
     EINVAL before npm starts. Measured on node 22.16.0 the afternoon of
     2026-11-30 (PND-184), when the manual escape this program is supposed
     to BE could not run on the owner's machine: it reported "exited null"
     -- npm had never started -- and the 2.11.1 went out with a bare
     `npm publish` instead, so without any of the four refusals above.
     The arguments are literals of this file plus REGISTRY, which is
     validated at the top. */
  const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
    cwd: PKG_DIR, stdio: 'inherit', env: process.env,
    shell: process.platform === 'win32',
  });
  /* A spawn that never started is not a publish that failed, and saying
     "exited null" for it sends the reader to npm's output -- which does
     not exist. Name the two apart. */
  if (r.error || r.status === null) {
    die('npm never started: ' + (r.error && r.error.message ? r.error.message : 'no exit status'),
        'this is NOT a refusal by npm -- the command could not be run at all,',
        'so nothing was published and there is no npm output above to read.',
        'Report it as a defect of this program, naming your platform and node version.');
  }
  if (r.status !== 0) {
    die('npm publish exited ' + r.status,
        'read its output above: prepublishOnly refuses before anything leaves this machine,',
        'and postpublish refuses after, by comparing what the registry now serves.');
  }
  console.log('');
  console.log('PUBLISHED  ' + NAME + '@' + VERSION + ' -- and verified back from the registry by');
  console.log('           the postpublish gate of runtime/package.json.');
}

main().catch((e) => die('unexpected: ' + (e && e.message ? e.message : String(e))));
