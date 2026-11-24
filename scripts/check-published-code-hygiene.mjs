#!/usr/bin/env node
/* =====================================================================
   check-published-code-hygiene.mjs -- refuse published, EXECUTABLE code
   that carries something which should never have shipped in it.

   WHY THIS EXISTS. Measured 2026-11-24 (PND-071 / TF-E08), three
   separate things were true of code this tree serves:

     1. js/tester-report.js carried the owner's personal gmail address
        as the fallback destination for a tester's report -- name,
        email and free-form notes -- in published JavaScript, loaded by
        ten checklist pages. Harvestable by anything that reads a page,
        and the wrong destination regardless.
     2. ads-demo/atlas-pro/index.html carried the same address TWICE,
        as the default `seller_email` of a lead payload.
     3. the same file's two endpoint constants were exactly inverted --
        ENDPOINT_PRIMARY held the sandbox, ENDPOINT_SANDBOX held
        production -- so reports took a detour through a development
        host on a different domain before anything else was tried.

   Items 1 and 2 are the kind of thing that comes back: someone needs a
   working address during a debugging session, types theirs, and it
   ships. This refuses that, in code only.

   WHAT THIS DOES **NOT** CHECK, on purpose. Prose. Four published
   process documents under docs/ name that same address in their text
   -- one of them quoting the owner verbatim, three of them as live
   instructions to a tester. Rewriting a historical quote is worse than
   leaving it, and replacing the instructions needs an address only the
   owner can give; whether docs/ should be published at all is a
   separate open decision. So the scope here is EXECUTABLE code, which
   is where the harvesting and the wrong-destination risk actually
   live, and the prose is tracked in the pending registry instead of
   being quietly rewritten.

   Its red is scripts/test-published-code-hygiene.mjs.

   Usage:  node scripts/check-published-code-hygiene.mjs [--survey]
   Exit:   0 nothing found, 1 at least one finding
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SURVEY = process.argv.includes('--survey');

/* Directories that are not published executable code. */
const SKIP_DIRS = new Set([
  'node_modules', '.git', '.tmp', '.translation-parts', '.forge', '.yujin-forge',
  'test-results', 'playwright-report', '_deploy_stage', 'docs', 'i18n', 'guides',
  'rfcs', 'scripts', 'e2e', 'api',
]);

/* Only files a browser executes, or that a consumer installs. */
const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.php', '.ts']);

/* An inline <script> inside one of these IS executable code. */
const MARKUP_EXT = new Set(['.html', '.htm']);

/* Personal mailbox providers. A project address on the project's own
   domain is fine and is not matched here -- the finding is a PERSON's
   mailbox in code that anyone can read. */
const PERSONAL_MAIL = /[A-Za-z0-9._%+-]+@(?:gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|proton(?:mail)?|gmx|aol|yandex|mail)\.(?:com|net|org|co\.[a-z]{2}|[a-z]{2})\b/g;

/* Credential-shaped literals. Deliberately narrow: this gate refusing
   something harmless is how gates get switched off. */
const CREDENTIALS = [
  { name: 'an AWS access key id', rx: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'a GitHub token', rx: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { name: 'an npm token', rx: /\bnpm_[A-Za-z0-9]{36}\b/g },
  { name: 'a Slack token', rx: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: 'an OpenAI-style key', rx: /\bsk-[A-Za-z0-9]{32,}\b/g },
  { name: 'a private key block', rx: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g },
];

/* Findings this tree has looked at and accepted, each with its reason.
   A value here must still EXIST somewhere, or the exemption is stale
   and gets reported -- an allow-list that outlives its subject is just
   a hole. */
export const ACCEPTED = {
  'demo-leads@example.invalid':
    'the documented placeholder the atlas-pro demo sends when no ?seller= is given; .invalid is reserved by RFC 2606 and can never be a real mailbox',
};

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(path.join(dir, e.name), out);
    } else {
      const ext = path.extname(e.name).toLowerCase();
      if (CODE_EXT.has(ext) || MARKUP_EXT.has(ext)) out.push(path.join(dir, e.name));
    }
  }
  return out;
}

/* For markup, only what is inside a <script> counts. A mailto: link or
   an address in a paragraph is prose, and prose is out of scope. */
export function executablePartOf(file, src) {
  if (!MARKUP_EXT.has(path.extname(file).toLowerCase())) return src;
  let out = '';
  for (const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) out += m[1] + '\n';
  return out;
}

export function findingsIn(file, src) {
  const code = executablePartOf(file, src);
  const found = [];
  for (const m of code.matchAll(PERSONAL_MAIL)) {
    if (m[0] in ACCEPTED) continue;
    found.push({ what: 'a personal mailbox', value: m[0] });
  }
  for (const c of CREDENTIALS) {
    for (const m of code.matchAll(c.rx)) {
      if (m[0] in ACCEPTED) continue;
      found.push({ what: c.name, value: m[0].slice(0, 12) + '...' });
    }
  }
  return found;
}

function main() {
  const files = walk(ROOT);
  /* An empty scan is a refusal, not a pass. */
  if (files.length === 0) {
    console.log('REFUSED  no executable file was found to scan -- an empty scan is not a pass');
    return 1;
  }

  const problems = [];
  let scanned = 0;
  for (const file of files.sort()) {
    let src;
    try { src = fs.readFileSync(file, 'utf8'); } catch (_) { continue; }
    scanned++;
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    for (const f of findingsIn(file, src)) {
      problems.push(rel + ': ' + f.what + ' in executable code -- ' + f.value);
    }
  }

  /* And an exemption cannot outlive what it was about. */
  const allSrc = files.map((f) => {
    try { return executablePartOf(f, fs.readFileSync(f, 'utf8')); } catch (_) { return ''; }
  }).join('\n');
  for (const [value, why] of Object.entries(ACCEPTED)) {
    if (String(why).trim().length < 20) {
      problems.push('ACCEPTED: ' + value + ' is declared with no real reason');
    }
    if (!allSrc.includes(value)) {
      problems.push('ACCEPTED: ' + value + ' is declared but appears nowhere -- stale exemption');
    }
  }

  console.log('published code hygiene -- ' + scanned + ' executable file(s) scanned');
  if (problems.length === 0) {
    console.log('  no personal mailbox and no credential-shaped literal in published code');
    return 0;
  }
  console.log('  ' + problems.length + ' finding(s):');
  for (const p of problems) console.log('    - ' + p);
  if (SURVEY) {
    console.log('\n--survey: reporting only, not failing');
    return 0;
  }
  console.log('\nPublished code hygiene gate FAILED.');
  console.log('A reader of a published page should not be able to harvest a person,');
  console.log('and a credential in shipped code is already spent.');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
export { main };
