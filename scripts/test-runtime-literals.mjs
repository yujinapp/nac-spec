#!/usr/bin/env node
/* =====================================================================
   test-runtime-literals.mjs -- behaviour tests for
   scripts/runtime-literals.mjs, the ONE producer that reads a named
   literal out of the runtime source. (PND-174, 2026-11-28)

   WHY. The extractor exists because three parsers of the same
   literals disagreed, and the disagreement was not theoretical --
   it cost a published defect and a lying suite on the same day:

     * api/latest/contract.json published 95 members for a Set of
       78, because every explanatory comment inside _KNOWN_ROLES_V22
       names roles in single quotes and the contract builder counted
       them. `option` and `menu-item` went out three times each.
     * runtime/test/roles-click.mjs reported three FAILs on a correct
       tree the day a comment said "'menu-item' is in the family map
       above", and it was unstuck by deleting the quotes from a
       sentence -- which left the defect in place.

   So the cases below do two things a green assertion cannot. They
   plant the EXACT historical mutation and show the extractor
   unmoved, and they run the OLD recipe beside it on the same bytes
   and show it moving. A fix that cannot be seen mattering is a
   claim.

   Every mutation is to a STRING in memory. Nothing in the tree is
   written, so there is no restore step that can lose work.

   Usage:  node scripts/test-runtime-literals.mjs
   Exit:   0 every case behaved, 1 any case did not
   ASCII-only.
   ===================================================================== */

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setLiteral, objectKeys, mapLiteral, stripComments }
  from './runtime-literals.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAC = readFileSync(join(ROOT, 'js', 'nac.js'), 'utf8');
const EXT = readFileSync(join(ROOT, 'js', 'nac-v2-extensions.js'), 'utf8');

const FAMILY_RX = /'([a-z][a-z0-9-]*)'\s*:\s*\[([^\]]*)\]/g;

let passed = 0;
const failures = [];

function ok(label) { passed++; console.log('ok       ' + label); }
function bad(label, why) {
  failures.push(label + ': ' + why);
  console.log('FAILED   ' + label + ' -- ' + why);
}
function check(label, fn) {
  try {
    const why = fn();
    if (why) bad(label, why); else ok(label);
  } catch (e) {
    bad(label, 'threw unexpectedly: ' + e.message);
  }
}
/* A case that must THROW, and whose message must name the thing. */
function throws(label, fn, names) {
  try {
    fn();
    bad(label, 'it returned instead of throwing. An extractor that answers'
      + ' on a broken literal is how a short list arrives as a pass.');
  } catch (e) {
    const missing = names.filter((n) => e.message.indexOf(n) < 0);
    if (missing.length) bad(label, 'threw without naming ' + missing.join(' / ')
      + ' (said: ' + e.message.slice(0, 120) + ')');
    else ok(label);
  }
}

/* The recipe every one of the three parsers used before this file:
   take the body between the anchors, match quoted words, keep them
   all. It is here to be MEASURED against, not used. */
function commentBlindSetMembers(src, name) {
  const m = src.match(new RegExp('const\\s+' + name + '\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\);'));
  if (!m) throw new Error('anchor gone: ' + name);
  return [...m[1].matchAll(/'([a-z][a-z0-9-]*)'/g)].map((x) => x[1]);
}

console.log('runtime literals -- behaviour\n');

/* ---- control: the real tree ------------------------------------- */

const ROLES = setLiteral(NAC, '_KNOWN_ROLES_V22', 'js/nac.js', { floor: 20 });
const NONE = setLiteral(NAC, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 });
const FAMILY = objectKeys(NAC, '_CLICK_EVENT_FAMILY', 'js/nac.js', FAMILY_RX, { floor: 10 });

check('control: the untouched tree reads as a partition', () => {
  const sum = Object.keys(FAMILY).length + NONE.length;
  if (sum !== ROLES.length) {
    return 'family (' + Object.keys(FAMILY).length + ') + no-event (' + NONE.length
      + ') = ' + sum + ', but the role Set has ' + ROLES.length;
  }
  const both = Object.keys(FAMILY).filter((r) => NONE.includes(r));
  if (both.length) return 'declared both ways: ' + both.join(', ');
  return null;
});

check('control: the two derivation tables read', () => {
  const aria = Object.keys(mapLiteral(EXT, '_ARIA_TO_NAC', 'js/nac-v2-extensions.js')).length;
  const tag = Object.keys(mapLiteral(EXT, '_TAG_TO_NAC', 'js/nac-v2-extensions.js')).length;
  return (aria >= 10 && tag >= 5) ? null : 'aria=' + aria + ' tag=' + tag;
});

/* ---- the historical defect, planted ----------------------------- */

/* The sentence that broke the suite on 2026-11-28, put back. */
const COMMENT_IN_NONE = NAC.replace(
  "  const _CLICK_NO_EVENT_ROLES = new Set([",
  "  const _CLICK_NO_EVENT_ROLES = new Set([\n"
  + "    /* The eighth, 'menu-item', is in the family map above because\n"
  + "       it is operated, not merely read. */");

check('a role named in quotes inside the no-event Set is NOT a member', () => {
  if (COMMENT_IN_NONE === NAC) return 'the mutation anchor is gone from js/nac.js';
  const after = setLiteral(COMMENT_IN_NONE, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 });
  if (after.length !== NONE.length) {
    return 'the extractor moved from ' + NONE.length + ' to ' + after.length
      + ' members because of a word in prose';
  }
  if (after.includes('menu-item')) return 'menu-item entered the set from a comment';
  return null;
});

check('and the OLD recipe DOES take it -- the fix is load-bearing', () => {
  const before = commentBlindSetMembers(NAC, '_CLICK_NO_EVENT_ROLES');
  const after = commentBlindSetMembers(COMMENT_IN_NONE, '_CLICK_NO_EVENT_ROLES');
  if (after.length <= before.length) {
    return 'the comment-blind recipe did not move (' + before.length + ' -> '
      + after.length + '), so this case proves nothing. Either the planted'
      + ' comment no longer contains a quoted role, or the recipe changed.';
  }
  if (!after.includes('menu-item')) {
    return 'the comment-blind recipe moved but not by taking menu-item,'
      + ' so the case is measuring something else';
  }
  return null;
});

check('the published duplicate cannot come back: 95 was the blind count', () => {
  const blind = commentBlindSetMembers(NAC, '_KNOWN_ROLES_V22');
  const clean = setLiteral(NAC, '_KNOWN_ROLES_V22', 'js/nac.js', { floor: 20 });
  if (blind.length <= clean.length) {
    return 'the comments inside _KNOWN_ROLES_V22 no longer name roles in quotes'
      + ' (blind=' + blind.length + ', clean=' + clean.length + '), so this tree'
      + ' can no longer demonstrate the defect. Keep the case: the next comment'
      + ' that names a role will bring it back.';
  }
  const dup = clean.filter((r, i) => clean.indexOf(r) !== i);
  if (dup.length) return 'the clean read itself repeats ' + dup.join(', ');
  return null;
});

/* ---- what the extractor refuses --------------------------------- */

throws('a repeated member, once comments are removed, is refused',
  () => setLiteral(
    NAC.replace("  const _KNOWN_ROLES_V22 = new Set([",
                "  const _KNOWN_ROLES_V22 = new Set([\n    'button',"),
    '_KNOWN_ROLES_V22', 'js/nac.js', { floor: 20 }),
  ['repeats', 'button']);

throws('a renamed literal is refused, not answered with an empty list',
  () => setLiteral(NAC, '_KNOWN_ROLES_V23_TYPO', 'js/nac.js', { floor: 20 }),
  ['cannot find', '_KNOWN_ROLES_V23_TYPO']);

throws('a literal declared twice is refused as ambiguous',
  () => setLiteral(
    NAC.replace('  const _CLICK_NO_EVENT_ROLES = new Set([',
      "  const _CLICK_NO_EVENT_ROLES = new Set(['decoy']);\n"
      + '  const _CLICK_NO_EVENT_ROLES = new Set(['),
    '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 }),
  ['declared 2 times', 'ambiguous']);

throws('a literal shorter than its floor is refused, naming the floor',
  () => setLiteral(NAC, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 500 }),
  ['yielded only', 'floor 500']);

/* The closing brace is removed by TRUNCATING after the declaration,
   not by replacing the first "\n  };" in the file. That first
   attempt landed on an earlier object's brace -- the family literal
   still closed, the extractor answered, and the case failed saying
   the extractor had not refused. Same ambiguous-anchor trap this
   project already paid for once in test-role-registries.mjs. */
throws('an object literal whose closing brace is gone is refused',
  () => {
    const at = NAC.indexOf('const _CLICK_EVENT_FAMILY = {');
    if (at < 0) throw new Error('cannot find _CLICK_EVENT_FAMILY to truncate after');
    return objectKeys(NAC.slice(0, at + 300),
      '_CLICK_EVENT_FAMILY', 'js/nac.js', FAMILY_RX, { floor: 10 });
  },
  ['cannot find the end']);

throws('a repeated KEY in an object literal is refused',
  () => objectKeys(
    NAC.replace("  const _CLICK_EVENT_FAMILY = {",
                "  const _CLICK_EVENT_FAMILY = {\n    'button': ['nac:action:succeeded'],"),
    '_CLICK_EVENT_FAMILY', 'js/nac.js', FAMILY_RX, { floor: 10 }),
  ['repeats', 'button']);

/* ---- real drift still gets through, which is the point ---------- */

check('a member actually removed IS seen -- the fix did not blind the reader', () => {
  const victim = NONE[NONE.length - 1];
  const mutated = NAC.replace("'" + victim + "',", '');
  if (mutated === NAC) return 'could not remove ' + victim + ' from the source';
  const after = setLiteral(mutated, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 });
  if (after.includes(victim)) {
    return victim + ' is still reported as a member after being deleted. An'
      + ' extractor that cannot see a removal is worse than the blind one.';
  }
  return null;
});

check('stripComments keeps the line count, so a throw can name a line', () => {
  const before = NAC.split('\n').length;
  const after = stripComments(NAC).split('\n').length;
  return before === after ? null : before + ' lines in, ' + after + ' lines out';
});

check('stripComments removes a quoted word in a block comment', () => {
  const s = stripComments("a\n/* says 'ghost' here */\nb");
  return s.indexOf('ghost') < 0 ? null : "'ghost' survived the strip";
});

check('stripComments removes a quoted word in a line comment', () => {
  const s = stripComments("a\n  // says 'ghost' here\nb");
  return s.indexOf('ghost') < 0 ? null : "'ghost' survived the strip";
});

/* ---- report ----------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed');
console.log('The one producer refuses every shape of a broken literal, and the'
  + ' recipe it replaced is measured moving on the same bytes.');
