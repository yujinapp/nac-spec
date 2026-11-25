#!/usr/bin/env node
/* =====================================================================
   test-page-ids.mjs -- the red of scripts/check-page-ids.mjs.

   A gate nobody has seen fail is not a gate. This one rebuilds, in a
   throwaway tree, the four shapes the gate exists for -- and the three
   it must stay quiet about, because a gate that cries wolf gets
   switched off.

   THE FOUR DEFECTS, and all four were real on 2026-11-25:
     1. the same data-nac-id on two elements, which is the shape three
        repeated h4 titles produced in SPEC.md and every locale;
     2. an id that is a PREFIX and nothing else (`spec.h4.`), which is
        what slugify() produced for a heading written in Arabic, Hindi,
        Japanese or Chinese -- seventeen elements under one name;
     3. a duplicated HTML anchor id on a heading, which is invalid HTML
        and breaks the page's own table of contents;
     4. an empty HTML anchor id, the same defect seen from the anchor
        side.

   AND THE TWO RULES ABOUT THE EXEMPTION LIST, which are the half that
   keeps a list like this from rotting:
     5. a page NOT on the list and not clean must fail;
     6. a page ON the list that turns out CLEAN must ALSO fail -- three
        entries written from memory were caught by this exact rule
        before the list was measured;
     7. a list entry naming a page the tree does not contain must fail.

   Usage:  node scripts/test-page-ids.mjs
   Exit:   0 the gate sees every shape and stays quiet where it must
   ASCII-only.
   ===================================================================== */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { auditTree, scanPage, isDirty } from './check-page-ids.mjs';

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'page-ids-'));
const w = (rel, src) => {
  const abs = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, src);
};

/* 1 + 3. The SPEC.md shape: one h4 title repeated, so both the nac id
   and the HTML anchor collide. */
w('dup.html', [
  '<h4 data-nac-id="spec.h4.why-this-matters" id="why-this-matters">Why this matters</h4>',
  '<h4 data-nac-id="spec.h4.why-this-matters" id="why-this-matters">Why this matters</h4>',
].join('\n'));

/* 2 + 4. The Arabic shape: the slug came out empty, so the id is the
   prefix alone and the anchor is the empty string. */
w('nameless.html', [
  '<h4 data-nac-id="spec.h4." id="">first</h4>',
  '<h4 data-nac-id="spec.h4.x" id="x">second</h4>',
].join('\n'));

/* The three things the gate must NOT complain about. */
w('clean.html', [
  '<h2 data-nac-id="doc.h2.purpose" id="purpose">Purpose</h2>',
  '<h4 data-nac-id="doc.h4.why-this-matters" id="why-this-matters">Why this matters</h4>',
  '<h4 data-nac-id="doc.h4.why-this-matters-2" id="why-this-matters-2">Why this matters</h4>',
  '<button data-nac-id="doc.action.save" data-nac-role="action">Save</button>',
  '<p data-nac-id="doc.p.1" data-nac-role="paragraph">A page with no repeats at all.</p>',
].join('\n'));
/* A page with NO nac ids is not this gate's business. */
w('plain.html', '<p>no contract here</p>');
/* And a document under docs/internal/, which is neither deployed nor
   tracked: the gate must not count it. */
w('docs/internal/manual.html',
  '<h4 data-nac-id="m.h4.x" id="x">x</h4><h4 data-nac-id="m.h4.x" id="x">x</h4>');

const none = new Map();
const audit = auditTree(tmp, none);
const kinds = (where) => audit.problems.filter((p) => p.where === where).map((p) => p.kind).sort();

ok('a duplicated data-nac-id is refused',
  kinds('dup.html').includes('duplicate_id'), JSON.stringify(kinds('dup.html')));
ok('and the duplicated HTML anchor beside it is refused too',
  kinds('dup.html').includes('duplicate_anchor'), JSON.stringify(kinds('dup.html')));
ok('an id that is only a prefix is refused',
  kinds('nameless.html').includes('nameless_id'), JSON.stringify(kinds('nameless.html')));
ok('an empty heading anchor is refused',
  kinds('nameless.html').includes('empty_anchor'), JSON.stringify(kinds('nameless.html')));
ok('a page whose repeats are already disambiguated is left alone',
  kinds('clean.html').length === 0, JSON.stringify(kinds('clean.html')));
ok('a page with no nac ids is not counted at all',
  !audit.covered.includes('plain.html'));
ok('a document under docs/internal/ is not counted',
  !audit.problems.some((p) => p.where.startsWith('docs/internal')),
  JSON.stringify(audit.problems.map((p) => p.where)));
ok('the clean page IS counted, so the gate is not silent by accident',
  audit.covered.includes('clean.html'), JSON.stringify(audit.covered));

/* 5. The same tree, with the dirty page DECLARED: the gate goes quiet
      about it and stays loud about the other one. */
const declared = new Map([['dup.html', 'declared for this test']]);
const a2 = auditTree(tmp, declared);
ok('a declared offender stops being a failure',
  !a2.problems.some((p) => p.where === 'dup.html'),
  JSON.stringify(a2.problems.map((p) => p.where)));
ok('and the undeclared one still is',
  a2.problems.some((p) => p.where === 'nameless.html'));
ok('the declared offender is reported as found, not as covered',
  a2.offendersFound.has('dup.html') && !a2.covered.includes('dup.html'));

/* 6. A CLEAN page declared as an offender: the exemption outlived its
      reason and the gate must say so. */
const stale = new Map([['clean.html', 'wrong on purpose']]);
const a3 = auditTree(tmp, stale);
ok('an exemption that outlived its reason is refused',
  a3.problems.some((p) => p.where === 'clean.html' && p.kind === 'stale_exemption'),
  JSON.stringify(a3.problems.map((p) => p.kind)));

/* 7. A list entry naming a page that is not there. */
const ghost = new Map([['docs/NO_SUCH_PAGE.html', 'ghost']]);
const a4 = auditTree(tmp, ghost);
ok('a list entry naming a page the tree does not contain is refused',
  a4.problems.some((p) => p.kind === 'missing_offender'));

/* And the scanner itself, on the two edges that cost the most if wrong. */
ok('scanPage counts ids rather than guessing',
  scanPage('<p data-nac-id="a"></p><p data-nac-id="b"></p>').id_count === 2);
ok('isDirty is false for a page with nothing wrong',
  !isDirty(scanPage('<p data-nac-id="a"></p>')));

fs.rmSync(tmp, { recursive: true, force: true });

console.log('');
if (failures) {
  console.error('page id red: FAILED -- ' + failures + ' case(s) the gate did not see');
  process.exit(1);
}
console.log('page id red: PASSED -- the gate sees every shape and stays quiet where it must');
