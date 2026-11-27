#!/usr/bin/env node
/* check-demos-index.mjs -- the demo shop window against the demos
   that exist. (2026-11-27, PND-143)

   WHY THIS GATE EXISTS, measured rather than argued. On 2026-11-27
   `demos/` held 15 directories and `demos/index.html` offered 10
   cards, the newest from v2.6. The four that were missing were not
   minor ones: three of them are the only receipts for the surfaces
   owner decisions D-25 and D-26 settled -- the virtualised grid, the
   media player and the headless voice profile -- which is to say,
   exactly what an adopter needs to SEE before believing their own
   grid has an answer. It had happened three times in a row, and
   PROJECT.md asks for both lists (`README_DEMOS.md` and the shop
   window) to be updated when a demo lands. The norm was written;
   nothing read it.

   It is the shape of PND-124 (a receipt nobody runs) applied to the
   shop window: a demo nobody lists. The remedy is the same -- the
   inventory on disk is the producer, and the two hand-maintained
   lists are consumers that have to agree with it.

   THE DISTINCTION THIS GATE HAS TO MAKE, and the reason a naive
   "every directory needs a link" would be wrong: one demo has no
   page at all. `v27-headless-voice/` runs in a Node process with no
   `document` and no `window` -- that is the thing it proves, and
   SPEC 19 is why. So a directory with an `index.html` must be
   LINKED, and a directory without one must be NAMED and must NOT be
   linked: a card whose arrow opens a 404 is worse than no card.

   Exit 0 = the inventory, the shop window and README_DEMOS.md agree.
   Exit 1 = they do not, and the output says which directory.       */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VITRINE = 'demos/index.html';
const README = 'README_DEMOS.md';

const problems = [];
const notes = [];
const fail = (what, detail) => problems.push({ what, detail });
const ok = (what, detail) => notes.push({ what, detail });

function readOrNull(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return null; }
}

/* ---- the producer: what is on disk ------------------------------- */
let dirs = [];
try {
  dirs = fs.readdirSync(path.join(ROOT, 'demos'), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
} catch {
  /* fall through to the zero-read refusal below */
}

const withPage = dirs.filter((d) => fs.existsSync(path.join(ROOT, 'demos', d, 'index.html')));
const withoutPage = dirs.filter((d) => !withPage.includes(d));

const vitrine = readOrNull(VITRINE);
const readme = readOrNull(README);

/* The PND-134 lesson: a check that read nothing must not report a
   clean result. Zero directories prints the same as a tidy tree. */
if (dirs.length === 0) {
  fail('the demo inventory is empty',
    'demos/ holds no directory, so "every demo is listed" would be a claim about a tree '
    + 'this gate never opened. If the directory moved, this gate moved with it.');
}
if (vitrine === null) {
  fail(VITRINE + ' does not exist',
    'the shop window is the page the landing sends a reader to. Without it there is nothing '
    + 'to confront the inventory against.');
}
if (readme === null) {
  fail(README + ' does not exist',
    'PROJECT.md asks for the demo list in two places. This is the second one.');
}

if (!problems.length) {
  /* ---- consumer 1: the shop window ------------------------------- */
  const linked = new Set();
  const HREF = /href="([^"#:]+)\/"/g;
  let m;
  while ((m = HREF.exec(vitrine)) !== null) {
    const target = m[1];
    if (target.startsWith('.') || target.startsWith('/')) continue;
    linked.add(target);
  }

  for (const d of withPage) {
    if (!linked.has(d)) {
      fail('a demo with a page is missing from the shop window',
        'demos/' + d + '/index.html exists and ' + VITRINE + ' has no card linking to "'
        + d + '/". A demo nobody lists is a demo nobody runs: PROJECT.md asks for this '
        + 'list and for the one in ' + README + ' when a demo lands.');
    }
  }
  for (const d of withoutPage) {
    if (linked.has(d)) {
      fail('the shop window links a demo that has no page',
        'the card for "' + d + '/" opens a 404: there is no demos/' + d + '/index.html. '
        + 'A demo that runs outside a browser (SPEC 19) is NAMED in the window with the '
        + 'command that runs it, not linked.');
    } else if (!vitrine.includes(d)) {
      fail('a demo that runs outside a browser is not named anywhere',
        'demos/' + d + '/ has no index.html, so it cannot be linked -- but it is a receipt '
        + 'all the same and ' + VITRINE + ' never mentions it. Name it with the command '
        + 'that runs it.');
    }
  }
  for (const target of linked) {
    if (!dirs.includes(target)) {
      fail('the shop window links a directory that does not exist',
        'a card points at "' + target + '/" and demos/' + target + ' is not there. Either '
        + 'the demo was renamed and the card was not, or it was removed.');
    }
  }

  /* ---- consumer 2: README_DEMOS.md ------------------------------- */
  for (const d of dirs) {
    if (!readme.includes('demos/' + d + '/')) {
      fail('a demo is missing from ' + README,
        'demos/' + d + '/ is on disk and the table in ' + README + ' does not name it. '
        + 'That table is the list a reader without a browser uses.');
    }
  }
  const declared = readme.match(/## Framework \+ RFC demos \(`demos\/`\) -- (\d+) dirs/);
  if (!declared) {
    fail(README + ' no longer declares how many demo directories there are',
      'the heading "## Framework + RFC demos (`demos/`) -- N dirs" is the one number in '
      + 'that file a reader can check at a glance, and this gate checks it for them.');
  } else if (Number(declared[1]) !== dirs.length) {
    fail(README + ' declares a stale count',
      'the heading says ' + declared[1] + ' directories and demos/ holds ' + dirs.length
      + '. The count was already stale when this gate was written: it said 10 against 15.');
  }

  if (!problems.length) {
    ok('every demo on disk is in the shop window',
      dirs.length + ' directory(ies): ' + withPage.length + ' linked by a card, '
      + withoutPage.length + ' named without a link because they have no page ('
      + (withoutPage.join(', ') || 'none') + ')');
    ok('every card in the shop window points at a demo that exists', linked.size + ' card link(s)');
    ok(README + ' names all of them and declares the right count', dirs.length + ' rows');
  }
}

/* ---- report ------------------------------------------------------ */
console.log('');
console.log('Demo shop window -- the inventory against its two lists');
console.log('');
for (const n of notes) console.log('  OK    ' + n.what + '\n        ' + n.detail);
if (problems.length) {
  console.log('');
  for (const p of problems) console.log('  FAIL  ' + p.what + '\n        ' + p.detail);
  console.log('');
  console.log('Demo shop window gate FAILED: ' + problems.length + ' divergence(s).');
  process.exit(1);
}
console.log('');
console.log('Demo shop window gate PASSED: ' + dirs.length
            + ' demos on disk, all of them in both lists.');
