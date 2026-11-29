#!/usr/bin/env node
/* check-role-registries.mjs -- the NINE places the role vocabulary
   lives, confronted against each other. (v2.8.0, C18; sixth added
   2026-11-27 with PND-135, seventh the same day with PND-142, and
   the eighth and ninth with PND-152, v2.9.0)

   THE EIGHTH AND NINTH, and what measured them into existence. On
   2026-11-27 the published validator was run over this whole tree
   for the first time: 45 677 elements across 526 pages carried a
   role section 1 did not declare. Seven registries were green at
   that moment, because not one of them reads THE MARKUP THIS
   PROJECT SERVES -- the lint reads markup but nobody ran it over
   the tree, and the seven read registries and scripts. The ninth
   is smaller and the same shape: the list of roles with no
   completion event is written out in PROSE in section 6.4, by
   hand, with its count spelled out, and nothing compared it with
   the Set the runtime actually uses. A hand-written count that
   nobody confronts is a number that goes stale on the next
   release -- this one had to be moved from forty-one to forty-six
   by the same change that found it.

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
     6. _ARIA_TO_NAC + _TAG_TO_NAC in js/nac-v2-extensions.js -- the
        two tables the BROWNFIELD path derives a role from.   BY HAND.

   THE SIXTH, and why it was missing. Until 2026-11-27 the derivation
   behind NAC.autoRegister and NAC.adopt returned four words no
   registry declared -- `link`, `toggle`, `select`, `interactive` --
   and WROTE them onto the adopter's elements (PND-135). It is the
   same class of defect as the one that opened this gate, from the
   other side: a producer of roles that nothing compared against the
   vocabulary. The check is one-directional ON PURPOSE: every value
   these tables can produce must be a canonical role, but the
   vocabulary is NOT required to be fully derivable -- most roles are
   declared by an author, not inferred from a tag, and demanding a
   derivation for each would be a gate asking for a worse product.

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
import { setLiteral, objectKeys, mapLiteral } from './runtime-literals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const problems = [];
const notes = [];
function fail(what, detail) { problems.push({ what, detail }); }
function ok(what, detail) { notes.push({ what, detail }); }

/* ---- the literals of the runtime --------------------------------
   setLiteral / objectKeys / mapLiteral come from the ONE producer,
   scripts/runtime-literals.mjs (PND-174). This gate used to carry
   its own copies; they stripped comments correctly, and the other
   two parsers of the same literals -- the contract builder and the
   click suite -- did not. Three parsers of one fact is the defect,
   and it published 95 members of a 78-member Set into the contract.
   Imported, not copied: that is the fix. */

const SPEC = read('SPEC.md');
const NAC  = read('js/nac.js');
const LINT = read('runtime/dist/cli-lint.mjs');

/* ---- 1 vs 2: the document and the runtime ----------------------- */
const specRoles = extractRoles(SPEC);
const runtimeRoles = setLiteral(NAC, '_KNOWN_ROLES_V22', 'js/nac.js', { floor: 20 });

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
  /'([a-z][a-z0-9-]*)'\s*:\s*\[([^\]]*)\]/g, { floor: 10 });
const noEventRoles = setLiteral(NAC, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 });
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

/* ---- 5b: the count, which is the half this gate did not assert ---
   Added 2026-11-28 with PND-174, and it was red on arrival. The
   check above asks whether every published role is DECLARED. A role
   published TWICE is declared, so it passed -- and printed "95
   roles" next to a normative table of 78 without either number
   looking at the other. The cause was upstream (the contract builder
   read the role Set with a regex blind to comments, and every
   comment in that Set names roles in quotes), but the reason it
   reached the signed chain is right here: a gate that reports a
   count it does not compare. */
{
  const published = (contract.roles || []).map((r) => r.role);
  const seen = new Set();
  const dup = [];
  for (const r of published) { if (seen.has(r)) dup.push(r); else seen.add(r); }
  if (dup.length) {
    fail('api/latest/contract.json publishes the same role more than once',
      published.length + ' entries for ' + seen.size + ' distinct roles. Repeated: '
      + [...new Set(dup)].join(', ') + '. The contract is the machine-readable half of '
      + 'section 1: a consumer enumerating the vocabulary from it gets a list whose '
      + 'length is not the size of the vocabulary. Rebuild with node scripts/build-contract-api.mjs --write.');
  } else if (seen.size !== specRoles.length) {
    fail('api/latest/contract.json publishes a different number of roles than the spec table',
      seen.size + ' published vs ' + specRoles.length + ' declared in SPEC.md section 1. '
      + 'The contract is DERIVED from the runtime, so a difference here means the '
      + 'derivation and the normative table disagree about the size of the vocabulary.');
  } else {
    ok('api/latest/contract.json publishes each role exactly once',
      seen.size + ' roles, matching the normative table');
  }
}

/* ---- 6: the brownfield derivation ------------------------------- */
const EXT = read('js/nac-v2-extensions.js');
/* The alias table is read here as well as below: check 6 needs to
   tell "undeclared word" from "declared alias", and those are two
   different messages for the adopter. */
const specAliasesEarly = extractRoleAliases(SPEC);

/* Both tables, read out of the source by name through the one
   producer. Throws rather than returning a short list: a SHORT list
   is the shape of the defect this check exists for, arriving as a
   pass. */

const ariaToNac = mapLiteral(EXT, '_ARIA_TO_NAC', 'js/nac-v2-extensions.js');
const tagToNac  = mapLiteral(EXT, '_TAG_TO_NAC', 'js/nac-v2-extensions.js');

for (const [table, name] of [[ariaToNac, '_ARIA_TO_NAC'], [tagToNac, '_TAG_TO_NAC']]) {
  for (const [from, to] of Object.entries(table)) {
    if (specRoles.includes(to)) continue;
    if (specAliasesEarly[to]) {
      fail(name + ' derives an ALIAS instead of the canonical role',
        '"' + from + '" -> "' + to + '", which SPEC.md 1.5 declares as an alias of "'
        + specAliasesEarly[to] + '". The derivation is a producer: it should emit the '
        + 'canonical spelling, not one the consumer has to resolve.');
      continue;
    }
    fail(name + ' derives a role the document does not declare',
      '"' + from + '" -> "' + to + '", and "' + to + '" is in neither the section 1 table '
      + 'nor the 1.5 alias table. That is PND-135: the brownfield path writes the word it '
      + 'derives onto the adopter element, and a NAC-strict runtime refuses it (SPEC 1.3).');
  }
}

/* The four words of PND-135, named: a regression that reintroduces
   any of them fails with the word in the message rather than with a
   set difference the reader has to compute. */
const PND135_WORDS = ['link', 'toggle', 'select', 'interactive'];
const derivedValues = [...new Set(Object.values(ariaToNac).concat(Object.values(tagToNac)))];
for (const w of PND135_WORDS) {
  if (derivedValues.includes(w)) {
    fail('the brownfield derivation produces "' + w + '" again (PND-135)',
      'that word was removed on 2026-11-27 because no registry declares it; '
      + (w === 'interactive'
          ? '"interactive" is not a role, it is the absence of one -- the derivation returns null and reports it'
          : 'the canonical role it was mapped to is in _ARIA_TO_NAC / _TAG_TO_NAC'));
  }
}

/* And the other half of the fix: the role has to be written where the
   protocol reads it. A revert to the ARIA attribute is a behaviour
   change nothing else in this tree would notice. */
if (/setAttribute\('role',/.test(EXT)) {
  fail('js/nac-v2-extensions.js writes a NAC role into the ARIA role attribute',
    'the ARIA role and the NAC role are different vocabularies (PND-135). The three '
    + 'registration paths write data-nac-role through _applyRoleAttr; a setAttribute(\'role\', ...) '
    + 'here means one of them went back to planting NAC words in the accessibility tree.');
}
if (!EXT.includes("el.setAttribute('data-nac-role', role)")) {
  fail('js/nac-v2-extensions.js no longer writes data-nac-role',
    'the brownfield path has to leave the role where the runtime and the static lint read '
    + 'it, or an adopted tree is invisible to both.');
}

if (!problems.some((p) => p.what.includes('brownfield') || p.what.includes('_ARIA_TO_NAC')
    || p.what.includes('_TAG_TO_NAC') || p.what.includes('nac-v2-extensions'))) {
  ok('the brownfield derivation only produces declared roles',
    Object.keys(ariaToNac).length + ' ARIA mappings + ' + Object.keys(tagToNac).length
    + ' tag mappings -> ' + derivedValues.length + ' distinct roles, all canonical');
}

/* ---- the alias table, in three places --------------------------- */
const specAliases = extractRoleAliases(SPEC);
const runtimeAliases = objectKeys(NAC, '_ROLE_ALIASES', 'js/nac.js',
  /'([a-z][a-z0-9-]*)':\s*'([a-z][a-z0-9-]*)'/g, { floor: 3 });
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

/* ---- 7. the roles a script PLANTS at run time -------------------
   THE SEVENTH REGISTRY (2026-11-27, PND-142), and the measurement
   that found it. The demo plugin for Leaflet -- the only receipt
   this project has against a third-party library, so the example
   an adopter copies -- wrote `data-nac-role="list_item"` from
   renderRows(). That word is in NO registry: it is not in the
   section 1 table, not one of the 1.5 aliases, and it does not
   even have the SHAPE of a role (the vocabulary is
   /^[a-z][a-z0-9-]*\$/ and it carries an underscore). The static
   lint could not see it and neither could the six checks above:
   the lint reads MARKUP and the six read registries, while this
   role only exists once a browser has run the script. The
   canonical word for a row is `row`.

   So this check reads the one thing all of the above skip: the
   string literals a script hands to setAttribute. It is
   one-directional like the sixth -- every literal planted must be
   a declared role or alias; the vocabulary owes nothing to this
   scan. A role built from a variable is out of reach here ON
   PURPOSE: that is the harness mode's job (PND-141), which mounts
   the page and reads the live DOM. What this gate closes is the
   cheap half, which is also the half that actually happened.      */
const PLANT_ROOTS = ['js', 'demos', 'packages', 'e2e', 'scripts', 'runtime'];
const PLANT_SKIP = new Set(['node_modules', '.git', '.tmp', 'evidence', 'i18n', '.forge', 'coverage']);
const PLANT_EXT = /\.(js|mjs|cjs|php|html|ts|tsx|jsx)$/;

function plantFiles(rel, acc) {
  const abs = path.join(ROOT, rel);
  let st;
  try { st = fs.statSync(abs); } catch { return acc; }
  if (st.isFile()) { if (PLANT_EXT.test(rel)) acc.push(rel); return acc; }
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    if (PLANT_SKIP.has(e.name)) continue;
    plantFiles(path.posix.join(rel, e.name), acc);
  }
  return acc;
}

/* A NEGATIVE FIXTURE has to be able to plant an invalid role: that
   is how the suites prove the runtime refuses one. Those files are
   skipped, and the count is PRINTED rather than quietly dropped --
   an exclusion nobody can see is how the six checks above lost
   two words for four minor versions. */
const PLANT_IS_TEST = (rel) => /(^|\/)(test|tests|__tests__)\//.test(rel)
  || /(^|\/)test-[^/]*\.mjs$/.test(rel)
  || /\.(test|spec)\.[a-z]+$/.test(rel);

const plantAll = [];
for (const r of PLANT_ROOTS) plantFiles(r, plantAll);
for (const f of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (f.isFile() && PLANT_EXT.test(f.name)) plantAll.push(f.name);
}
const plantScanned = plantAll.filter((r) => !PLANT_IS_TEST(r));
const plantSkipped = plantAll.length - plantScanned.length;

if (plantScanned.length === 0) {
  /* The PND-134 lesson: a scan that read nothing must not report a
     clean result. Zero files is the same output as a clean tree. */
  fail('the run-time role scan read no files at all',
    'none of ' + PLANT_ROOTS.join(' / ') + ' exists under ' + ROOT + ', so "no undeclared '
    + 'role planted" would be a claim about a tree this gate never opened.');
} else {
  /* PLANT_LOCAL -- the vocabulary a PAGE is allowed to add on its
     own. SPEC 1.4 gives a page NAC.register_role(), so a word that
     is undeclared protocol-wide can still be correct in the tree
     that declares it. Two forms count, and both have to be in the
     same directory as the file doing the planting: a
     register_role('<name>') call, and a nac3.roles.json -- the half
     the static validator can read. */
  const plantLocal = new Map();
  const localFor = (rel) => {
    const dir = rel.indexOf('/') < 0 ? '' : rel.slice(0, rel.lastIndexOf('/'));
    if (plantLocal.has(dir)) return plantLocal.get(dir);
    const words = new Set();
    let entries = [];
    try {
      entries = fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
        .filter((e) => e.isFile()).map((e) => e.name);
    } catch { /* an unreadable directory declares nothing */ }
    for (const name of entries) {
      if (!PLANT_EXT.test(name) && name !== 'nac3.roles.json') continue;
      let body = '';
      try { body = fs.readFileSync(path.join(ROOT, dir, name), 'utf8'); } catch { continue; }
      const reg = /register_role\(\s*['"`]([a-z][a-z0-9-]*)['"`]/g;
      let r;
      while ((r = reg.exec(body)) !== null) words.add(r[1]);
      if (name === 'nac3.roles.json') {
        try {
          const j = JSON.parse(body);
          for (const k of Object.keys(j.roles || {})) words.add(k);
          for (const k of (Array.isArray(j.roles) ? j.roles : [])) {
            if (typeof k === 'string') words.add(k);
            else if (k && typeof k.name === 'string') words.add(k.name);
          }
        } catch { /* a broken roles file declares nothing */ }
      }
    }
    plantLocal.set(dir, words);
    return words;
  };

  const PLANT_RE = /setAttribute\(\s*['"`]data-nac-role['"`]\s*,\s*['"`]([^'"`]*)['"`]\s*\)/g;
  const planted = [];
  for (const rel of plantScanned) {
    const body = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (body.indexOf('data-nac-role') < 0) continue;
    PLANT_RE.lastIndex = 0;
    let m;
    while ((m = PLANT_RE.exec(body)) !== null) {
      const line = body.slice(0, m.index).split('\n').length;
      planted.push({ rel, line, role: m[1] });
    }
  }
  const bad = planted.filter((p) => !specRoles.includes(p.role)
    && !(p.role in specAliases) && !localFor(p.rel).has(p.role));
  const localUsed = planted.filter((p) => !specRoles.includes(p.role)
    && !(p.role in specAliases) && localFor(p.rel).has(p.role));
  for (const p of bad) {
    fail('a script plants a role no registry declares: ' + JSON.stringify(p.role),
      p.rel + ':' + p.line + ' hands "' + p.role + '" to setAttribute(\'data-nac-role\', ...). '
      + 'It is neither in the SPEC.md section 1 table nor an alias of 1.5'
      + (/_/.test(p.role) ? ', and it carries an underscore, which the role grammar forbids' : '')
      + ', and no register_role() call or nac3.roles.json in its own directory declares it either. '
      + 'The static lint cannot see this -- the role only exists once the script runs -- '
      + 'so this is the only gate between it and an adopter who copies the example.');
  }
  if (!bad.length) {
    ok('every role a script plants at run time is declared',
      plantScanned.length + ' source file(s) read (' + plantSkipped
      + ' negative fixture(s) skipped by design), ' + planted.length
      + ' literal setAttribute(data-nac-role) call(s)'
      + (planted.length ? ': ' + [...new Set(planted.map((p) => p.role))].sort().join(', ') : '')
      + (localUsed.length ? '. ' + localUsed.length + ' of them declared locally by SPEC 1.4: '
         + [...new Set(localUsed.map((p) => p.role))].sort().join(', ') : ''));
  }
}

/* ---- 8. the MARKUP THIS PROJECT SERVES --------------------------
   THE EIGHTH REGISTRY (PND-152, v2.9.0). The one thing the other
   seven skip. They read registries and scripts; the static lint
   reads markup but was never run over the whole tree, so the
   measurement that found this had to be made by hand:

     node runtime/dist/cli.js validate . --json
     -> 45 677 dom_role_unknown over 526 files

   and the roles were `heading`, `list-item`, `code`,
   `code-inline` and `note` -- document structure, emitted by ONE
   producer (scripts/build-spec-html.mjs) onto every page it
   renders, including the ten copies of the normative text itself.
   v2.9.0 declares the five. This is the gate that would have seen
   it on the push that introduced it, and the one that sees the
   next word somebody paints by hand.

   One-directional, like the sixth and seventh: every role painted
   must be declared, and the vocabulary owes nothing to the markup.
   A page may still add a word of its own (SPEC 1.4), and that is
   recognised by the same two forms as registry 7 -- a
   register_role() call or a nac3.roles.json in its own directory.

   NEGATIVE FIXTURES are skipped and COUNTED: a suite proves the
   validator refuses an invented role by containing one.          */
const MARKUP_SKIP = new Set(['node_modules', '.git', '.tmp', '.forge', 'coverage',
  'evidence', 'internal']);
const MARKUP_EXT = /\.(html|htm|php|cshtml)$/;
const MARKUP_IS_FIXTURE = (rel) => /(^|\/)(test|tests|__tests__|fixtures)(\/|$)/.test(rel);

function markupFiles(rel, acc) {
  const abs = rel ? path.join(ROOT, rel) : ROOT;
  let entries;
  try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    if (MARKUP_SKIP.has(e.name)) continue;
    const next = rel ? path.posix.join(rel, e.name) : e.name;
    if (e.isDirectory()) markupFiles(next, acc);
    else if (MARKUP_EXT.test(e.name)) acc.push(next);
  }
  return acc;
}

/* The vocabulary a page is allowed to add on its own: same two
   forms as registry 7, resolved per directory and cached. */
const markupLocalCache = new Map();
function markupLocal(rel) {
  const dir = rel.indexOf('/') < 0 ? '' : rel.slice(0, rel.lastIndexOf('/'));
  if (markupLocalCache.has(dir)) return markupLocalCache.get(dir);
  const words = new Set();
  let entries = [];
  try {
    entries = fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
      .filter((e) => e.isFile()).map((e) => e.name);
  } catch { /* an unreadable directory declares nothing */ }
  for (const name of entries) {
    if (!/\.(js|mjs|cjs|html|htm|php|ts|tsx|jsx)$/.test(name) && name !== 'nac3.roles.json') continue;
    let body = '';
    try { body = fs.readFileSync(path.join(ROOT, dir, name), 'utf8'); } catch { continue; }
    const reg = /register_role\(\s*['"`]([a-z][a-z0-9-]*)['"`]/g;
    let r;
    while ((r = reg.exec(body)) !== null) words.add(r[1]);
    if (name === 'nac3.roles.json') {
      try {
        const j = JSON.parse(body);
        for (const k of Object.keys(j.roles || {})) words.add(k);
        for (const k of (Array.isArray(j.roles) ? j.roles : [])) {
          if (typeof k === 'string') words.add(k);
          else if (k && typeof k.name === 'string') words.add(k.name);
        }
      } catch { /* a broken roles file declares nothing */ }
    }
  }
  markupLocalCache.set(dir, words);
  return words;
}

{
  const all = markupFiles('', []);
  const scanned = all.filter((r) => !MARKUP_IS_FIXTURE(r));
  const skipped = all.length - scanned.length;
  if (!scanned.length) {
    fail('the served-markup role scan read no files at all',
      'no .html / .php under ' + ROOT + ', so "no undeclared role painted" would be a claim '
      + 'about a tree this gate never opened (the PND-134 lesson).');
  } else {
    const painted = new Map();
    let elements = 0;
    for (const rel of scanned) {
      let body = '';
      try { body = fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { continue; }
      if (body.indexOf('data-nac-role') < 0) continue;
      for (const m of body.matchAll(/data-nac-role="([^"]*)"/g)) {
        elements += 1;
        const role = m[1];
        if (specRoles.includes(role) || (role in specAliases)) continue;
        if (markupLocal(rel).has(role)) continue;
        if (!painted.has(role)) painted.set(role, { count: 0, files: new Set() });
        const e = painted.get(role);
        e.count += 1;
        e.files.add(rel);
      }
    }
    for (const [role, e] of painted) {
      fail('the markup this project serves paints a role no registry declares: ' + JSON.stringify(role),
        e.count + ' element(s) in ' + e.files.size + ' file(s), e.g. ' + [...e.files][0]
        + '. It is neither in the SPEC.md section 1 table nor an alias of 1.5, and no '
        + 'register_role() call or nac3.roles.json in its own directory declares it. This is '
        + 'the registry the other eight skip: on 2026-11-27 it held 45 677 elements across 526 '
        + 'pages, including the ten copies of the normative text (PND-152).');
    }
    if (!painted.size) {
      ok('every role the served markup paints is declared',
        scanned.length + ' markup file(s) read (' + skipped + ' fixture(s) skipped by design), '
        + elements + ' element(s) carrying data-nac-role');
    }
  }
}

/* ---- 9. the PROSE list of section 6.4 ---------------------------
   THE NINTH REGISTRY (PND-152, v2.9.0). Section 6.4 writes out, by
   hand and in prose, every role with no completion event of its
   own -- "listed because the absence is part of the contract, not
   an oversight" -- and spells the count out in words. Nothing
   compared that paragraph with _CLICK_NO_EVENT_ROLES. The count
   had to move from forty-one to forty-six in this release, and
   the day it does not move with the Set is the day the normative
   text promises an absence that is no longer there.             */
function numberWord(n) {
  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
    'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
    'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (n < 20) return ones[n];
  if (n > 99) return null;
  const t = tens[Math.floor(n / 10)];
  const o = n % 10;
  return o ? t + '-' + ones[o] : t;
}

{
  const lead = /\*\*The ([a-z-]+) roles with no completion event of their own\.\*\*([\s\S]*?)\n\n/
    .exec(SPEC);
  if (!lead) {
    fail('section 6.4 no longer states the roles with no completion event',
      'this gate confronts that prose list with _CLICK_NO_EVENT_ROLES and refuses to guess where it went');
  } else {
    const prose = new Set([...lead[2].matchAll(/`([a-z][a-z0-9-]*)`/g)].map((m) => m[1]));
    const runtime = new Set(noEventRoles);
    const onlyProse = [...prose].filter((r) => !runtime.has(r));
    const onlyRuntime = [...runtime].filter((r) => !prose.has(r));
    if (onlyProse.length || onlyRuntime.length) {
      fail('the prose list of section 6.4 disagrees with _CLICK_NO_EVENT_ROLES',
        (onlyProse.length ? 'only in the prose: ' + onlyProse.join(', ') + '. ' : '')
        + (onlyRuntime.length ? 'only in the runtime: ' + onlyRuntime.join(', ') + '. ' : '')
        + 'The paragraph is hand-written and the Set is what click() reads: a role the text '
        + 'promises has no completion event, while the runtime waits for one, is the exact '
        + 'defect D-28 closed from the other side.');
    } else if (lead[1] !== numberWord(prose.size)) {
      fail('section 6.4 spells the wrong count',
        'the paragraph says "' + lead[1] + '" and lists ' + prose.size + ' roles ("'
        + numberWord(prose.size) + '"). The count is written out by hand, so it goes stale on '
        + 'the release that adds a role -- which is what this check is for.');
    } else {
      ok('the prose list of section 6.4 agrees with the runtime',
        prose.size + ' roles with no completion event, spelled "' + lead[1] + '"');
    }
  }
}

/* ---- report ----------------------------------------------------- */
console.log('');
console.log('Role registries -- nine places, confronted');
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
            Object.keys(specAliases).length + ' declared aliases agree across nine registries.');
