#!/usr/bin/env node
/* =====================================================================
   test-normalize-unpublished-links.mjs -- the red of
   scripts/normalize-unpublished-links.mjs.

   A rewriter that edits SIXTEEN published manuals in eight locales has
   to be seen refusing before it is believed. The nine shapes below are
   the ones that would do damage if the script got them wrong, and each
   one is taken from the pages it was written for (PND-126):

     1. a link to an UNPUBLISHED docs/ document becomes the document's
        repository path -- in markdown and in HTML;
     2. the HTML form KEEPS the data-nac-id, because the id inventory
        of a published page is checked by two other gates and this
        repair must not move it;
     3. and it changes the ROLE: `action` + data-nac-action="open"
        promised an agent that the target opens, which was the lie;
     4. a link to a PUBLISHED document is left exactly alone -- that is
        the half that would silently un-link the site;
     5. so is a link OUTSIDE docs/ (SPEC.md, SECURITY.md): another
        gate owns those;
     6. a relative path that climbs out of a locale (../../../docs/X.md,
        which is how the eight translations write it) resolves to the
        same document as a sibling link;
     7. prose ABOUT a link -- inside <code>, <pre>, a comment, a fenced
        block -- is never rewritten: these manuals TEACH the protocol;
     8. the script is a FIXED POINT: running it twice changes nothing;
     9. a page with nothing to repair comes back byte for byte.

   Usage:  node scripts/test-normalize-unpublished-links.mjs
   Exit:   0 the rewriter does exactly those nine things
   ASCII-only.
   ===================================================================== */

import { normalize, planFor, isUnpublishedDoc } from './normalize-unpublished-links.mjs';
import { PUBLIC_DOC_FAMILIES } from './check-docs-publication.mjs';

let failures = 0;
function ok(name, cond, detail) {
  if (cond) { console.log('ok       ' + name); return; }
  failures++;
  console.error('FAILED   ' + name + (detail ? '  -- ' + detail : ''));
}

/* An unpublished docs/ document and a published one, both asked of the
   decision rather than assumed: if the whitelist changes, this suite
   follows it instead of going quietly wrong. */
const PUBLISHED = PUBLIC_DOC_FAMILIES[0];
const UNPUBLISHED = 'LAUNCH_PLAN_2026_05_10';

ok('the predicate agrees with the publication decision',
  isUnpublishedDoc('docs/' + UNPUBLISHED + '.md') === true
    && isUnpublishedDoc('docs/' + PUBLISHED + '.md') === false,
  UNPUBLISHED + ' / ' + PUBLISHED);

/* --- 1 + 2 + 3: the repair, in both shapes ------------------------- */
const MD = '- [' + UNPUBLISHED + '.md](' + UNPUBLISHED + '.md) -- the playbook\n';
const mdOut = normalize(MD, 'docs/NAC_TEST_MANUAL.md');
ok('a markdown link to an unpublished document becomes its repository path',
  mdOut === '- `docs/' + UNPUBLISHED + '.md` -- the playbook\n', JSON.stringify(mdOut));

const HTML = '<li><a href="' + UNPUBLISHED + '.md" data-nac-id="m.link.25" '
  + 'data-nac-role="action" data-nac-action="open">' + UNPUBLISHED + '.md</a> -- the</li>';
const htmlOut = normalize(HTML, 'docs/NAC_TEST_MANUAL.html');
ok('an HTML link to an unpublished document becomes a span with the path',
  htmlOut.includes('>docs/' + UNPUBLISHED + '.md</span>') && !htmlOut.includes('<a '),
  htmlOut);
ok('and the span KEEPS the data-nac-id, so the page id inventory does not move',
  htmlOut.includes('data-nac-id="m.link.25"')
    && (htmlOut.match(/data-nac-id="/g) || []).length
       === (HTML.match(/data-nac-id="/g) || []).length,
  htmlOut);
ok('and the role stops promising an action nothing can open',
  htmlOut.includes('data-nac-role="value"') && !/data-nac-action/.test(htmlOut),
  htmlOut);
ok('the text after the link is untouched',
  htmlOut.endsWith(' -- the</li>'), htmlOut);

/* --- 4 + 5: what it must not touch --------------------------------- */
const KEEP = '- [' + PUBLISHED + '.md](' + PUBLISHED + '.md) -- published\n';
ok('a link to a PUBLISHED document is left exactly alone',
  normalize(KEEP, 'docs/NAC_TEST_MANUAL.md') === KEEP);

const OUTSIDE = '- [SPEC.md](../SPEC.md) and [SECURITY.md](../SECURITY.md)\n';
ok('a link outside docs/ is somebody else gate, and is left alone',
  normalize(OUTSIDE, 'docs/NAC_TEST_MANUAL.md') === OUTSIDE);

const EXTERNAL = '<a href="https://example.org/' + UNPUBLISHED + '.md">elsewhere</a>';
ok('an absolute URL that merely looks like the document is left alone',
  normalize(EXTERNAL, 'docs/X.html') === EXTERNAL);

const ANCHOR = '<a href="#' + UNPUBLISHED + '">on this page</a>';
ok('a fragment link is left alone',
  normalize(ANCHOR, 'docs/X.html') === ANCHOR);

/* --- 6: the shape the eight translations use ----------------------- */
const DEEP = '<a href="../../../docs/' + UNPUBLISHED + '.md" data-nac-id="t.link.9">x</a>';
const deepOut = normalize(DEEP, 'i18n/es/docs/NAC_TEST_MANUAL.html');
ok('a path that climbs out of a locale resolves to the same document',
  deepOut.includes('>docs/' + UNPUBLISHED + '.md</span>')
    && deepOut.includes('data-nac-id="t.link.9"'), deepOut);

/* And the same path from a page that is NOT three levels deep must
   NOT resolve to it: a rewriter that ignores where the file lives is
   one that edits the wrong link. */
const WRONG_DEPTH = '<a href="../../../docs/' + UNPUBLISHED + '.md">x</a>';
ok('the same relative path from a shallower page does not resolve into docs/',
  normalize(WRONG_DEPTH, 'docs/X.html') === WRONG_DEPTH,
  normalize(WRONG_DEPTH, 'docs/X.html'));

/* --- 7: prose about a link ----------------------------------------- */
const DOC = '<pre><a href="' + UNPUBLISHED + '.md">how a link looks</a></pre>\n'
  + '<code>[' + UNPUBLISHED + '.md](' + UNPUBLISHED + '.md)</code>\n'
  + '<!-- <a href="' + UNPUBLISHED + '.md">commented out</a> -->\n';
ok('a page that DOCUMENTS a link is never rewritten',
  normalize(DOC, 'docs/NAC_TEST_MANUAL.html') === DOC,
  normalize(DOC, 'docs/NAC_TEST_MANUAL.html'));

const FENCE = '```\n[' + UNPUBLISHED + '.md](' + UNPUBLISHED + '.md)\n```\n';
ok('a fenced block in markdown is never rewritten',
  normalize(FENCE, 'docs/NAC_TEST_MANUAL.md') === FENCE);

/* --- 8 + 9: fixed point, and a clean page -------------------------- */
ok('the rewriter is a fixed point in markdown',
  normalize(mdOut, 'docs/NAC_TEST_MANUAL.md') === mdOut
    && planFor(mdOut, 'docs/NAC_TEST_MANUAL.md').length === 0);
ok('the rewriter is a fixed point in HTML',
  normalize(htmlOut, 'docs/NAC_TEST_MANUAL.html') === htmlOut
    && planFor(htmlOut, 'docs/NAC_TEST_MANUAL.html').length === 0);

const CLEAN = '<h2 data-nac-id="d.h2.purpose">Purpose</h2>\n'
  + '<a href="' + PUBLISHED + '.md" data-nac-id="d.link.1" data-nac-role="action">ok</a>';
ok('a page with nothing to repair is returned byte for byte',
  normalize(CLEAN, 'docs/X.html') === CLEAN
    && planFor(CLEAN, 'docs/X.html').length === 0);

/* --- and the regression this item is: the tree is clean NOW -------- */
console.log('');
if (failures) {
  console.error('normalize-unpublished-links red: FAILED -- ' + failures
    + ' case(s) the rewriter got wrong');
  process.exit(1);
}
console.log('normalize-unpublished-links red: PASSED -- it repairs the dead link, '
  + 'keeps the id, leaves the published links and the prose alone, and is a fixed point');
