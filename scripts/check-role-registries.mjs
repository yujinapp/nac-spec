#!/usr/bin/env node
/* check-role-registries.mjs -- the five places the role vocabulary
   lives, confronted against each other. (v2.8.0, C18)

   WHY THIS GATE EXISTS, measured rather than argued. The protocol
   keeps the same vocabulary in five places and until 2.8.0 nothing
   compared them. They had already drifted: the normative table of
   SPEC.md section 1 carried `draggable` and `drop-target` for four
   minor versions while the static lint's hand-typed copy did not, so
   the validator would have called a page wrong for following the
   specification exactly. Nobody noticed, because the rule that used
   the copy only read manifests and no test manifest used those two
   roles. A vocabulary that can lose two words in silence does not
   need a better process; it needs a gate.

   THE FIVE REGISTRIES, and which ones are hand-written:

     1. SPEC.md sections 1.1 + 1.2 -- the normative table.  BY HAND.
     2. _KNOWN_ROLES_V22 in js/nac.js -- what register() accepts and
        what NAC.roles() publishes.                         BY HAND.
     3. CANONICAL_ROLES in runtime/dist/cli-lint.mjs -- derived from
        (1) by the build. Verified anyway: a derivation nobody checks
        is a hand-written copy with extra steps.
     4. _CLICK_EVENT_FAMILY + _CLICK_NO_EVENT_ROLES in js/nac.js --
        between them they must cover (1) EXACTLY.           BY HAND.
     5. click_observable_roles in runtime/dist/cli-levels.json and the
        roles[] of api/latest/contract.json -- derived, verified.

   THE DISTINCTION THIS GATE HAS TO MAKE, and the reason a naive
   count-comparison would be useless: registry 4 is deliberately
   SPLIT. Before 2.8.0 the click map held 13 of 20 roles and the
   other 7 were not a defect -- they have no completion event. A gate
   that reported 20-vs-13 as drift would have cried wolf on the
   correct state and been switched off. So what is checked is the
   PARTITION: every canonical role is in exactly one of the two sets.
   A role in both is a contradiction; a role in neither is the defect
   that made click() wait five seconds and blame the widget.

   Exit 0 = the five agree. Exit 1 = they do not, and the output says
   which pair and which words.                                     */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractRoles, extractRoleAliases } from './spec-levels.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const problems = [];
const notes = [];
function fail(what, detail) { problems.push({ what, detail }); }
function ok(what, detail) { notes.push({ what, detail }); }

/* ---- a Set literal out of a JS source, by name -------------------
   Anchored to the identifier and brace-matched, so a comment that
   mentions a role name cannot be mistaken for a member. Throws
   rather than returning a short list: a SHORT list here is the
   defect this gate exists to catch, arriving as a pass. */
function setLiteral(src, name, file) {
  const m = src.match(new RegExp('const\\s+' + name + '\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\);'));
  if (!m) throw new Error('cannot find ' + name + ' in ' + file);
  const body = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const out = [];
  for (const q of body.matchAll(/'([a-z][a-z0-9-]*)'/g)) out.push(q[1]);
  if (out.length < 5) throw new Error(name + ' in ' + file + ' yielded only ' + out.length + ' entries');
  return out;
}

function objectKeys(src, name, file, rx) {
  const m = src.match(new RegExp('const\\s+' + name + '\\s*=\\s*\\{([\\s\\S]*?)\\n  \\};'));
  if (!m) throw new Error('cannot find ' + name + ' in ' + file);
  const body = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const out = {};
  for (const q of body.matchAll(rx)) out[q[1]] = q[2];
  if (!Object.keys(out).length) throw new Error(name + ' in ' + file + ' yielded no entries');
  return out;
}

const SPEC = read('SPEC.md');
const NAC  = read('js/nac.js');
const LINT = read('runtime/dist/cli-lint.mjs');

/* ---- 1 vs 2: the document and the runtime ----------------------- */
const specRoles = extractRoles(SPEC);
const runtimeRoles = setLiteral(NAC, '_KNOWN_ROLES_V22', 'js/nac.js');

const onlySpec = specRoles.filter((r) => !runtimeRoles.includes(r));
const onlyRuntime = runtimeRoles.filter((r) => !specRoles.includes(r));
if (onlySpec.length || onlyRuntime.length) {
  fail('SPEC.md section 1 vs _KNOWN_ROLES_V22 (js/nac.js)',
    (onlySpec.length ? 'declared in the spec table and REFUSED by the runtime: ' + onlySpec.join(', ') + '. ' : '') +
    (onlyRuntime.length ? 'accepted by the runtime and declared NOWHERE in the spec table: ' + onlyRuntime.join(', ') + '. ' : '') +
    'These two are the two halves of the contract. A role in only one of them is either a page the validator calls wrong for following the document, or a word an adopter can use that the document never promised.');
} else {
  ok('SPEC.md section 1 == _KNOWN_ROLES_V22', specRoles.length + ' roles, both directions');
}

/* ---- 1 vs 3: the derivation into the static lint ---------------- */
const lintMatch = LINT.match(/const CANONICAL_ROLES = new Set\((\[[\s\S]*?\])\);/);
if (!lintMatch) {
  fail('runtime/dist/cli-lint.mjs', 'CANONICAL_ROLES is not a substituted array literal -- the build no longer derives it, which is how the hand-typed copy drifted for four minor versions.');
} else {
  const lintRoles = JSON.parse(lintMatch[1]);
  const diff = specRoles.filter((r) => !lintRoles.includes(r))
    .concat(lintRoles.filter((r) => !specRoles.includes(r)));
  if (diff.length) {
    fail('SPEC.md section 1 vs CANONICAL_ROLES (runtime/dist/cli-lint.mjs)',
      'differ on: ' + diff.join(', ') + '. The lint is DERIVED from the spec table by runtime/build.mjs, so this means the emitted validator is stale: run node runtime/build.mjs.');
  } else {
    ok('SPEC.md section 1 == CANONICAL_ROLES (derived)', lintRoles.length + ' roles');
  }
}

/* ---- 4: the partition ------------------------------------------- */
const clickFamilies = objectKeys(NAC, '_CLICK_EVENT_FAMILY', 'js/nac.js',
  /'([a-z][a-z0-9-]*)'\s*:\s*\[([^\]]*)\]/g);
const noEventRoles = setLiteral(NAC, '_CLICK_NO_EVENT_ROLES', 'js/nac.js');
const clickable = Object.keys(clickFamilies);

const inBoth = clickable.filter((r) => noEventRoles.includes(r));
const inNeither = specRoles.filter((r) => !clickable.includes(r) && !noEventRoles.includes(r));
const strangers = clickable.concat(noEventRoles).filter((r) => !specRoles.includes(r));

if (inBoth.length) {
  fail('_CLICK_EVENT_FAMILY and _CLICK_NO_EVENT_ROLES overlap',
    inBoth.join(', ') + ' -- a role cannot both have a completion event and have none. click() reads the family map first, so the second declaration is dead and the next reader believes it.');
}
if (inNeither.length) {
  fail('canonical roles in NEITHER click map',
    inNeither.join(', ') + ' -- this is the exact defect of v1.6.4 and v1.6.6: click() on one of these takes the action fallback, waits for nac:action:succeeded, times out after five seconds and reports that the WIDGET did not acknowledge. Declare its completion event, or declare that it has none.');
}
if (strangers.length) {
  fail('roles in a click map and not in the spec table',
    strangers.join(', ') + ' -- the click maps are not a place to introduce vocabulary.');
}
if (!inBoth.length && !inNeither.length && !strangers.length) {
  ok('the click maps partition the canonical roles exactly',
    clickable.length + ' with a completion event + ' + noEventRoles.length + ' declared without one = ' + specRoles.length);
}

/* ---- 5: the derived consumers ----------------------------------- */
const levels = JSON.parse(read('runtime/dist/cli-levels.json'));
const observable = Object.keys(levels.click_observable_roles || {});
const obsDiff = clickable.filter((r) => !observable.includes(r))
  .concat(observable.filter((r) => !clickable.includes(r)));
if (obsDiff.length) {
  fail('_CLICK_EVENT_FAMILY vs click_observable_roles (runtime/dist/cli-levels.json)',
    'differ on: ' + obsDiff.join(', ') + '. This one is DERIVED by runtime/build.mjs, so it means the emitted validator is stale.');
} else {
  ok('click_observable_roles == _CLICK_EVENT_FAMILY (derived)', observable.length + ' roles');
}

const contract = JSON.parse(read('api/latest/contract.json'));
const undeclared = (contract.roles || []).filter((r) => !r.declared_in_spec_table).map((r) => r.role);
if (undeclared.length) {
  fail('api/latest/contract.json publishes roles not in the spec table',
    undeclared.join(', ') + ' -- the contract flags each role with declared_in_spec_table so the two lists can be compared without reading prose. A false flag published as data is worse than a difference of opinion: a machine believes it.');
} else {
  ok('api/latest/contract.json: every published role is declared in the spec table', (contract.roles || []).length + ' roles');
}

/* ---- the alias table, in three places --------------------------- */
const specAliases = extractRoleAliases(SPEC);
const runtimeAliases = objectKeys(NAC, '_ROLE_ALIASES', 'js/nac.js',
  /'([a-z][a-z0-9-]*)':\s*'([a-z][a-z0-9-]*)'/g);
const lintAliasMatch = LINT.match(/const ROLE_ALIASES = (\{[\s\S]*?\});/);

for (const [from, to] of Object.entries(specAliases)) {
  if (runtimeAliases[from] !== to) {
    fail('SPEC.md 1.5 vs _ROLE_ALIASES (js/nac.js)',
      '"' + from + '" resolves to "' + to + '" in the document and to "' + (runtimeAliases[from] || 'NOTHING') + '" in the runtime. A page written to the document would resolve somewhere else.');
  }
  if (specRoles.includes(from)) {
    fail('a declared alias is also a canonical role',
      '"' + from + '" is in both the section 1 table and the section 1.5 alias table. The runtime resolves aliases FIRST, so the canonical declaration would be unreachable.');
  }
  if (!specRoles.includes(to)) {
    fail('a declared alias resolves to a role that does not exist',
      '"' + from + '" -> "' + to + '", and "' + to + '" is not in the section 1 table.');
  }
}
for (const from of Object.keys(runtimeAliases)) {
  if (!(from in specAliases)) {
    fail('_ROLE_ALIASES carries an alias the document does not declare',
      '"' + from + '" -> "' + runtimeAliases[from] + '" resolves in the runtime and is undocumented, so an adopter can only find it by reading the source.');
  }
}
if (!lintAliasMatch) {
  fail('runtime/dist/cli-lint.mjs', 'ROLE_ALIASES is not a substituted object literal -- the build no longer derives it.');
} else {
  const lintAliases = JSON.parse(lintAliasMatch[1]);
  for (const [from, to] of Object.entries(specAliases)) {
    if (lintAliases[from] !== to) {
      fail('SPEC.md 1.5 vs ROLE_ALIASES (runtime/dist/cli-lint.mjs)',
        '"' + from + '" -> "' + to + '" in the document, "' + (lintAliases[from] || 'NOTHING') + '" in the emitted lint. Run node runtime/build.mjs.');
    }
  }
}
if (!problems.some((p) => p.what.includes('alias'))) {
  ok('the alias table agrees in all three places', Object.keys(specAliases).length + ' aliases');
}

/* ---- report ----------------------------------------------------- */
console.log('');
console.log('Role registries -- five places, confronted');
console.log('');
for (const n of notes) console.log('  OK    ' + n.what + '\n        ' + n.detail);
if (problems.length) {
  console.log('');
  for (const p of problems) console.log('  FAIL  ' + p.what + '\n        ' + p.detail);
  console.log('');
  console.log('Role registry gate FAILED: ' + problems.length + ' divergence(s).');
  process.exit(1);
}
console.log('');
console.log('Role registry gate PASSED: ' + specRoles.length + ' canonical roles and ' +
            Object.keys(specAliases).length + ' declared aliases agree across five registries.');
