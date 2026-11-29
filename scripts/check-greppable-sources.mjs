#!/usr/bin/env node
/* =====================================================================
   check-greppable-sources.mjs -- a tracked SOURCE file that git calls
   binary is a file every ad-hoc measurement of this tree silently
   skips. This confronts the two declarations of that fact: the bytes
   on disk, and what .gitattributes says about them. (PND-173)

   WHY THIS EXISTS, measured and not argued. On 2026-11-28 a session
   verified an external claim about role usage and three recipes gave
   three different numbers:

     git grep -oE 'data-nac-role="..."' -- '*.html' '*.php' ...   67990
     the same command with -a (binary as text)                    68004
     this project's own producer, reading with fs                 64552

   68004 - 15 + 1 = 67990. It reconciled to the byte, and the cause
   was ONE file: scripts/build-spec-html.mjs carries four NUL bytes
   as deliberate sentinels (it marks the code spans it pulls out
   before escaping HTML), so git classifies it as binary and prints
   ONE line -- "Binary file ... matches" -- instead of its fifteen
   matches.

   WHY THAT IS NOT COSMETIC. The file git was skipping is THE
   GENERATOR of the 273 generated pages of this site: the single
   producer of most of the markup this project publishes. Any ad-hoc
   measurement of the vocabulary -- a session's, an owner's question,
   an outside audit's -- measured the biggest producer of markup in
   the tree as if it did not exist. The project's own gates are NOT
   affected (check-role-registries.mjs reads with fs and parses), so
   this trap hits exactly the measurements nobody can re-run later.

   WHAT THE FIX IS, and why it is not "change the sentinel". NUL is
   the correct sentinel precisely because it CANNOT appear in the
   normative text; replacing it with a printable marker would trade a
   measurement trap for a correctness risk, and an exotic marker
   would put a non-ASCII byte into published code. Instead the file
   DECLARES itself text in .gitattributes:

     scripts/build-spec-html.mjs diff

   Measured before and after on 2026-11-28:
     before   git grep -oE ... -- scripts/build-spec-html.mjs  ->  "Binary file ... matches"
     after    the same command                                 ->  15 matches
   and over the whole tree the two recipes now agree: 68007 == 68007,
   where before they differed by 14.

   WHAT THIS GATE REFUSES, and why each one:
     1. a tracked text-extension file carrying NUL in the window git
        actually reads, with NO diff attribute. That is the defect
        above, arriving again in another file.
     2. a diff declaration for a file that carries no NUL -- a stale
        exception, the same rule the other gates of this chain apply
        to their own exception tables.
     3. a walk that read ZERO files. "No findings" and "I looked at
        nothing" print the same line otherwise; that is the
        no_lintable_files lesson of the published lint (PND-134).

   THE WINDOW IS MEASURED, NOT ASSUMED. git decides binary by looking
   for NUL in the first 8000 bytes only. Measured the same day in a
   throwaway repository: a NUL at byte 20 gave "Binary file early.txt
   matches"; the same needle after a NUL at byte 9000 gave
   "late.txt:needle". So this gate reads the same 8000-byte window git
   does, and a NUL past it is correctly NOT a finding.

   WHAT THIS GATE DOES NOT CLOSE, said out loud: plain grep (not git)
   has its own binary rule and does not read .gitattributes, so an
   ad-hoc grep over the working tree still skips the file. For those,
   grep -a is the answer, and the refusal below says so.

   Its red is scripts/test-greppable-sources.mjs.

   Usage:  node scripts/check-greppable-sources.mjs [--survey]
   Exit:   0 every tracked source is greppable or declared, 1 it is not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** The window git itself reads before deciding a blob is binary. */
export const NUL_WINDOW = 8000;

/** Extensions that are SOURCE: a NUL in one of these is the trap.
    Deliberately not "everything that is not a known binary": a new
    binary extension would then arrive as a false refusal. */
export const TEXT_EXT = [
  '.mjs', '.cjs', '.js', '.json', '.md', '.html', '.htm', '.php',
  '.css', '.ts', '.tsx', '.jsx', '.yml', '.yaml', '.txt', '.xml',
  '.svg', '.sh', '.err', '.log', '.map',
];

/**
 * The audit, over injected data so its red can plant a tree.
 * files: [{ path, nuls, diffAttr }] where nuls is the NUL count in
 * the first NUL_WINDOW bytes and diffAttr is 'set' | 'unset' |
 * 'unspecified', as git check-attr reports it.
 */
export function audit(files) {
  const problems = [];
  const notes = [];
  const fail = (what, detail) => problems.push({ what, detail });
  const ok = (what, detail) => notes.push({ what, detail });

  if (!Array.isArray(files) || files.length === 0) {
    fail('the walk read ZERO tracked source files',
      'a tree with no source is not a tree this gate can pass: "no findings" and "I looked at'
      + ' nothing" print the same line, which is the defect PND-134 found in the published lint.');
    return { problems, notes };
  }

  for (const f of files) {
    const carries = (f.nuls || 0) > 0;
    const declared = f.diffAttr === 'set';
    if (carries && !declared) {
      fail('a tracked source file git classifies as BINARY',
        f.path + ' carries ' + f.nuls + ' NUL byte(s) in the first ' + NUL_WINDOW
        + ', so git grep prints "Binary file ... matches" instead of its matches and every'
        + ' ad-hoc measurement of this tree skips the file in silence. THE WAY OUT: declare it'
        + ' text in .gitattributes with the line "' + f.path + ' diff" (and say WHY the NUL is'
        + ' there), or remove the NUL. For a plain grep, which does not read .gitattributes,'
        + ' the answer is grep -a.');
      continue;
    }
    if (!carries && declared) {
      fail('a stale diff declaration',
        f.path + ' is declared text in .gitattributes and carries no NUL byte in the first '
        + NUL_WINDOW + '. An exception that outlives its reason is how the next reader learns'
        + ' to ignore the table. Remove the line.');
      continue;
    }
    if (carries && declared) {
      ok('carries NUL and is declared text', f.path + ' (' + f.nuls + ' NUL)');
    }
  }
  return { problems, notes };
}

/* ---- the tree ---------------------------------------------------- */

export function trackedSources(root) {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 1 << 26 })
    .toString('utf8').split('\0').filter(Boolean);
  return out.filter((rel) => {
    const low = rel.toLowerCase();
    return TEXT_EXT.some((ext) => low.endsWith(ext));
  });
}

export function nulsOf(root, rel) {
  let fd;
  try {
    fd = fs.openSync(path.join(root, rel), 'r');
  } catch (_) {
    return 0; /* a tracked file missing from the worktree is another gate's finding */
  }
  try {
    const buf = Buffer.alloc(NUL_WINDOW);
    const n = fs.readSync(fd, buf, 0, NUL_WINDOW, 0);
    let count = 0;
    for (let i = 0; i < n; i += 1) if (buf[i] === 0) count += 1;
    return count;
  } finally {
    fs.closeSync(fd);
  }
}

/** What git itself resolves the diff attribute to, for the paths asked. */
export function diffAttrs(root, rels) {
  if (!rels.length) return {};
  const res = {};
  const CHUNK = 300;
  for (let i = 0; i < rels.length; i += CHUNK) {
    const slice = rels.slice(i, i + CHUNK);
    const out = execFileSync('git', ['check-attr', '-z', 'diff', '--'].concat(slice),
      { cwd: root, maxBuffer: 1 << 26 }).toString('utf8').split('\0');
    /* -z emits path, attr, value triples. */
    for (let k = 0; k + 2 < out.length; k += 3) res[out[k]] = out[k + 2];
  }
  return res;
}

/** The paths .gitattributes names explicitly with a diff attribute. */
export function declaredText(root) {
  const p = path.join(root, '.gitattributes');
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .filter((l) => /(^|\s)diff(\s|$)/.test(l))
    .map((l) => l.split(/\s+/)[0])
    .filter((pat) => !pat.includes('*'));
}

function main() {
  const survey = process.argv.includes('--survey');
  const rels = trackedSources(ROOT);
  if (!rels.length) {
    process.stderr.write('greppable sources: REFUSED -- the walk read ZERO tracked source files\n');
    process.exit(1);
  }
  const named = declaredText(ROOT);
  /* check-attr is asked only about the files that could matter, plus
     every file the attributes file names, so a stale declaration is
     visible even when its file carries no NUL. */
  const candidates = rels.filter((r) => nulsOf(ROOT, r) > 0 || named.includes(r));
  const attrs = diffAttrs(ROOT, candidates);
  const files = candidates.map((r) => ({
    path: r, nuls: nulsOf(ROOT, r), diffAttr: attrs[r] || 'unspecified',
  }));
  /* An empty candidate list is a PASS, not the fail-closed case: the
     walk is what has to be non-empty, and it was checked above. */
  const res = files.length ? audit(files) : { problems: [], notes: [] };

  if (survey) {
    for (const n of res.notes) process.stdout.write('  ok    ' + n.what + ': ' + n.detail + '\n');
  }
  if (res.problems.length) {
    process.stderr.write('greppable sources: REFUSED -- ' + res.problems.length + ' finding(s)\n');
    for (const p of res.problems) {
      process.stderr.write('  FAIL  ' + p.what + '\n        ' + p.detail + '\n');
    }
    process.exit(1);
  }
  const bearing = files.filter((f) => f.nuls > 0);
  process.stdout.write('greppable sources OK: ' + rels.length + ' tracked source files, '
    + bearing.length + ' carry NUL bytes and every one is declared text'
    + (bearing.length ? ' (' + bearing.map((f) => f.path + ': ' + f.nuls).join(', ') + ')' : '')
    + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
