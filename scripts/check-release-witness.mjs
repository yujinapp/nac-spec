#!/usr/bin/env node
/* =====================================================================
   check-release-witness.mjs -- the release witness is not stale.

   WHY THIS EXISTS (PND-159, measured on 2026-11-28, the night the 2.9.0
   went out). After publishing, the chain went red in the post-publish
   gate with seven FAIL lines:

     FAIL the published package ships "dist/nac-mcp-interop.cjs", which
          the repository does not declare in runtime/package.json files[]
     FAIL SPEC.md differs from the repository: 0 added, 15 removed
     FAIL CHANGELOG.md / README.md / package.json / contract-head.json
          differ ...

   And what was published was NOT wrong: it was exactly what the owner
   decided that afternoon (D-31, the MCP interop ships, the package goes
   from three entries to four). What was stale was the WITNESS. The
   release(2.9.0) commit was cut at 19:xx and then another commit landed
   on top of it touching runtime/. The post-publish gate compares the
   published tarball against the tree AT THE WITNESS COMMIT, so it was
   comparing against a tree that is not the one that got published.

   THE HOLE, SAID PRECISELY. runtime/PUBLISH_INSTRUCTIONS.md assumes the
   cut (step 3) and the publication (step 4) are consecutive. When work
   that touches the package lands between them, the witness goes stale
   and NOTHING says so before publishing -- the gate says it after, and
   a published version cannot be replaced. That time it came out right
   by luck. The same hole lets a tree nobody cut get published.

   WHAT THIS REFUSES. When the version in the tree is NOT on the
   registry yet and a release(<version>) commit exists, every path that
   DECIDES the tarball must be identical between that commit and HEAD --
   and must have no uncommitted change. If one moved, the witness is
   stale: this names the files and says to cut the release again.

   WHEN IT DOES NOT OPINE, which is as important as when it does:

     - the version is ALREADY published -> silent. The post-publish gate
       owns that state, and the tree legitimately advances after a
       release. A check that kept talking here would paint every push
       after a release red, which is the exact defect --witness-release
       fixed in October.
     - there is no release(<version>) commit -> silent. That is the
       publisher's own refusal (scripts/npm-publish-if-new.mjs), and two
       programs refusing the same thing in different words is worse than
       one.
     - the registry cannot be reached -> REFUSE. A registry that cannot
       be asked is never read as "not published yet"; that is how a
       second copy of a version gets published. Same rule as the
       publisher, same reason.

   WHICH PATHS DECIDE THE TARBALL. Two sets, and the second is the one
   people forget:

     1. what ships: the files[] expansion of runtime/package.json (at
        BOTH refs, so a file added to or dropped from files[] counts),
        plus the three names the npm gate always adds.
     2. what REGENERATES what ships: `npm publish` runs prepublishOnly,
        which runs the build -- so runtime/dist/ is rebuilt from js/ at
        publish time, and a commit that touches js/ without committing a
        rebuilt dist/ still changes the published bytes. Those inputs
        are declared in PACKAGE_INPUTS below and CONFRONTED against
        runtime/build.mjs by scripts/test-release-witness.mjs: a new
        input added to the build and not declared here turns that test
        red and names it. Declaring an input list and trusting it is how
        this kind of gate rots.

   Usage:
     node scripts/check-release-witness.mjs
     node scripts/check-release-witness.mjs --registry http://127.0.0.1:1234
     node scripts/check-release-witness.mjs --assume-unpublished   (tests)
     node scripts/check-release-witness.mjs --witness <ref> --head <ref>
   Exit: 0 the witness is good, or this gate does not opine. 1 refused.
   ASCII only. No dependency beyond node core.
   ===================================================================== */

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------------------------------------------ *
 * what decides the tarball
 * ------------------------------------------------------------------ */

/* Set 1 is derived (files[] at each ref). This is set 2: the inputs the
   publish-time build reads to regenerate what ships. Every entry is a
   repo-relative path; a trailing slash means "and everything under it".
   Confronted against runtime/build.mjs by the red of this gate. */
export const PACKAGE_INPUTS = [
  'runtime/build.mjs',               /* the producer itself */
  'runtime/src/',                    /* CLI_SRC_DIR -- the cli sources it stamps */
  'js/',                             /* SRC_DIR -- every ENTRIES[].src */
  'SPEC.md',                         /* SPEC_SRC_PATH, and copied into runtime/ */
  'LICENSE',                         /* copied into runtime/ */
  'NOTICE',                          /* copied into runtime/ */
  'scripts/contract-api.meta.json',  /* META_SRC_PATH */
];

/* runtime/ is where the build writes. A path under this is an OUTPUT,
   not an input, and it is covered by set 1 when it ships. */
export const PACKAGE_OUTPUTS = ['runtime/dist/'];

/* The same three names verify-npm-publication.mjs adds to files[]. Kept
   in step with it by a check in the red of this gate. */
export const ALWAYS = ['package.json', 'README.md', 'LICENSE'];

export function git(args, cwd) {
  return execFileSync('git', args, { cwd: cwd || ROOT, maxBuffer: 1 << 28 }).toString('utf8');
}

/* Every tracked path under runtime/ at a ref. The list and the contents
   must come from the SAME ref, which is the lesson the npm gate already
   learned the hard way. */
export function runtimeFilesAt(ref, gitFn) {
  const g = gitFn || git;
  const out = g(['ls-tree', '-r', '--name-only', ref, '--', 'runtime/']);
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

/* The files[] expansion, in repo-relative form. The entries are
   relative to runtime/, and a directory entry takes everything under it
   -- the same rule npm applies and the same one
   verify-npm-publication.mjs applies to the published tarball. */
export function shippedPathsAt(ref, gitFn) {
  const g = gitFn || git;
  let manifest;
  try {
    manifest = JSON.parse(g(['show', ref + ':runtime/package.json']));
  } catch (e) {
    return null; /* no package.json at that ref: not a tree this gate reads */
  }
  const all = runtimeFilesAt(ref, g);
  const shipped = new Set();
  for (const pattern of [...(manifest.files || []), ...ALWAYS]) {
    const rel = 'runtime/' + String(pattern).replace(/\/+$/, '');
    for (const f of all) {
      if (f === rel || f.indexOf(rel + '/') === 0) shipped.add(f);
    }
  }
  return shipped;
}

export function coveredByInputs(path) {
  for (const p of PACKAGE_INPUTS) {
    if (p.charAt(p.length - 1) === '/') {
      /* A directory entry covers the directory itself as well as what is
         under it. Matching only the prefix with the slash looks right and
         is not: the red of this gate extracts "js" from build.mjs, not
         "js/", and reported both as undeclared inputs. */
      if (path === p.slice(0, -1) || path.indexOf(p) === 0) return true;
    } else if (path === p) return true;
  }
  return false;
}

/* The union of what ships at either ref: a file added to files[] after
   the cut, or dropped from it, changes the tarball too. */
export function decidingPaths(witnessRef, headRef, gitFn) {
  const a = shippedPathsAt(witnessRef, gitFn) || new Set();
  const b = shippedPathsAt(headRef, gitFn) || new Set();
  return { shipped: new Set([...a, ...b]) };
}

/* Which deciding paths moved between the witness and HEAD. Pure git: no
   build, no network. */
export function staleWitness(opts) {
  const g = opts.gitFn || git;
  const witnessRef = opts.witnessRef;
  const headRef = opts.headRef || 'HEAD';
  const { shipped } = decidingPaths(witnessRef, headRef, g);
  const decides = (p) => shipped.has(p) || coveredByInputs(p);

  const changed = g(['diff', '--name-only', witnessRef, headRef])
    .split('\n').map((s) => s.trim()).filter(Boolean);
  const committed = changed.filter(decides);

  /* And the local variant of the same mistake: a publish from a working
     tree holding uncommitted changes to the package. CI always
     publishes from a commit, so this half only ever fires for a person
     publishing by hand -- which is exactly who the instructions are
     for. */
  let dirty = [];
  if (!opts.skipWorkingTree) {
    dirty = g(['status', '--porcelain'])
      .split('\n').map((s) => s.slice(3).trim()).filter(Boolean)
      .map((s) => (s.indexOf(' -> ') >= 0 ? s.split(' -> ')[1] : s))
      .map((s) => s.replace(/^"|"$/g, ''))
      .filter(decides);
  }
  return { committed, dirty, stale: committed.length > 0 || dirty.length > 0 };
}

/* ------------------------------------------------------------------ *
 * the witness, the registry, the verdict
 * ------------------------------------------------------------------ */

export function releaseCommit(version, gitFn) {
  const g = gitFn || git;
  let log = '';
  try { log = g(['log', '--format=%H%x09%s', '-400']); } catch (e) { return null; }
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

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

export function report(result, version, witness, out) {
  const say = out || ((s) => console.log(s));
  if (!result.stale) {
    say('OK    the release witness IS the tree that would be published:');
    say('      ' + witness.sha.slice(0, 7) + ' "' + witness.subject + '" and HEAD agree on');
    say('      every path that decides the tarball.');
    return 0;
  }
  say('FAIL  the release witness for ' + version + ' is STALE, so nothing should be');
  say('      published from this tree until it is cut again.');
  say('');
  say('      witness  ' + witness.sha.slice(0, 7) + ' "' + witness.subject + '"');
  if (result.committed.length) {
    say('      these paths decide what the tarball contains and moved AFTER that commit:');
    for (const p of result.committed) say('        ' + p);
  }
  if (result.dirty.length) {
    say('      and these are not even committed yet:');
    for (const p of result.dirty) say('        ' + p);
  }
  say('');
  say('      WHY IT MATTERS: npm never lets a version be republished, and');
  say('      scripts/verify-npm-publication.mjs compares the published tarball against the');
  say('      tree AT THE WITNESS. Publishing now would publish a tree nobody cut, and the');
  say('      gate would report the difference AFTER the irreversible act (PND-159).');
  say('      DO: commit what is pending, then cut the release again --');
  say('          git commit --allow-empty -m "release(' + version + '): <what it is>"');
  say('      DO NOT: publish and sort it out afterwards.');
  return 1;
}

async function fromRegistry(registry, name, timeoutMs) {
  const url = registry.replace(/\/+$/, '') + '/' + name.replace('/', '%2f');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'Cache-Control': 'no-cache' } });
    const text = await res.text();
    return { url, status: res.status, text };
  } finally {
    clearTimeout(t);
  }
}

async function main() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'runtime', 'package.json'), 'utf8'));
  const VERSION = pkg.version;
  const NAME = pkg.name;
  const HEAD = arg('--head', 'HEAD');
  const REGISTRY = arg('--registry', 'https://registry.npmjs.org');
  const ASSUME = process.argv.includes('--assume-unpublished');

  console.log('package     ' + NAME + '@' + VERSION);
  console.log('head        ' + HEAD);

  /* 1. does this gate have anything to say at all? */
  if (!ASSUME) {
    let res;
    try {
      res = await fromRegistry(REGISTRY, NAME, Number(arg('--timeout', '30000')));
    } catch (e) {
      console.error('FAIL  could not reach the registry at ' + REGISTRY + ': ' + e.message);
      console.error('      a registry that cannot be asked is never read as "not published yet":');
      console.error('      that is how a second copy of a version gets published. Same refusal as');
      console.error('      scripts/npm-publish-if-new.mjs, same reason.');
      process.exit(1);
    }
    if (res.status === 200) {
      let packument;
      try { packument = JSON.parse(res.text); }
      catch (e) {
        console.error('FAIL  the registry answer for ' + res.url + ' is not JSON: ' + e.message);
        process.exit(1);
      }
      if (Object.keys(packument.versions || {}).indexOf(VERSION) >= 0) {
        console.log('registry    already serves ' + VERSION);
        console.log('');
        console.log('This gate does not opine on a version that is already out: the tree advances');
        console.log('legitimately after a release, and scripts/verify-npm-publication.mjs owns that');
        console.log('state with the witness it resolves itself. Nothing to check.');
        return;
      }
      console.log('registry    does not serve ' + VERSION + ' yet');
    } else if (res.status === 404) {
      console.log('registry    does not know ' + NAME + ' yet');
    } else {
      console.error('FAIL  the registry answered HTTP ' + res.status + ' for ' + res.url);
      console.error('      not read as "not published yet" -- see the refusal above it.');
      process.exit(1);
    }
  } else {
    console.log('registry    not asked (--assume-unpublished)');
  }

  /* 2. the witness */
  const forced = arg('--witness', null);
  const witness = forced
    ? { sha: git(['rev-parse', forced]).trim(), subject: 'release(' + VERSION + ') [--witness ' + forced + ']' }
    : releaseCommit(VERSION, git);
  if (!witness) {
    console.log('witness     none: no "release(' + VERSION + ')" commit in the last 400 commits');
    console.log('');
    console.log('This gate does not opine without a witness: that refusal belongs to');
    console.log('scripts/npm-publish-if-new.mjs, which will not publish a version with no release');
    console.log('commit. Two programs refusing the same thing in different words is worse than one.');
    return;
  }
  console.log('witness     ' + witness.sha.slice(0, 7) + ' "' + witness.subject + '"');
  console.log('');

  /* 3. the comparison */
  const result = staleWitness({ witnessRef: witness.sha, headRef: HEAD });
  process.exit(report(result, VERSION, witness));
}

const INVOKED_DIRECTLY = process.argv[1]
  && process.argv[1].replace(/\\/g, '/').endsWith('scripts/check-release-witness.mjs');
if (INVOKED_DIRECTLY) {
  main().catch((e) => {
    console.error('FAIL  unexpected: ' + (e && e.message ? e.message : String(e)));
    process.exit(1);
  });
}
