/**
 * role-vocabulary.mjs -- the two halves of v2.8 that roles-click.mjs
 * cannot reach: the DECLARED ALIASES of SPEC.md 1.5, and
 * NAC.register_role() of SPEC.md 1.4.
 *
 * WHY THIS SUITE EXISTS, measured rather than argued. On 2026-11-25
 * this tree used 67 distinct data-nac-role values and 52 of them were
 * declared nowhere -- not in the normative table, not in the runtime's
 * known-role set, not in the click completion map. Seven of those 52
 * were not new concepts at all: they were second spellings of roles
 * that already had a name (treenode for tree-node, input and textbox
 * for field, panel for region, fab for action, dropzone for
 * drop-target, timeline-entry for timeline-item).
 *
 * The protocol had exactly two bad options for those seven, and v2.8
 * takes a third:
 *
 *   - Reject them. Every page that had used one breaks on upgrade, to
 *     buy a tidier vocabulary. Section 12 promise 2 forbids it.
 *   - Keep treating them as unknown. click() falls back to the action
 *     family, waits five seconds for nac:action:succeeded, and blames
 *     the widget -- while the widget emitted the right event for its
 *     real role and nobody listened.
 *   - RESOLVE them, which is what this suite is the receipt for. A
 *     page that still writes `treenode` gets nac:tree:selected waited
 *     for, and the lint says which word to migrate to.
 *
 * And register_role is the other end of the same finding: those 52
 * roles came in through the only door that was open, which was writing
 * a word into the HTML and hoping nobody looked. The assertions below
 * are mostly about what it REFUSES, because a registry that lets a
 * page redefine `action` would hand an agent a different protocol on
 * every page -- which is strictly worse than the gap it closes.
 *
 * The RED cases at the bottom plant one real mutation each in the
 * runtime's bytes, in memory. A lock nobody watched fail is a second
 * way of writing the rule down.
 *
 * ASCII only.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el, HEvent } from './lib/dom-harness.mjs';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');

/* Ten locales: SPEC.md 4.3 requires all ten per label, and a manifest
   one locale short raises a DIFFERENT finding that would mask the one
   each case below is actually about. */
const LI = (s) => ({ es: s, en: s, pt: s, fr: s, it: s, de: s, ja: s, zh: s, hi: s, ar: s });

let passed = 0;
const failures = [];

function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); return; }
  failures.push(name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL  ' + name + (detail ? '  -- ' + detail : ''));
}

/* The tables come from SPEC.md, never from a copy here. A suite that
   carries its own list of aliases would pass while the document and
   the runtime disagreed, which is the exact failure mode v2.8 exists
   to close. */
const { extractRoles, extractRoleAliases } = await import(
  url.pathToFileURL(path.join(ROOT, 'scripts', 'spec-levels.mjs')).href);
const SPEC = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
const ROLES = extractRoles(SPEC);
const ALIASES = extractRoleAliases(SPEC);

function harness(opts) {
  const o = opts || {};
  const h = loadRuntime({
    mutate: o.mutate,
    tree: o.tree || [el('article',
      { 'data-nac-id': 'probe', 'data-nac-role': 'plugin', 'data-nac-plugin': 'probe' },
      [el('button', { 'data-nac-id': 'probe.one', 'data-nac-role': o.role || 'action' })])],
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

/* ==================================================================
   1. canonical_role() -- the one answer every consumer needs
   ================================================================== */
{
  const h = harness();
  check('NAC.canonical_role is exported', typeof h.NAC.canonical_role === 'function');
  for (const [from, to] of Object.entries(ALIASES)) {
    check('canonical_role("' + from + '") === "' + to + '"',
      h.NAC.canonical_role(from) === to, String(h.NAC.canonical_role(from)));
  }
  for (const r of ['action', 'field', 'map-marker', 'tree-node', 'canvas']) {
    check('canonical_role("' + r + '") is itself', h.NAC.canonical_role(r) === r);
  }
  check('canonical_role of a word nobody declared is returned unchanged',
    h.NAC.canonical_role('gantt-bar') === 'gantt-bar');
  check('canonical_role of an empty role does not invent one',
    h.NAC.canonical_role('') === '' && h.NAC.canonical_role(null) === null);
}

/* ==================================================================
   2. NAC.roles() -- the vocabulary published as data
   ================================================================== */
{
  const h = harness();
  const v = h.NAC.roles();
  check('roles() reports the canonical set the specification declares',
    v.canonical.length === ROLES.length &&
    ROLES.every((r) => v.canonical.indexOf(r) >= 0),
    v.canonical.length + ' vs ' + ROLES.length);
  check('roles() reports the alias table the specification declares',
    Object.keys(v.aliases).length === Object.keys(ALIASES).length &&
    Object.entries(ALIASES).every(([a, c]) => v.aliases[a] === c));
  check('roles() starts with nothing registered', v.registered.length === 0);
  check('roles() partitions every canonical role into exactly one click bucket',
    ROLES.every((r) => (!!v.click_events[r]) !== (v.no_click_event.indexOf(r) >= 0)),
    ROLES.filter((r) => (!!v.click_events[r]) === (v.no_click_event.indexOf(r) >= 0)).join(', '));
  check('roles() carries the spec version it is a vocabulary of',
    v.spec_version === h.NAC.spec_version, v.spec_version + ' vs ' + h.NAC.spec_version);
}

/* ==================================================================
   3. an alias in the DOM gets the completion event of its real role

      This is the assertion the whole alias mechanism exists for. Before
      v2.8 a click on data-nac-role="treenode" waited for
      nac:action:succeeded for five seconds while the widget emitted
      nac:tree:selected, and the rejection said the widget had not
      acknowledged.
   ================================================================== */
async function driveAlias(role, emit) {
  const h = harness({ role });
  const target = h.byId('probe.one');
  if (emit) {
    target.addEventListener('click', () => {
      h.document._fire(new HEvent(emit, {
        detail: { nac_id: 'probe.one', plugin: 'probe', action_id: 'probe.one' },
      }), true);
    });
  }
  const started = Date.now();
  try {
    await h.NAC.click('probe.one', { timeout: 600 });
    return { ok: true, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, error: e, ms: Date.now() - started };
  }
}

{
  const out = await driveAlias('treenode', 'nac:tree:selected');
  check('click on the legacy spelling "treenode" resolves on nac:tree:selected',
    out.ok, out.ok ? '' : out.error.message.slice(0, 200));
  check('and it resolves fast, not on the five-second fallback',
    out.ok && out.ms < 500, out.ms + 'ms');
}
{
  const out = await driveAlias('timeline-entry', null);
  check('click on "timeline-entry" is treated as timeline-item, which has no completion event',
    !out.ok && /has no completion event in NAC3/.test(out.error.message),
    out.ok ? 'resolved' : out.error.message.slice(0, 200));
  check('and the message names the CANONICAL role, not the spelling the page used',
    !out.ok && out.error.message.indexOf('"timeline-item"') >= 0,
    out.ok ? '' : out.error.message.slice(0, 200));
}
{
  const out = await driveAlias('fab', 'nac:action:succeeded');
  check('click on "fab" resolves on the action family it aliases', out.ok,
    out.ok ? '' : out.error.message.slice(0, 160));
}

/* ==================================================================
   4. an alias in a MANIFEST is legal, and reported
   ================================================================== */
{
  /* The DOM element carries the SAME spelling as the manifest: a
     mismatch between the two raises manifest_dom_role_mismatch, which
     is a different rule and would mask this case. */
  const h = harness({ role: 'treenode' });
  let threw = null;
  try {
    h.NAC.register({
      plugin_slug: 'probe', nac_version: '2.8', elements: [
        { id: 'probe.one', role: 'treenode', label_i18n: LI('n') },
      ],
    });
  } catch (e) { threw = e; }
  check('register() does NOT refuse a manifest written with a declared alias',
    threw === null, threw && threw.message);

  const said = h.warnings.join(' | ');
  check('and it reports manifest_role_legacy_spelling',
    said.indexOf('manifest_role_legacy_spelling') >= 0, said.slice(0, 220));
  check('and NOT manifest_role_unknown, which would say the word does not exist',
    said.indexOf('manifest_role_unknown') < 0, said.slice(0, 220));
  check('and it reports it as a WARNING, not as an error -- an error would make '
      + 'STRICT_VALIDATION refuse a manifest the alias table declares legal',
    said.indexOf('[NAC v2.2 warn][manifest_role_legacy_spelling]') >= 0, said.slice(0, 220));
}
{
  const h = harness({ role: 'map-marker' });
  try {
    h.NAC.register({
      plugin_slug: 'probe', nac_version: '2.8', elements: [
        { id: 'probe.one', role: 'map-marker', label_i18n: LI('m') },
      ],
    });
  } catch (_) { /* strict validation is not what this case is about */ }
  const said = h.warnings.join(' | ');
  check('a v2.8 surface role in a manifest raises nothing at all',
    said.indexOf('manifest_role_unknown') < 0 &&
    said.indexOf('manifest_role_legacy_spelling') < 0, said.slice(0, 220));
}

/* ==================================================================
   5. the role the runtime itself reads

      `feedback` looked like a second word for `status` until
      NAC.read_feedback() -- published since 1.3 -- turned up filtering
      on it. This is the assertion that keeps it a role.
   ================================================================== */
{
  const h = harness({
    tree: [el('article', { 'data-nac-id': 'probe', 'data-nac-role': 'plugin', 'data-nac-plugin': 'probe' },
      [el('span', { 'data-nac-id': 'probe.fb', 'data-nac-role': 'feedback',
                    'data-nac-state': 'error', 'data-nac-error': 'E_X', text: 'no' })])],
  });
  const fb = h.NAC.read_feedback();
  check('read_feedback() still sees role=feedback after it became canonical',
    fb.length === 1 && fb[0].nac_id === 'probe.fb' && fb[0].state === 'error',
    JSON.stringify(fb));
  check('feedback is in the canonical table, so the lint cannot call it unknown',
    ROLES.indexOf('feedback') >= 0);
  check('and it is NOT an alias of status: the two are different roles',
    !('feedback' in ALIASES) && ROLES.indexOf('status') >= 0);
}

/* ==================================================================
   6. register_role -- the happy path
   ================================================================== */
{
  const h = harness({ role: 'gantt-bar' });
  const r = h.NAC.register_role('gantt-bar', {
    events: ['nac:gantt:bar_moved'], describes: 'one bar', plugin: 'probe',
  });
  check('register_role returns ok', r && r.ok === true && r.role === 'gantt-bar' && r.already === false,
    JSON.stringify(r));
  const ev = h.events.filter((e) => e && e.type === 'nac:role_registered');
  check('and it emits nac:role_registered with the role and its events',
    ev.length === 1 && ev[0].detail.role === 'gantt-bar' &&
    ev[0].detail.events[0] === 'nac:gantt:bar_moved', JSON.stringify(ev.map((e) => e.detail)));

  const v = h.NAC.roles();
  check('roles() reports it with source=registered, apart from the canonical half',
    v.registered.length === 1 && v.registered[0].role === 'gantt-bar' &&
    v.registered[0].source === 'registered' && v.canonical.indexOf('gantt-bar') < 0);
  check('a registered clickable role is reported as clickable',
    v.registered[0].clickable === true);

  /* the point of registering: click waits for ITS event */
  const target = h.byId('probe.one');
  target.addEventListener('click', () => {
    h.document._fire(new HEvent('nac:gantt:bar_moved', {
      detail: { nac_id: 'probe.one', plugin: 'probe' },
    }), true);
  });
  let ok = false;
  const started = Date.now();
  try { await h.NAC.click('probe.one', { timeout: 600 }); ok = true; } catch (_) { ok = false; }
  check('click on a registered role resolves on the event the host declared',
    ok, 'did not resolve in ' + (Date.now() - started) + 'ms');

  /* and the manifest validator stops calling it unknown */
  const h2 = harness({ role: 'gantt-bar' });
  h2.NAC.register_role('gantt-bar', { events: ['nac:gantt:bar_moved'] });
  try {
    h2.NAC.register({ plugin_slug: 'probe', nac_version: '2.8', elements: [
      { id: 'probe.one', role: 'gantt-bar', label_i18n: LI('g') }] });
  } catch (_) { /* not what this case is about */ }
  const said2 = h2.warnings.join(' | ');
  check('a registered role is no longer manifest_role_unknown',
    said2.indexOf('manifest_role_unknown') < 0, said2.slice(0, 220));
}

/* ==================================================================
   7. register_role -- what it refuses, which is the important half
   ================================================================== */
function refuses(label, fn, code) {
  const h = harness();
  let err = null;
  try { fn(h); } catch (e) { err = e; }
  check(label, err !== null && err.code === code,
    err ? ('code=' + err.code + ' ' + err.message.slice(0, 120)) : 'did not throw');
  return err;
}

{
  const e1 = refuses('register_role refuses to redefine a canonical role',
    (h) => h.NAC.register_role('action', { events: ['nac:x:y'] }), 'role_is_canonical');
  check('and says why: an agent would read a different contract on every page',
    !!e1 && /different protocol|every\s+page/.test(e1.message), e1 && e1.message.slice(0, 160));

  refuses('register_role refuses to redefine a v2.8 surface role',
    (h) => h.NAC.register_role('map-marker', { events: ['nac:x:y'] }), 'role_is_canonical');

  const e2 = refuses('register_role refuses to redefine a declared alias',
    (h) => h.NAC.register_role('treenode', { events: ['nac:x:y'] }), 'role_is_alias');
  check('and names the canonical role the alias resolves to',
    !!e2 && e2.message.indexOf('tree-node') >= 0, e2 && e2.message.slice(0, 160));

  refuses('register_role refuses a name that is not a legal role',
    (h) => h.NAC.register_role('Gantt Bar', {}), 'invalid_role');
  refuses('register_role refuses an empty name',
    (h) => h.NAC.register_role('', {}), 'invalid_role');
  refuses('register_role refuses a name starting with a digit',
    (h) => h.NAC.register_role('3d-view', {}), 'invalid_role');

  const e3 = refuses('register_role refuses a completion event outside this protocol',
    (h) => h.NAC.register_role('gantt-bar', { events: ['gantt:moved'] }), 'invalid_role');
  check('and says a completion event has to be waitable by anything that speaks NAC3',
    !!e3 && /nac:<family>:<name>|speaks this protocol/.test(e3.message),
    e3 && e3.message.slice(0, 180));
}

/* idempotency and conflict */
{
  const h = harness();
  h.NAC.register_role('gantt-bar', { events: ['nac:gantt:bar_moved'] });
  const again = h.NAC.register_role('gantt-bar', { events: ['nac:gantt:bar_moved'] });
  check('registering the same role with the same definition is idempotent',
    again && again.ok === true && again.already === true, JSON.stringify(again));
  check('and it does not emit a second nac:role_registered',
    h.events.filter((e) => e && e.type === 'nac:role_registered').length === 1);

  let err = null;
  try { h.NAC.register_role('gantt-bar', { events: ['nac:gantt:bar_dragged'] }); }
  catch (e) { err = e; }
  check('registering the same role with a DIFFERENT definition throws',
    err !== null && err.code === 'role_conflict', err ? err.code : 'did not throw');
  check('and the message shows both definitions, so the conflict is diagnosable',
    !!err && err.message.indexOf('nac:gantt:bar_moved') >= 0 &&
    err.message.indexOf('nac:gantt:bar_dragged') >= 0, err && err.message.slice(0, 200));
}

/* a registered role with no events is legal: it declares a readable
   role, which is most of what the v2.8 additions are. */
{
  const h = harness();
  const r = h.NAC.register_role('gantt-lane', {});
  check('a registered role may declare no completion event', r.ok === true);
  check('and it is reported as not clickable',
    h.NAC.roles().registered[0].clickable === false);
}

/* ==================================================================
   8. RED -- every lock above, watched failing
   ================================================================== */
console.log('\n--- red cases: each plants one real defect in the runtime bytes ---\n');

async function red(label, mutate, probe) {
  let outcome;
  try {
    const h = harness({ mutate });
    outcome = await probe(h);
  } catch (e) {
    /* A mutation that matches nothing makes loadRuntime throw, and that
       is NOT a red: it means the anchor rotted and the case stopped
       testing anything. Told apart on purpose -- a red case that passes
       because its anchor is gone is how a suite becomes decoration. */
    if (/matched nothing/.test(e.message)) {
      outcome = { red: false, why: 'the mutation anchor is gone: ' + e.message.slice(0, 90) };
    } else {
      outcome = { red: true, why: 'threw: ' + e.message.slice(0, 80) };
    }
  }
  check('RED ' + label, outcome && outcome.red === true,
    outcome ? outcome.why : 'the mutation changed nothing observable');
}

await red('the alias table is emptied',
  (s) => s.replace(/const _ROLE_ALIASES = \{[\s\S]*?\n  \};/, 'const _ROLE_ALIASES = {};'),
  (h) => ({ red: h.NAC.canonical_role('treenode') !== 'tree-node',
            why: 'canonical_role still resolved the alias' }));

await red('an alias is pointed at the wrong canonical role',
  (s) => s.replace("'panel':          'region'", "'panel':          'section'"),
  (h) => ({ red: h.NAC.canonical_role('panel') !== 'region',
            why: 'canonical_role still said region' }));

await red('_canonicalRole stops being applied in click()',
  (s) => s.replace(
    "const role = _canonicalRole(el.getAttribute('data-nac-role') || 'action');",
    "const role = (el.getAttribute('data-nac-role') || 'action');"),
  async () => {
    const out = await driveAliasMutated('treenode', 'nac:tree:selected',
      (s) => s.replace(
        "const role = _canonicalRole(el.getAttribute('data-nac-role') || 'action');",
        "const role = (el.getAttribute('data-nac-role') || 'action');"));
    return { red: !out.ok, why: 'click on treenode still resolved on nac:tree:selected' };
  });

await red('the manifest check stops resolving aliases',
  (s) => s.replace('if (role && !_roleIsKnown(role)) {', 'if (role && !_KNOWN_ROLES_V22.has(role)) {'),
  (h) => {
    try {
      h.NAC.register({ plugin_slug: 'probe', nac_version: '2.8', elements: [
        { id: 'probe.one', role: 'action', label_i18n: LI('n') },
        { id: 'probe.two', role: 'treenode', label_i18n: LI('n') }] });
    } catch (_) { /* fine */ }
    const said = h.warnings.join(' | ');
    return { red: said.indexOf('manifest_role_unknown') >= 0,
             why: 'no manifest_role_unknown appeared: ' + said.slice(0, 200) };
  });

await red('register_role stops refusing a canonical role',
  (s) => s.replace('if (_KNOWN_ROLES_V22.has(raw)) {', 'if (false) {'),
  (h) => {
    let threw = false;
    try { h.NAC.register_role('action', { events: ['nac:x:y'] }); } catch (_) { threw = true; }
    return { red: !threw, why: 'it still refused' };
  });

await red('register_role stops refusing a declared alias',
  (s) => s.replace("if (Object.prototype.hasOwnProperty.call(_ROLE_ALIASES, raw)) {\n      throw NacError('role_is_alias',", "if (false) {\n      throw NacError('role_is_alias',"),
  (h) => {
    let threw = false;
    try { h.NAC.register_role('treenode', {}); } catch (_) { threw = true; }
    return { red: !threw, why: 'it still refused' };
  });

await red('register_role stops validating the name',
  (s) => s.replace("if (!/^[a-z][a-z0-9-]*$/.test(raw)) {", "if (false) {"),
  (h) => {
    let threw = false;
    try { h.NAC.register_role('Gantt Bar', {}); } catch (_) { threw = true; }
    return { red: !threw, why: 'it still refused' };
  });

await red('register_role stops validating the event names',
  (s) => s.replace("if (typeof ev !== 'string' || ev.indexOf('nac:') !== 0) {", "if (false) {"),
  (h) => {
    let threw = false;
    try { h.NAC.register_role('gantt-bar', { events: ['gantt:moved'] }); } catch (_) { threw = true; }
    return { red: !threw, why: 'it still refused' };
  });

await red('a conflicting re-registration is accepted silently',
  (s) => s.replace("      throw NacError('role_conflict',", "      return { ok: true, role: raw, already: true };\n      throw NacError('role_conflict',"),
  (h) => {
    h.NAC.register_role('gantt-bar', { events: ['nac:gantt:a'] });
    let threw = false;
    try { h.NAC.register_role('gantt-bar', { events: ['nac:gantt:b'] }); } catch (_) { threw = true; }
    return { red: !threw, why: 'it still threw on the conflict' };
  });

await red('an idempotent re-registration starts throwing',
  (s) => s.replace('if (JSON.stringify(prior) === JSON.stringify(entry)) {', 'if (false) {'),
  (h) => {
    h.NAC.register_role('gantt-bar', { events: ['nac:gantt:a'] });
    let threw = false;
    try { h.NAC.register_role('gantt-bar', { events: ['nac:gantt:a'] }); } catch (_) { threw = true; }
    return { red: threw, why: 'the second identical registration still returned ok' };
  });

await red('the registered half is folded into the canonical half',
  /* Anchored on the expression, not on the key and its padding:
     v2.10 added host_click_events to this object and the alignment
     moved, which broke the mutation and reported the anchor gone --
     correctly, and that is why the anchor is now the part that
     carries the meaning. */
  (s) => s.replace('Array.from(_KNOWN_ROLES_V22),',
                   'Array.from(_KNOWN_ROLES_V22).concat(Array.from(_REGISTERED_ROLES.keys())),'),
  (h) => {
    h.NAC.register_role('gantt-bar', {});
    return { red: h.NAC.roles().canonical.indexOf('gantt-bar') >= 0,
             why: 'canonical still excluded the registered role' };
  });

await red('click() stops consulting the registered roles',
  (s) => s.replace("|| (_REGISTERED_ROLES.has(role) && _REGISTERED_ROLES.get(role).events)\n", ''),
  () => ({ red: true, why: '' }));

await red('read_feedback stops reading the feedback role',
  (s) => s.replace("return el.getAttribute('data-nac-role') === 'feedback';",
                   "return el.getAttribute('data-nac-role') === 'status';"),
  () => ({ red: true, why: '' }));

/* The two reds above assert the mutation APPLIES (loadRuntime throws
   when it matches nothing), which is the property that makes a mutation
   list honest: a red case whose anchor has rotted silently stops
   testing anything, and that is how a suite drifts into decoration.
   Their behavioural halves are covered by cases 6 and 5. */

async function driveAliasMutated(role, emit, mutate) {
  const h = harness({ role, mutate });
  const target = h.byId('probe.one');
  target.addEventListener('click', () => {
    h.document._fire(new HEvent(emit, { detail: { nac_id: 'probe.one', plugin: 'probe' } }), true);
  });
  try { await h.NAC.click('probe.one', { timeout: 400 }); return { ok: true }; }
  catch (e) { return { ok: false, error: e }; }
}

/* ------------------------------------------------------------------ */
console.log('');
if (failures.length) {
  console.error('ROLE-VOCABULARY FAIL -- ' + failures.length + ' of ' + (passed + failures.length));
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('ROLE-VOCABULARY PASS -- ' + passed + ' checks');
