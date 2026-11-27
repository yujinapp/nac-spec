#!/usr/bin/env node
/* =====================================================================
   normalize-unpublished-links.mjs -- a link from a published page to a
   document this tree does NOT publish stops being a link and becomes
   the document's NAME.

   WHY THIS EXISTS (PND-126). Owner decision D-24 made the default
   under docs/ DENY: public is what the site signals, and nothing else.
   Its own gate then found what the decision left behind -- NINE links
   living in pages that are STILL published and pointing at documents
   that stopped being. `.htaccess` sends them to the landing with a
   301, so a reader clicks expecting a document and arrives at the home
   page with no explanation. Better than a 404 and worse than an
   honest sentence.

   WHY A SCRIPT AND NOT THIRTY-TWO HAND EDITS. The pages are
   hand-written manuals in eight locales, and their generator is not
   in this repository. Hand-editing them produces files nobody can
   reproduce -- the exact shape of the orphaned May translations that
   decision D-05 had to clean up. So this script IS the producer of
   the repair: deterministic, idempotent, re-runnable. Run it twice
   and the second pass reports nothing.

   WHAT IT CHANGES, and nothing else:
     1. a markdown link whose target is an unpublished docs/ file
        becomes inline code with the document's repository path:
          [X.md](X.md) -- note      ->  `docs/X.md` -- note
     2. the same link in HTML becomes a <span> that KEEPS the
        element's data-nac-id and carries data-nac-role="value":
          <a href="X.md" data-nac-id="p.link.25" data-nac-role="action"
             data-nac-action="open">X.md</a>
          ->
          <span data-nac-id="p.link.25" data-nac-role="value">docs/X.md</span>

   WHY A SPAN AND NOT A DELETION, which is the decision inside this
   script: the id stays painted, so the id inventory of the page does
   not move and neither check-page-ids.mjs nor the browser parity
   check has to be told about this repair. And the ROLE is the honest
   part -- `action` with `data-nac-action="open"` promised an agent
   that the target opens, which was the lie; `value` says it is a name
   on the page. Both roles are declared in SPEC.md section 1.

   WHAT IT DOES NOT TOUCH:
     * a link to a document that IS published -- and "published" is
       ASKED of check-docs-publication.mjs, the single producer of
       that decision, rather than copied into a list here
     * a mention that is already plain text or inline code -- which is
       why it is idempotent
     * anything inside <pre>, <code> or a comment: a page DOCUMENTING
       a link is not making one
     * the document it points at. The May launch plan is not published
       and must not be: it carries the owner's personal address, which
       is the finding that made D-24 urgent.

   Its red is scripts/test-normalize-unpublished-links.mjs.

   Usage:  node scripts/normalize-unpublished-links.mjs [--write] [file ...]
   Exit:   0 planned / applied cleanly, 1 a file is not a fixed point
   ASCII-only.
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PUBLIC_SUFFIXES, isPublicDocPath } from './check-docs-publication.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* WHAT COUNTS AS A LINK TO REPAIR, decided here and not read from a
   list: every link a PUBLISHED page makes to a docs/ document the
   publication decision EXCLUDES. The decision itself lives in one
   place -- PUBLIC_DOC_FAMILIES in check-docs-publication.mjs -- and
   this asks it, through the same predicate the gate uses.

   A frozen list of nine paths would have been the other way, and it
   is the wrong way twice: it goes stale the moment a page adds a
   link, and it cannot tell "this document stopped being published"
   from "this link was always broken". Asking the decision makes this
   script keep working after the decision changes, which is the whole
   point of a producer. */

/* Where a relative href lands, as a repository path. Returns null for
   anything that is not a local file reference (an anchor, a mailto, a
   full URL). */
function resolveHref(fromRel, href) {
  const h = String(href || '').trim();
  if (!h || h.startsWith('#') || /^[a-z]+:/i.test(h) || h.startsWith('//')) return null;
  const clean = h.split('#')[0].split('?')[0];
  if (!clean) return null;
  const base = fromRel.split('/').slice(0, -1);
  const parts = clean.startsWith('/') ? clean.slice(1).split('/') : base.concat(clean.split('/'));
  const out = [];
  for (const seg of parts) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') {
      /* A `..` with nothing left to pop CLIMBS OUT of the repository,
         and clamping it at the root is how a rewriter edits the wrong
         link: `../../../docs/X.md` written in a page that lives one
         level deep would resolve to docs/X.md and get repaired, when
         it points somewhere this tree does not own. Found by
         scripts/test-normalize-unpublished-links.mjs before the
         script was believed. */
      if (!out.length) return null;
      out.pop();
      continue;
    }
    out.push(seg);
  }
  return out.join('/');
}

/* True when the target is a docs/ document this tree does not publish.
   Anything outside docs/ (SPEC.md, SECURITY.md, a demo) is somebody
   else's gate -- check-tree-links.mjs -- and not this script's. */
export function isUnpublishedDoc(target) {
  if (!target) return false;
  if (!/(^|\/)docs\//.test(target)) return false;
  if (/(^|\/)docs\/internal\//.test(target)) return true;
  const ext = (target.match(/\.[a-z0-9]+$/i) || [''])[0];
  if (PUBLIC_SUFFIXES.indexOf(ext) < 0) return false;
  return isPublicDocPath(target) === false;
}

/* The repository path a reader should see instead of the dead link.
   The .md form on purpose: it is the file that exists in the
   repository, and the reader who wants it is going to the repository. */
function repoPathOf(target) {
  const base = target.split('/').pop();
  const fam = base.replace(/\.[a-z0-9]+$/i, '');
  return 'docs/' + fam + '.md';
}

/* Every region of the source that must be left alone: a page that
   DOCUMENTS a link is not making one. */
function protectedRanges(src) {
  const out = [];
  const rx = /<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|```[\s\S]*?```/gi;
  let m;
  while ((m = rx.exec(src)) !== null) out.push([m.index, m.index + m[0].length]);
  return out;
}

function inProtected(ranges, at) {
  for (const [a, b] of ranges) if (at >= a && at < b) return true;
  return false;
}

/* ---- the plan ----------------------------------------------------- */

export function planFor(src, rel) {
  const edits = [];
  const ranges = protectedRanges(src);
  const isHtml = /\.html?$/i.test(rel || '');

  if (isHtml) {
    /* <a ... href="X" ...>TEXT</a>, attributes in any order. */
    const rx = /<a\s([^>]*)>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = rx.exec(src)) !== null) {
      if (inProtected(ranges, m.index)) continue;
      const attrs = m[1];
      const hrefM = /href="([^"]*)"/i.exec(attrs);
      if (!hrefM) continue;
      const target = resolveHref(rel, hrefM[1]);
      if (!isUnpublishedDoc(target)) continue;
      const idM = /data-nac-id="([^"]+)"/.exec(attrs);
      const keep = idM ? ' data-nac-id="' + idM[1] + '"' : '';
      edits.push({
        at: m.index,
        length: m[0].length,
        from: m[0],
        to: '<span' + keep + ' data-nac-role="value">' + repoPathOf(target) + '</span>',
        kind: 'html',
        target,
      });
    }
  } else {
    /* [TEXT](X) */
    const rx = /\[([^\]\n]*)\]\(([^)\s]+)\)/g;
    let m;
    while ((m = rx.exec(src)) !== null) {
      if (inProtected(ranges, m.index)) continue;
      const target = resolveHref(rel, m[2]);
      if (!isUnpublishedDoc(target)) continue;
      edits.push({
        at: m.index,
        length: m[0].length,
        from: m[0],
        to: '`' + repoPathOf(target) + '`',
        kind: 'md',
        target,
      });
    }
  }
  return edits.sort((a, b) => a.at - b.at);
}

export function applyPlan(src, edits) {
  let out = src;
  for (const e of [...edits].sort((a, b) => b.at - a.at)) {
    out = out.slice(0, e.at) + e.to + out.slice(e.at + e.length);
  }
  return out;
}

export function normalize(src, rel) {
  return applyPlan(src, planFor(src, rel));
}

/* Which files to walk: every .md / .html under docs/ and
   i18n/<loc>/docs/, which is where these manuals live. */
export function pagesOf(root) {
  const out = [];
  const dirs = [path.join(root, 'docs')];
  const i18n = path.join(root, 'i18n');
  if (fs.existsSync(i18n)) {
    for (const loc of fs.readdirSync(i18n)) {
      const d = path.join(i18n, loc, 'docs');
      if (fs.existsSync(d) && fs.statSync(d).isDirectory()) dirs.push(d);
    }
  }
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const name of fs.readdirSync(d)) {
      /* docs/internal/ is not published and not walked: a working
         document is allowed to link whatever it likes. */
      if (name === 'internal') continue;
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) continue;
      if (!/\.(md|html?)$/i.test(name)) continue;
      const rel = path.relative(root, abs).split(path.sep).join('/');
      /* ONLY PUBLISHED PAGES, which is the scope of PND-126: a page
         the deploy does not upload can link whatever it likes, and
         its reader is reading it in the repository. The same
         predicate the gate uses, from the same module. */
      if (isPublicDocPath(rel) === false) continue;
      out.push(rel);
    }
  }
  return out;
}

/* ---- the script ---- */
const INVOKED_DIRECTLY = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (INVOKED_DIRECTLY) {
  const argv = process.argv.slice(2);
  const write = argv.includes('--write');
  const explicit = argv.filter((a) => !a.startsWith('--'));
  const targets = explicit.length
    ? explicit.map((p) => path.relative(ROOT, path.resolve(p)).split(path.sep).join('/'))
    : pagesOf(ROOT).sort();

  let touched = 0;
  let changed = 0;
  let broken = 0;

  for (const rel of targets) {
    const abs = path.join(ROOT, rel);
    const src = fs.readFileSync(abs, 'utf8');
    const edits = planFor(src, rel);
    if (!edits.length) continue;
    const out = applyPlan(src, edits);
    touched++;
    changed += edits.length;
    console.log((write ? 'WROTE ' : 'WOULD ') + rel + ': ' + edits.length
      + ' link(s) -> name  (' + edits[0].from.slice(0, 60).replace(/\s+/g, ' ') + ')');

    /* Idempotence is a property of this script, not a hope. */
    if (planFor(out, rel).length) {
      broken++;
      console.error('FAIL  ' + rel + ' is not a fixed point: a second pass would edit again');
    }
    /* And the id inventory must not move: that is why the HTML form
       keeps the data-nac-id instead of deleting the element. */
    const idsBefore = (src.match(/data-nac-id="/g) || []).length;
    const idsAfter = (out.match(/data-nac-id="/g) || []).length;
    if (idsBefore !== idsAfter) {
      broken++;
      console.error('FAIL  ' + rel + ' lost or gained a data-nac-id (' + idsBefore
        + ' -> ' + idsAfter + '): the page id inventory would move');
    }
    if (write) fs.writeFileSync(abs, out);
  }

  console.log('');
  console.log((write ? 'Applied to ' : 'Would touch ') + touched + ' page(s), '
    + changed + ' link(s) turned into a name.');
  if (!write && touched) console.log('Nothing was written. Re-run with --write to apply.');
  process.exit(broken ? 1 : 0);
}
