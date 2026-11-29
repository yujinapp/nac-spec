/**
 * autoregister-roles.mjs -- the vocabulary of the BROWNFIELD path.
 *
 * WHY THIS SUITE EXISTS (PND-135, measured 2026-11-26 against an ERP
 * with 920 interface modules -- the exact case NAC.autoRegister and
 * NAC.adopt were written for).
 *
 * `_deriveRole()` in js/nac-v2-extensions.js returned four words that
 * no registry of this protocol declares:
 *
 *     <a href>                 -> 'link'
 *     <input type=checkbox>    -> 'toggle'
 *     <select>                 -> 'select'
 *     anything else            -> 'interactive'
 *
 * None is in the normative table of SPEC.md section 1, none is one of
 * the seven declared aliases of 1.5, none is in the runtime's own
 * known-role set. And autoRegister did not keep them to itself: it
 * wrote the word onto the adopter's element.
 *
 * That is not a tidiness complaint. SPEC 1.3 says a NAC-strict runtime
 * SHOULD refuse an unknown role at register time, and strict has been
 * the default since 2.3 -- so the path this project opened in 2.0 to
 * adopt a legacy tree produced exactly what the adopter's own runtime
 * rejects. The same producer/consumer asymmetry 2.8.0 closed for the
 * 52 roles the tree used and the text did not declare, arriving from
 * the other side.
 *
 * AND A SECOND DEFECT, found while fixing the first and asserted here
 * because it is the same line of code: all three registration paths
 * wrote the NAC role into the ARIA `role` attribute, which is a
 * different vocabulary. For `button` and `link` that wrote the
 * element's own implicit ARIA role back onto it (no effect); for
 * `toggle`, `select`, `field` and `interactive` it wrote tokens WAI-ARIA
 * does not define, which a user agent ignores -- so no assistive
 * technology ever saw any of it, while `data-nac-role`, the attribute
 * the runtime and the static lint actually read, was left empty.
 *
 * The role tables come from SPEC.md through scripts/spec-levels.mjs,
 * never from a copy here: a suite carrying its own role list passes
 * while the document and the code disagree, which is the failure mode
 * the whole v2.8 release exists to close.
 *
 * ASCII only.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el, HEvent } from './lib/dom-harness.mjs';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');

let passed = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); return; }
  failures.push(name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL  ' + name + (detail ? '  -- ' + detail : ''));
}

const { extractRoles, extractRoleAliases } = await import(
  url.pathToFileURL(path.join(ROOT, 'scripts', 'spec-levels.mjs')).href);
const SPEC = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
const ROLES = extractRoles(SPEC);
const ALIASES = extractRoleAliases(SPEC);

/* The brownfield page: no data-nac-* anywhere except the action
   attribute on the two cards, which is what a tree being adopted
   looks like. One scope host, so autoRegister has an ancestor to
   inherit from. */
function page() {
  return [el('article', { 'data-nac-id': 'shell', 'data-nac-role': 'plugin', 'data-nac-plugin': 'shell' }, [
    el('button', { id: 'btn' }, []),
    el('a', { id: 'lnk', href: '/somewhere' }, []),
    el('a', { id: 'anchor-no-href' }, []),
    el('input', { id: 'chk', type: 'checkbox' }, []),
    el('input', { id: 'rad', type: 'radio' }, []),
    el('input', { id: 'txt', type: 'text' }, []),
    el('input', { id: 'rng', type: 'range' }, []),
    el('textarea', { id: 'ta' }, []),
    el('select', { id: 'sel' }, []),
    el('select', { id: 'selm', multiple: '' }, []),
    el('div', { id: 'card', 'data-nac-action': 'open_card' }, []),
    el('div', { id: 'plain' }, []),
    el('div', { id: 'aria-chk', role: 'checkbox' }, []),
    el('div', { id: 'aria-dialog', role: 'dialog' }, []),
    el('div', { id: 'aria-marquee', role: 'marquee' }, []),
    el('div', { id: 'aria-nacrole', role: 'panel' }, []),
    el('div', { id: 'declared', 'data-nac-role': 'slider' }, []),
  ])];
}

function harness(opts) {
  const o = opts || {};
  const h = loadRuntime({
    extensions: true,
    mutateExt: o.mutateExt,
    mutate: o.mutate,
    tree: o.tree || page(),
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

/* autoRegister in permissive i18n: the strict default SKIPS an element
   with no data-i18n-key and returns null, which would make every case
   below about i18n instead of about roles. */
function adoptOne(h, id, opts) {
  const node = h.document.querySelector('#' + id);
  if (!node) throw new Error('no element with id ' + id + ' in the fixture');
  const entry = h.NAC.autoRegister(node, Object.assign({ i18n_strict: 'permissive' }, opts || {}));
  return { node, entry };
}

/* ==================================================================
   1. THE FOUR WORDS ARE GONE, and what replaced each one is declared.
   ================================================================== */
{
  const h = harness();

  const cases = [
    ['btn', 'button', 'a <button> is a button'],
    ['lnk', 'action', 'an <a href> is an action, not "link"'],
    ['chk', 'option', 'a checkbox is an option, not "toggle"'],
    ['rad', 'option', 'a radio is an option, not "toggle"'],
    ['txt', 'field', 'a text input is a field'],
    ['rng', 'slider', 'a range input is a slider'],
    ['ta', 'field', 'a textarea is a field'],
    ['sel', 'combobox', 'a <select> is a combobox, not "select"'],
    ['selm', 'listbox', 'a <select multiple> is a listbox'],
    ['card', 'action', 'a div carrying data-nac-action is an action, not "interactive"'],
    ['aria-chk', 'option', 'role="checkbox" maps to the NAC role option'],
    ['aria-dialog', 'modal', 'role="dialog" maps to the NAC role modal'],
    ['declared', 'slider', 'a declared data-nac-role is read, not re-derived'],
  ];

  for (const [id, expected, label] of cases) {
    const { entry } = adoptOne(h, id);
    check(label, entry && entry.role === expected,
      'got ' + JSON.stringify(entry && entry.role));
  }

  /* The point of the whole item, stated as one assertion over what an
     AGENT reads: describe_v2().v2_scope_entries is the manifest this
     path publishes, and every role in it has to be a word SPEC.md
     section 1 declares. Before the fix, five of these thirteen were
     words no registry had. */
  const words = (h.NAC.describe_v2().v2_scope_entries || [])
    .map((e) => e.role).filter(Boolean);
  check('every role this path published to an agent is declared in SPEC.md section 1',
    words.length >= 13 && words.every((r) => ROLES.includes(r)),
    words.length + ': ' + JSON.stringify([...new Set(words)]));
  check('and none of the four undeclared words survives',
    !words.some((r) => ['link', 'toggle', 'select', 'interactive'].includes(r)),
    JSON.stringify([...new Set(words)]));
}

/* ==================================================================
   2. WHAT IT REFUSES TO GUESS. `interactive` was not a role: it was
      the absence of one, and the absence is now reported.
   ================================================================== */
{
  const h = harness();

  const plain = adoptOne(h, 'plain');
  check('a plain <div> with nothing to go on gets NO role',
    plain.entry && plain.entry.role === null,
    JSON.stringify(plain.entry && plain.entry.role));
  check('and nothing is planted on the element',
    plain.node.getAttribute('data-nac-role') === null
      && plain.node.getAttribute('role') === null,
    'data-nac-role=' + plain.node.getAttribute('data-nac-role')
      + ' role=' + plain.node.getAttribute('role'));
  check('the refusal is REPORTED, with the slug and the tag it could not decide',
    h.eventsOfType('nac:autoregister_role_underivable')
      .some((e) => e.detail && e.detail.slug === plain.entry.slug && e.detail.tag === 'div'),
    JSON.stringify(h.eventsOfType('nac:autoregister_role_underivable').map((e) => e.detail)));
  check('and the report names the three ways the adopter can answer it',
    h.eventsOfType('nac:autoregister_role_underivable')
      .some((e) => /data-nac-role/.test(e.detail.hint) && /register_role/.test(e.detail.hint)),
    JSON.stringify(h.eventsOfType('nac:autoregister_role_underivable').map((e) => e.detail.hint)));

  /* An anchor with no href is not an action: it has no destination.
     The old code called it `interactive`. */
  const dead = adoptOne(h, 'anchor-no-href');
  check('an <a> with no href gets no role either',
    dead.entry && dead.entry.role === null,
    JSON.stringify(dead.entry && dead.entry.role));

  /* An ARIA role with no NAC equivalent: `marquee` is a real ARIA
     role and not a NAC one, and mapping it to something would be the
     same invention with better manners.

     This example was `tooltip` until v2.10, which declared that word
     as a canonical role -- so the derivation started mapping
     role="tooltip" to it, which is CORRECT (a new word gets its
     brownfield coverage for free) and made the premise of this case
     false. The case is about an ARIA role the vocabulary does not
     have, so the example moved rather than the assertion. */
  const tip = adoptOne(h, 'aria-marquee');
  check('an ARIA role with no NAC equivalent is not mapped to a guess',
    tip.entry && tip.entry.role === null,
    JSON.stringify(tip.entry && tip.entry.role));

  /* And the registration still HAPPENS. A role it cannot derive must
     not cost the adopter the id and the label, which are the half of
     discoverability that does not depend on the vocabulary. */
  check('an element with no derivable role is still registered, with its id',
    plain.node.getAttribute('data-nac-id') === plain.entry.slug,
    String(plain.node.getAttribute('data-nac-id')));
}

/* ==================================================================
   3. THE ROLE GOES WHERE THE PROTOCOL READS IT.
   ================================================================== */
{
  const h = harness();
  const { node } = adoptOne(h, 'lnk');
  check('the derived role is written to data-nac-role',
    node.getAttribute('data-nac-role') === 'action',
    String(node.getAttribute('data-nac-role')));
  check('and NOT into the ARIA role attribute, which is another vocabulary',
    node.getAttribute('role') === null,
    String(node.getAttribute('role')));

  /* An author who declared either attribute keeps it: these paths
     write only what is absent, and that was true before. */
  const h2 = harness();
  const declared = adoptOne(h2, 'declared');
  check('an element that already declares data-nac-role is not overwritten',
    declared.node.getAttribute('data-nac-role') === 'slider',
    String(declared.node.getAttribute('data-nac-role')));

  const h3 = harness();
  const ariaKept = adoptOne(h3, 'aria-chk');
  check('an ARIA role the page set is left exactly as the page set it',
    ariaKept.node.getAttribute('role') === 'checkbox',
    String(ariaKept.node.getAttribute('role')));
  check('while the NAC role it maps to lands in data-nac-role',
    ariaKept.node.getAttribute('data-nac-role') === 'option',
    String(ariaKept.node.getAttribute('data-nac-role')));
}

/* ==================================================================
   4. THE TREES THIS ALREADY TOUCHED. An earlier version of
      _deriveRole wrote NAC roles into the ARIA attribute, so pages
      carrying role="panel" exist. `panel` is a declared alias of
      `region` (SPEC 1.5), and the derivation resolves it rather than
      reporting the spelling as unknown.
   ================================================================== */
{
  const h = harness();
  const { entry, node } = adoptOne(h, 'aria-nacrole');
  check('a legacy spelling in the ARIA attribute resolves to its canonical role',
    entry && entry.role === ALIASES.panel && entry.role === 'region',
    JSON.stringify(entry && entry.role) + ' (spec says ' + ALIASES.panel + ')');
  check('and the canonical spelling is what lands in the DOM',
    node.getAttribute('data-nac-role') === 'region',
    String(node.getAttribute('data-nac-role')));
}

/* ==================================================================
   5. THE DOOR 2.8.0 OPENED, honoured here too: a page that declared
      its own role with NAC.register_role() gets it accepted by the
      brownfield path. Before this, the only vocabulary the derivation
      could produce was the one it had typed into itself.
   ================================================================== */
{
  const h = harness();
  h.NAC.register_role('gantt-bar', { events: ['nac:gantt:moved'] });
  const node = h.document.querySelector('#plain');
  node.setAttribute('data-nac-role', 'gantt-bar');
  const entry = h.NAC.autoRegister(node, { i18n_strict: 'permissive' });
  check('a role this page registered is accepted by autoRegister',
    entry && entry.role === 'gantt-bar', JSON.stringify(entry && entry.role));

  /* The other direction, which is the one that matters: a word NOBODY
     declared is still refused, registered roles or not. */
  const h2 = harness();
  const n2 = h2.document.querySelector('#plain');
  n2.setAttribute('data-nac-role', 'totalmente-inventado');
  const e2 = h2.NAC.autoRegister(n2, { i18n_strict: 'permissive' });
  check('a word no registry declares is refused even when written by the author',
    e2 && e2.role === null, JSON.stringify(e2 && e2.role));
}

/* ==================================================================
   6. derive.role and adopt(): the two other ways a role enters.
      A host-supplied role goes through the vocabulary like everything
      else -- the courtesy is the same, and so is the reason.
   ================================================================== */
{
  const h = harness();
  const explicit = adoptOne(h, 'plain', { derive: { role: 'region' } });
  check('an explicit derive.role that IS declared is honoured',
    explicit.entry && explicit.entry.role === 'region',
    JSON.stringify(explicit.entry && explicit.entry.role));

  const h2 = harness();
  const bogus = adoptOne(h2, 'plain', { derive: { role: 'interactive' } });
  check('an explicit derive.role that is NOT declared is refused, not planted',
    bogus.entry && bogus.entry.role === null,
    JSON.stringify(bogus.entry && bogus.entry.role));
  check('and the refusal is reported for it too',
    h2.eventsOfType('nac:autoregister_role_underivable').length > 0,
    String(h2.eventsOfType('nac:autoregister_role_underivable').length));

  /* NAC.adopt(): the rule-driven path. Same derivation, same tables. */
  const h3 = harness();
  h3.NAC.adopt({ selector: 'a', parent: null, observe: false });
  const lnk = h3.document.querySelector('#lnk');
  check('adopt() writes a declared role too',
    lnk.getAttribute('data-nac-role') === 'action',
    String(lnk.getAttribute('data-nac-role')));
  check('adopt() does not write the ARIA attribute either',
    lnk.getAttribute('role') === null, String(lnk.getAttribute('role')));

  const h4 = harness();
  h4.NAC.adopt({
    selector: 'div', parent: null, observe: false,
    derive: { role: () => 'interactive' },
  });
  const plain = h4.document.querySelector('#plain');
  check('an adopt rule whose derive.role invents a word plants nothing',
    plain.getAttribute('data-nac-role') === null,
    String(plain.getAttribute('data-nac-role')));
}

/* ==================================================================
   7. scope().register(): the declared path. A host that declares a
      role gets it written where the protocol reads it, and an
      undeclared one is reported -- but this path must NOT start
      throwing: an adopter upgrading a minor version does not get an
      exception out of a call that worked yesterday (SPEC 12, promise
      2).
   ================================================================== */
{
  const h = harness();
  const node = h.document.querySelector('#plain');
  const sc = h.NAC.scope({ slug: 'app', label_i18n: { es: 'App', en: 'App' } });
  sc.register({ slug: 'thing', role: 'region', element: node,
                label_i18n: { es: 'Cosa', en: 'Thing' } });
  check('a declared role reaches data-nac-role through scope().register',
    node.getAttribute('data-nac-role') === 'region',
    String(node.getAttribute('data-nac-role')));

  const h2 = harness();
  const n2 = h2.document.querySelector('#plain');
  const sc2 = h2.NAC.scope({ slug: 'app', label_i18n: { es: 'App', en: 'App' } });
  let threw = null;
  try {
    sc2.register({ slug: 'thing', role: 'interactive', element: n2,
                   label_i18n: { es: 'Cosa', en: 'Thing' } });
  } catch (e) { threw = e; }
  check('an undeclared role does NOT make scope().register throw',
    threw === null, threw ? String(threw.message).slice(0, 80) : '');
  check('and it is not written to the element',
    n2.getAttribute('data-nac-role') === null,
    String(n2.getAttribute('data-nac-role')));
  check('but it IS reported',
    h2.eventsOfType('nac:autoregister_role_underivable').length > 0,
    String(h2.eventsOfType('nac:autoregister_role_underivable').length));
}

/* ==================================================================
   8. THE TABLES AGREE WITH THE DOCUMENT. Read out of the source, so
      a word added to either table without being declared fails here
      as well as in scripts/check-role-registries.mjs -- the gate sees
      the repository, this sees the shipped file.
   ================================================================== */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'nac-v2-extensions.js'), 'utf8');
  const grab = (name) => {
    const m = src.match(new RegExp('var\\s+' + name + '\\s*=\\s*\\{([\\s\\S]*?)\\n  \\};'));
    if (!m) throw new Error('cannot find ' + name + ' in js/nac-v2-extensions.js');
    const body = m[1].replace(/\/\*[\s\S]*?\*\//g, '');
    const out = {};
    for (const q of body.matchAll(/'([a-z][a-z0-9:-]*)'\s*:\s*'([a-z][a-z0-9-]*)'/g)) out[q[1]] = q[2];
    return out;
  };
  const aria = grab('_ARIA_TO_NAC');
  const tags = grab('_TAG_TO_NAC');
  check('the ARIA mapping table is read, and is not empty',
    Object.keys(aria).length >= 20, String(Object.keys(aria).length));
  check('the tag mapping table is read, and is not empty',
    Object.keys(tags).length >= 8, String(Object.keys(tags).length));

  const values = [...new Set(Object.values(aria).concat(Object.values(tags)))];
  const undeclared = values.filter((r) => !ROLES.includes(r));
  check('every value of both tables is a canonical role of SPEC.md section 1',
    undeclared.length === 0, 'undeclared: ' + JSON.stringify(undeclared));

  /* The four words of the finding, as a regression that names them:
     if any of them comes back as a table value, this fails with the
     word in the message. */
  const banned = values.filter((r) => ['link', 'toggle', 'select', 'interactive'].includes(r));
  check('none of the four undeclared words is a table value again',
    banned.length === 0, JSON.stringify(banned));
}

/* ==================================================================
   9. RED. Each case plants one real mutation in the bytes of
      js/nac-v2-extensions.js, in memory, and asserts the suite can
      SEE it. A lock nobody watched fail is a lock nobody has.
   ================================================================== */
async function red(label, mutateExt, probe) {
  let outcome;
  try {
    const h = harness({ mutateExt });
    outcome = await probe(h);
  } catch (e) {
    if (/matched nothing/.test(e.message)) {
      outcome = { red: false, why: 'the mutation anchor is gone: ' + e.message.slice(0, 90) };
    } else {
      outcome = { red: true, why: 'threw: ' + e.message.slice(0, 80) };
    }
  }
  check('RED ' + label, outcome && outcome.red === true,
    outcome ? outcome.why : 'the mutation changed nothing observable');
}

await red('the old derivation comes back: an <a href> is "link" again',
  (s) => s.replace("    'a':                'action',", "    'a':                'link',"),
  (h) => {
    const { entry } = adoptOne(h, 'lnk');
    return { red: entry.role !== 'action', why: 'it still derived action' };
  });

/* The fallback, mutated to GUESS a DECLARED word rather than an
   invented one: `interactive` is stopped by the vocabulary check one
   layer up, so that mutation would be caught for the wrong reason --
   and a red case that passes for the wrong reason is worse than no
   red case. `region` is canonical, so only the "it does not guess"
   property can see this one. */
await red('the fallback guesses a role instead of returning null',
  (s) => s.replace('    /* 5. Nothing. The caller says so out loud; it does not invent. */\n    return null;',
                   "    return _declaredRole('region');"),
  (h) => {
    const { entry, node } = adoptOne(h, 'plain');
    return { red: entry.role !== null || node.getAttribute('data-nac-role') !== null,
             why: 'the plain div still got no role' };
  });

await red('the vocabulary is no longer consulted: any word passes',
  (s) => s.replace('  function _declaredRole(word) {\n    if (!word) return null;',
                   '  function _declaredRole(word) {\n    if (!word) return null;\n    return String(word).toLowerCase();'),
  (h) => {
    const n = h.document.querySelector('#plain');
    n.setAttribute('data-nac-role', 'totalmente-inventado');
    const e = h.NAC.autoRegister(n, { i18n_strict: 'permissive' });
    return { red: e.role === 'totalmente-inventado',
             why: 'the invented word was still refused' };
  });

await red('the role goes back into the ARIA attribute',
  (s) => s.replace("    if (!el.getAttribute('data-nac-role')) el.setAttribute('data-nac-role', role);",
                   "    if (!el.getAttribute('role')) el.setAttribute('role', role);"),
  (h) => {
    const { node } = adoptOne(h, 'lnk');
    return { red: node.getAttribute('role') === 'action'
                  && node.getAttribute('data-nac-role') === null,
             why: 'the role still landed in data-nac-role' };
  });

await red('the refusal stops being reported',
  (s) => s.replace('  function _warnUnderivableRole(slug, el) {\n    try {',
                   '  function _warnUnderivableRole(slug, el) {\n    if (true) return;\n    try {'),
  (h) => {
    adoptOne(h, 'plain');
    return { red: h.eventsOfType('nac:autoregister_role_underivable').length === 0,
             why: 'the event was still emitted' };
  });

await red('data-nac-action stops being read, so the cards lose their role',
  (s) => s.replace("    if (el.getAttribute('data-nac-action')) return _declaredRole('action');", ''),
  (h) => {
    const { entry } = adoptOne(h, 'card');
    return { red: entry.role !== 'action', why: 'the card still derived action' };
  });

await red('an author-declared data-nac-role is overwritten again',
  (s) => s.replace("    var declared = el.getAttribute('data-nac-role');\n    if (declared) return _declaredRole(declared);", ''),
  (h) => {
    const { entry } = adoptOne(h, 'declared');
    return { red: entry.role !== 'slider', why: 'the declared role still won' };
  });

/* ------------------------------------------------------------------ */
console.log('');
if (failures.length) {
  console.error('AUTOREGISTER-ROLES FAIL -- ' + failures.length + ' of ' + (passed + failures.length));
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('AUTOREGISTER-ROLES PASS -- ' + passed + ' checks');
void HEvent;
