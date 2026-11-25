#!/usr/bin/env node
/* =====================================================================
   test-normalize-page-ids.mjs -- the red of
   scripts/normalize-page-ids.mjs.

   A rewriter that touches 22 PUBLISHED pages has to be refused by its
   own test before it is believed. The seven shapes below are the ones
   that would do damage if the script got them wrong, and every one of
   them was taken from the real pages it was written for:

     1. the duplicate gets a suffix and THE FIRST OCCURRENCE DOES NOT
        MOVE -- that is the whole safety argument for a published page:
        find("x") resolved to the first element before and still does;
     2. the duplicated HTML anchor beside it travels with it;
     3. prose ABOUT the attribute (inside <code>, <pre>, <script>) is
        never rewritten -- the manuals document the protocol and a
        rewriter that edited their examples would corrupt the teaching;
     4. an id truncated mid-word, left ending in a separator, loses it;
     5. a suffix never lands on a name a LATER element legitimately
        owns;
     6. the script is a FIXED POINT: running it twice changes nothing;
     7. a page that is already clean comes back byte for byte.

   Usage:  node scripts/test-normalize-page-ids.mjs
   Exit:   0 the rewriter does exactly those seven things
   ASCII-only.
   ===================================================================== */

import { normalize, planFor } from './normalize-page-ids.mjs';
import { scanPage, isDirty } from './check-page-ids.mjs';

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}

/* 1 + 2. The manual's shape: one heading repeated six times, nac id and
   HTML anchor colliding together. */
const SIX = Array.from({ length: 6 }, () =>
  '<h4 data-nac-id="m.h4.what-to-test" data-nac-role="heading" '
  + 'id="what-to-test">What to test</h4>').join('\n');
const sixOut = normalize(SIX);
ok('the first occurrence is left byte for byte',
  sixOut.split('\n')[0] === SIX.split('\n')[0], sixOut.split('\n')[0]);
ok('the other five get -2 .. -6',
  ['-2', '-3', '-4', '-5', '-6'].every((s) =>
    sixOut.includes('data-nac-id="m.h4.what-to-test' + s + '"')),
  sixOut.match(/data-nac-id="[^"]*"/g).join(' '));
ok('the duplicated anchor travels with it',
  ['-2', '-3', '-4', '-5', '-6'].every((s) =>
    sixOut.includes('id="what-to-test' + s + '"')));
ok('and the page the gate reads is clean afterwards',
  !isDirty(scanPage(sixOut)), JSON.stringify(scanPage(sixOut).duplicate_ids));
ok('nothing else on the line changed',
  sixOut.split('\n').every((l) => l.includes('data-nac-role="heading"')
    && l.includes('>What to test</h4>')));

/* 3. The manual's OTHER shape: the same id written as an example. */
const DOC = '<td><code>data-nac-id="invoice.save"</code> -- a dotted path</td>\n'
  + '<pre>&lt;button data-nac-id="invoice.save"&gt;&lt;/button&gt;</pre>\n'
  + '<script>document.querySelector(\'[data-nac-id="invoice.save"]\');</script>';
ok('prose about the attribute is returned untouched',
  normalize(DOC) === DOC, JSON.stringify(planFor(DOC)));

/* And the mixed case, which is the one that matters: a real duplicate
   on a page that ALSO documents ids. */
const MIXED = '<h4 data-nac-id="m.h4.x" id="x">x</h4>\n'
  + '<code>data-nac-id="m.h4.x"</code>\n'
  + '<h4 data-nac-id="m.h4.x" id="x">x</h4>';
const mixedOut = normalize(MIXED);
ok('a real duplicate is fixed while the example beside it is not',
  mixedOut.includes('<code>data-nac-id="m.h4.x"</code>')
    && mixedOut.includes('data-nac-id="m.h4.x-2"')
    && !isDirty(scanPage(mixedOut)), mixedOut.replace(/\n/g, ' | '));

/* 4. The truncated id: `...validador-` is a prefix, not a name. */
const CUT = '<h2 data-nac-id="r.h2.se-convierte-en-validador-" '
  + 'id="se-convierte-en-validador-">x</h2>';
const cutOut = normalize(CUT);
ok('an id left ending in a separator loses it',
  cutOut.includes('data-nac-id="r.h2.se-convierte-en-validador"')
    && cutOut.includes('id="se-convierte-en-validador"'), cutOut);

/* 5. The collision the naive version would cause: trimming `x-` onto an
      `x` that already exists, and suffixing onto a later `x-2`. */
const COLLIDE = '<p data-nac-id="x"></p><p data-nac-id="x-"></p>';
const collideOut = normalize(COLLIDE);
ok('a trimmed id does not land on a name another element already owns',
  !isDirty(scanPage(collideOut))
    && collideOut.includes('data-nac-id="x"')
    && collideOut.includes('data-nac-id="x-2"'), collideOut);

const LATER = '<p data-nac-id="y"></p><p data-nac-id="y"></p><p data-nac-id="y-2"></p>';
const laterOut = normalize(LATER);
ok('a suffix never lands on a name a LATER element owns',
  !isDirty(scanPage(laterOut))
    && laterOut === '<p data-nac-id="y"></p><p data-nac-id="y-3"></p>'
      + '<p data-nac-id="y-2"></p>', laterOut);

/* 6. A fixed point, on every one of the shapes above. */
for (const [label, src] of [['six', SIX], ['mixed', MIXED], ['cut', CUT],
  ['collide', COLLIDE], ['later', LATER]]) {
  const once = normalize(src);
  ok('running twice over the ' + label + ' shape changes nothing more',
    normalize(once) === once && planFor(once).length === 0);
}

/* 7. A clean page comes back byte for byte -- otherwise a release would
      show 275 pages of noise and the real change would hide in it. */
const CLEAN = '<h2 data-nac-id="d.h2.purpose" id="purpose">Purpose</h2>\n'
  + '<h4 data-nac-id="d.h4.why" id="why">Why</h4>\n'
  + '<h4 data-nac-id="d.h4.why-2" id="why-2">Why</h4>\n'
  + '<button data-nac-id="d.action.save" data-nac-role="action">Save</button>';
ok('a page that is already clean is returned byte for byte',
  normalize(CLEAN) === CLEAN && planFor(CLEAN).length === 0);

console.log('');
if (failures) {
  console.error('normalize red: FAILED -- ' + failures
    + ' case(s) the rewriter got wrong');
  process.exit(1);
}
console.log('normalize red: PASSED -- the rewriter renames the duplicate, '
  + 'leaves the first and the prose alone, and is a fixed point');
