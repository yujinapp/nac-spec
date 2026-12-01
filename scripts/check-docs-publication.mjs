#!/usr/bin/env node
/* =====================================================================
   check-docs-publication.mjs -- refuse a tree that would publish a
   process document, and emit the rsync filter that makes the docs
   directory DEFAULT-DENY.

   WHY THIS EXISTS. Measured 2026-11-25 against a clean checkout of
   HEAD: docs/ held 76 files, the site declared 8 of them in its own
   sitemap, 5 more were excluded by name in the deploy workflow, and
   the rest were uploaded on every deploy and served at an unlinked but
   guessable URL -- the reading of the system, the session handoffs,
   the launch plans, the tester instructions (three of which tell a
   tester to mail a file to the owner's personal address) and the
   owner's decision log, which quotes him verbatim. 123 files of pilot
   screenshots under evidence/ went up the same way.

   That was not a bug: the open question was WHAT must be public, so no
   gate could be built without nailing down the wrong criterion. The
   owner answered it on 2026-11-25 (docs/DECISIONS.md D-24, verbatim:
   "Por ahora seran publicos solo los 9 que enlaza el sitio"), and this
   file is that answer made mechanical.

   THE CRITERION, and it is the owner's, not an inference. A document
   under docs/ is public when the SITE ITSELF points a reader at it:
   the eight HTML documents its sitemap declares, plus the one the
   normative text names as a procedure (docs/TRANSLATION_PASS.md,
   SPEC.md on the per-locale store). Nine families. Everything else
   under docs/ -- and the translated mirror under i18n/<loc>/docs/ of
   anything outside those nine -- stops being uploaded, and the URLs
   that WERE served are redirected to the landing by .htaccess, because
   working agreement rule 17 says what is published is not deleted, it
   is redirected.

   WHY A FAMILY AND NOT A FILENAME. Each public document exists as a
   pair (ACCESSIBILITY.md renders to ACCESSIBILITY.html) and is
   mirrored under i18n/<loc>/docs/. A per-file list would have
   de-published a document and left its seven translations up, which is
   the same leak with an accent.

   WHAT THIS CHECKS.
     1. every declared family resolves to a real file under docs/
        (a dead entry means the list stopped describing the tree)
     2. the emitted filter is DEFAULT-DENY: the catch-all is there, and
        every allow rule belongs to a declared family
     3. the deploy workflow actually CONSUMES the emitted filter, and
        does not carry hand-maintained per-name excludes for docs/ any
        more -- producer/consumer symmetry: this list is the only
        producer of that decision
     4. no page this tree publishes links a docs/ file this filter
        excludes, beyond the set measured when the decision was taken
        and frozen below. A NEW one refuses.
     5. the five process documents that used to be excluded BY HAND
        (the working agreement, the recovered map, the living state,
        the discrepancy sheet, the decision log) are excluded by the
        whitelist, so removing those hand-written lines did not reopen
        what they closed
     6. .htaccess carries the redirect for what stopped being served
     7. no file this tree uploads carries a personal (free-mail)
        address. That is the regression guard for the finding that made
        the decision urgent, and its baseline is a measured zero.

   Its red is scripts/test-docs-publication.mjs.

   Usage:  node scripts/check-docs-publication.mjs [--survey]
           node scripts/check-docs-publication.mjs --emit-filter
   Exit:   0 nothing would be published that should not be, 1 otherwise
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SURVEY = process.argv.includes('--survey');
const EMIT = process.argv.includes('--emit-filter');

/* The TEN. Eight are what sitemap.xml declares (scripts/build-sitemap.mjs,
   the 'doc' rows); the ninth is what SPEC.md names as the translation
   procedure; the tenth was added 2026-11-27 closing PND-126 and is in
   the sitemap too, so the rule D-24 states -- public is what the site
   signals a reader -- stays literally true.

   WHY THE TENTH. The accessibility contract and the coverage matrix
   are published, and both of them say the MAN column is executable as
   docs/HUMAN_OK_CHECKLIST.md: eight locales, sixteen links, all of
   them answering with a 301 to the landing since D-24. An
   accessibility contract that cites a checklist nobody can open is a
   weaker contract, and the alternative -- turning sixteen citations
   into plain text -- repairs the link by removing the document from
   the reader. Measured before adding it: no personal address, no
   commercial reading, nothing internal; it is a testing checklist
   dated 2026-05-11 and it says so in its own header.

   Adding a name here PUBLISHES a document: it is the whole decision,
   in one place, and the only producer of it. */
export const PUBLIC_DOC_FAMILIES = [
  'ACCESSIBILITY',                 /* sitemap, 0.6 -- the accessibility contract */
  'NAC_INTEROP_MCP',               /* sitemap, 0.6 -- how MCP hosts interoperate */
  'CASE_STUDIES_DISCOVERY',        /* sitemap, 0.5 -- the case studies */
  'NAC_TEST_MANUAL',               /* sitemap, 0.5 -- the testing manual */
  'TEST_COVERAGE_MATRIX',          /* sitemap, 0.5 -- the coverage matrix */
  'RFC_V24-04',                    /* sitemap, 0.5 -- the RFC the contract API names */
  'COVERAGE_REPORT_2026_05_10',    /* sitemap, 0.4 -- the coverage report */
  'NAC_V22_ROADMAP',               /* sitemap, 0.4 -- the roadmap ABOUT.html points at */
  'TRANSLATION_PASS',              /* SPEC.md: "the procedure is docs/TRANSLATION_PASS.md" */
  'HUMAN_OK_CHECKLIST',            /* sitemap, 0.4 -- cited by ACCESSIBILITY and TEST_COVERAGE_MATRIX (PND-126) */
];

/* The suffixes a public family may publish. Explicit so a new sibling
   (say ACCESSIBILITY.internal.md) does not ride along on a wildcard. */
export const PUBLIC_SUFFIXES = ['.md', '.html'];

/* The five documents the workflow used to exclude by hand. Kept here
   as an assertion, not as a rule: the whitelist already excludes them,
   and check 5 proves it still does. */
export const FORMERLY_HAND_EXCLUDED = [
  'docs/WORKING_AGREEMENT.md',
  'docs/SEMANTIC_TREE.md',
  'docs/STATUS.md',
  'docs/DISCREPANCIES.md',
  'docs/DECISIONS.md',
];

/* Links from a published page to a document that stops being
   published, measured 2026-11-25 when the decision was taken. These
   become redirects to the landing, not 404s (.htaccess), and they are
   frozen here so a NEW one -- a page written tomorrow that points at
   an internal document -- refuses the push instead of shipping a
   dangling link. Tracked for repair in the pending registry. */
export const KNOWN_LINKS_TO_UNPUBLISHED = [
  /* EMPTY since 2026-11-27, and that is the close of PND-126. The
     nine entries this list carried were repaired in two different
     ways, because they were two different problems:

       - the human-OK checklist (eight of the nine) is now PUBLISHED,
         as the tenth family above. The two public documents that cite
         it keep their link, and the link resolves.
       - the May launch plan (the ninth) is NOT published and must not
         be: it carries the owner's personal address, which is the
         finding that made D-24 urgent. Its sixteen citations stopped
         being links and became the document's repository path, by
         scripts/normalize-unpublished-links.mjs -- a re-runnable
         producer, not thirty-two hand edits, because these manuals
         have no generator in this repository and a hand edit is how
         the orphaned May translations happened (D-05).

     The list stays, and stays checked in both directions: a page
     written tomorrow that links an unpublished document refuses the
     push, and an entry here that nothing links any more also
     refuses. Empty is a state, not an absence. */
];

/* Free-mail address shapes. The owner's own address was published in
   four documents (eight files with their renders) until this decision
   took them off the server; measured after it, zero published file
   carries one. The pattern is deliberately GENERIC -- this script is
   itself published, so writing the address down here to look for it
   would be the leak it prevents. */
const FREEMAIL = /[A-Za-z0-9._%+-]+@(?:gmail|hotmail|outlook|yahoo|protonmail|proton)\.[a-z.]+/;

/* Directories the deploy never uploads anyway, so a link into them is
   somebody else's gate (check-tree-links.mjs) and not this one's. */
const NOT_DEPLOYED = [
  '.git/', '.github/', 'node_modules/', 'docs/internal/', 'e2e/',
  'packages/', '.forge/', '_deploy_stage/', 'evidence/',
];

export function isPublicDocPath(rel) {
  const m = /^(?:docs|i18n\/[^/]+\/docs)\/(.+)$/.exec(rel);
  if (!m) return null;                       /* not a docs path at all */
  const leaf = m[1];
  if (leaf.includes('/')) return false;      /* docs/internal/..., subdirs */
  for (const fam of PUBLIC_DOC_FAMILIES) {
    for (const suf of PUBLIC_SUFFIXES) {
      if (leaf === fam + suf) return true;
    }
  }
  return false;
}

export function emitFilter() {
  const lines = [
    '# GENERATED by scripts/check-docs-publication.mjs --emit-filter.',
    '# Do not hand-edit: the list of public documents lives in that',
    '# script, which is the only producer of owner decision D-24.',
    '#',
    '# Default-deny: a document under docs/ is uploaded only if it is',
    '# named here, so the NEXT internal document is unpublished by',
    '# omission instead of by somebody remembering a rule.',
  ];
  for (const fam of PUBLIC_DOC_FAMILIES) {
    for (const suf of PUBLIC_SUFFIXES) {
      lines.push('+ /docs/' + fam + suf);
      lines.push('+ /i18n/*/docs/' + fam + suf);
    }
  }
  lines.push('- /docs/**');
  lines.push('- /i18n/*/docs/**');
  return lines.join('\n') + '\n';
}

function treeFiles() {
  /* Read the tree from disk rather than from git: the gate has to be
     true of what rsync would walk, and rsync walks the working tree. */
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (NOT_DEPLOYED.some((d) => (r + '/').startsWith(d))) continue;
      if (e.name === '.git' || e.name === 'node_modules' || e.name === '.tmp'
          || e.name === '.yujin-forge') continue;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push(r);
    }
  };
  walk(ROOT, '');
  return out;
}

function linksOf(rel) {
  let txt;
  try { txt = fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return []; }
  const out = [];
  const re = /(?:href|src)\s*=\s*"([^"]+)"|\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(txt))) {
    let u = m[1] || m[2];
    if (!u) continue;
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u)) continue;
    u = u.split('#')[0].split('?')[0];
    if (!u) continue;
    let r;
    if (u.startsWith('/')) {
      if (!u.startsWith('/nac-spec/')) continue;   /* the mount gate's business */
      r = u.slice('/nac-spec/'.length);
    } else {
      r = path.posix.normalize(path.posix.join(path.posix.dirname(rel), u));
    }
    if (!r || r.startsWith('..')) continue;
    out.push(r);
  }
  return out;
}

export function audit() {
  const problems = [];
  const files = treeFiles();
  const present = new Set(files);

  /* 1. no dead entry */
  for (const fam of PUBLIC_DOC_FAMILIES) {
    const any = PUBLIC_SUFFIXES.some((s) => present.has('docs/' + fam + s));
    if (!any) {
      problems.push('declared public but no such document in docs/: ' + fam
        + ' (the list stopped describing the tree)');
    }
  }

  /* 2. the emitted filter is default-deny and says nothing else */
  const rules = emitFilter().split('\n').filter((l) => /^[+-] /.test(l));
  if (!rules.includes('- /docs/**') || !rules.includes('- /i18n/*/docs/**')) {
    problems.push('the emitted filter has no catch-all: it would publish docs/ by default');
  }
  for (const r of rules) {
    if (!r.startsWith('+ ')) continue;
    const pat = r.slice(2);
    const leaf = pat.replace(/^\/docs\//, '').replace(/^\/i18n\/\*\/docs\//, '');
    if (leaf === pat || isPublicDocPath('docs/' + leaf) !== true) {
      problems.push('the emitted filter allows something that is not a declared public document: ' + pat);
    }
  }

  /* 3. producer/consumer symmetry with the deploy workflow */
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
  if (!/check-docs-publication\.mjs --emit-filter/.test(yml)) {
    problems.push('deploy.yml never emits the filter: the decision would not reach rsync');
  }
  /* The staging step, sliced at its own BOUNDARY and not at a character
     count. Until 2026-12-01 this read `yml.slice(stageAt, stageAt + 8000)`,
     and that day PND-185 added sixteen excludes plus their comment to the
     step: the `--filter` line and the /evidence/ exclude fell PAST the
     window, so this gate reported that the deploy had stopped merging the
     filter and had stopped excluding the pilot screenshots -- neither of
     which was true. A measuring tool whose reach is a magic number
     reports on a step that it cannot see all of, which is the one thing
     this gate exists to refuse in the deploy. The end is the next step
     header, so the slice is the step, however long it grows. */
  const stageAt = yml.indexOf('Stage files for upload');
  const stageEnd = stageAt < 0 ? -1 : yml.indexOf('\n      - name:', stageAt);
  const stage = stageAt < 0 ? '' : yml.slice(stageAt, stageEnd < 0 ? undefined : stageEnd);
  if (!/--filter=['"]?\. _deploy_docs\.filter/.test(stage)) {
    problems.push('the staging step does not merge _deploy_docs.filter into rsync');
  }
  const handExcludes = [...stage.matchAll(/--exclude='([^']*)'/g)].map((m) => m[1])
    .filter((p) => /docs\//.test(p) && p !== '/docs/internal/');
  if (handExcludes.length) {
    problems.push('the staging step still excludes docs/ files by hand (' + handExcludes.join(', ')
      + '): two producers of the same decision, which is what this gate exists to end');
  }
  if (!/--exclude='\/evidence\/'/.test(stage)) {
    problems.push('the staging step does not exclude /evidence/: 123 pilot screenshots are not product');
  }

  /* 4. no new link into what stopped being published */
  const known = new Set(KNOWN_LINKS_TO_UNPUBLISHED);
  const stale = new Map();
  for (const f of files) {
    if (!/\.(html|php|md)$/i.test(f)) continue;
    /* an unpublished page's own links are not published either */
    if (isPublicDocPath(f) === false) continue;
    for (const target of linksOf(f)) {
      if (isPublicDocPath(target) !== false) continue;
      if (!present.has(target)) continue;      /* missing target: check-tree-links' business */
      if (!stale.has(target)) stale.set(target, []);
      stale.get(target).push(f);
    }
  }
  for (const [target, from] of stale) {
    if (!known.has(target)) {
      problems.push('a published page links a document that is NOT published: ' + target
        + ' (from ' + from.slice(0, 3).join(', ') + ') -- either publish it or stop linking it');
    }
  }
  for (const t of known) {
    if (!stale.has(t)) {
      problems.push('declared as a known dangling link but nothing links it any more: ' + t
        + ' (remove it from KNOWN_LINKS_TO_UNPUBLISHED)');
    }
  }

  /* 5. the five that used to be excluded by hand are still out */
  for (const p of FORMERLY_HAND_EXCLUDED) {
    if (isPublicDocPath(p) !== false) {
      problems.push('a process document is now PUBLIC: ' + p
        + ' -- the whitelist must keep covering what the hand-written excludes covered');
    }
  }

  /* 6. the redirect for what stopped being served */
  const ht = fs.readFileSync(path.join(ROOT, '.htaccess'), 'utf8');
  const hasRule = /RewriteRule\s+\^\(docs\//.test(ht)
    && /REQUEST_FILENAME\}\s+!-f/.test(ht)
    && /\[R=301/.test(ht);
  if (!hasRule) {
    problems.push('.htaccess has no redirect for a de-published docs URL: '
      + 'working agreement rule 17 -- what is published is not deleted, it is redirected');
  }

  /* 7. nothing that goes up carries a personal address */
  const uploaded = files.filter((f) => isPublicDocPath(f) !== false);
  let scanned = 0;
  for (const f of uploaded) {
    if (!/\.(md|html|php|js|mjs|json|txt|xml|css|svg)$/i.test(f)) continue;
    scanned++;
    let txt;
    try { txt = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; }
    if (FREEMAIL.test(txt)) {
      problems.push('a file that would be uploaded carries a personal address: ' + f);
    }
  }

  const publicFiles = files.filter((f) => isPublicDocPath(f) === true);
  const withheld = files.filter((f) => isPublicDocPath(f) === false);
  return { problems, publicFiles, withheld, stale, scanned };
}

function main() {
  if (EMIT) {
    process.stdout.write(emitFilter());
    return 0;
  }
  const { problems, publicFiles, withheld, stale, scanned } = audit();
  console.log('docs publication -- ' + PUBLIC_DOC_FAMILIES.length + ' public families, '
    + publicFiles.length + ' file(s) uploaded, ' + withheld.length + ' withheld ('
    + stale.size + ' of them still linked, redirected to the landing); '
    + scanned + ' uploaded file(s) read for a personal address');

  if (SURVEY) {
    for (const f of publicFiles) console.log('  up  ' + f);
    for (const [t, from] of stale) console.log('  red ' + t + '  <- ' + from.join(', '));
  }
  if (problems.length === 0) {
    console.log('  what docs/ publishes is what the site declares, and nothing else');
    return 0;
  }
  console.log('  ' + problems.length + ' problem(s):');
  for (const p of problems) console.log('    - ' + p);
  if (SURVEY) {
    console.log('\n--survey: reporting only, not failing');
    return 0;
  }
  console.log('\nDocs publication gate FAILED (owner decision D-24, 2026-11-25).');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
export { main };
