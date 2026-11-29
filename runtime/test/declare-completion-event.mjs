/*
 * declare-completion-event.mjs -- NAC.declare_completion_event(role,
 * events), the door of SPEC.md 1.4.1 (v2.10, PND-169).
 *
 * THE DEFECT THIS SUITE GUARDS, measured on 2026-11-28 over the 2.9.1
 * tree. Of the seventy canonical roles of section 1, twenty-four had a
 * completion event and forty-six did not -- and five of those
 * forty-six are clickable in any real application: row, list-item,
 * menu, chart-point, timeline-item. An agent clicking one of them paid
 * the full default timeout, five seconds, and then got a refusal. The
 * refusal was CORRECT: this protocol has no event for a row selection,
 * and inventing one would have been worse -- a declared event nobody
 * emits is what scripts/check-event-vocabulary.mjs refuses in its
 * second direction.
 *
 * The host is the one that knows which event its widget fires. So the
 * vocabulary gets a door for completion events, the same way 1.4 gave
 * the role vocabulary one in 2.8.
 *
 * WHAT IS ASSERTED, and why each one:
 *   1. the five roles the owner named each resolve on the event their
 *      host declares, FAST -- under half a second where the old path
 *      cost five. That is the whole point, measured per role rather
 *      than once, so a role that works for the wrong reason cannot be
 *      masked by another.
 *   2. without the declaration the SAME click still rejects, and the
 *      message now names this door. The old behaviour is unchanged for
 *      a host that declares nothing: this release adds a door, it does
 *      not move a default.
 *   3. a host that emits nac:action:succeeded instead is STILL served,
 *      declaration or not. The compatibility half, asserted so an
 *      improvement cannot turn into a refusal.
 *   4. every refusal, by its own code. Five of them, each one a
 *      different mistake a caller can make.
 *   5. it works with NO DOCUMENT (section 19): it touches no element,
 *      so guarding it would break the headless profile instead of
 *      serving it.
 *   6. the provenance event, because a declaration that leaves no
 *      trace is invisible to an auditor (section 7).
 *
 * And the SEVEN RED cases at the bottom plant one real mutation each in
 * the runtime's bytes, in memory, so every lock above has been seen
 * failing. A lock nobody watched fail is a second way of writing the
 * rule down.
 *
 * ASCII only.
 */

import { loadRuntime, el, HEvent } from './lib/dom-harness.mjs';

let passed = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); return; }
  failures.push(name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL  ' + name + (detail ? '  -- ' + detail : ''));
}

/* The five the owner named in the round that opened PND-169, each with
   an event a real host of that surface would emit. The event has to be
   one the protocol already names (SPEC.md 6.4) -- that is the door's
   own rule, not a convenience of this suite. */
const NAMED = [
  ['row',           'nac:dt:selection_changed'],
  ['list-item',     'nac:list:reordered'],
  ['menu',          'nac:section:reached'],
  ['chart-point',   'nac:chart:filtered'],
  ['timeline-item', 'nac:timeline:loaded'],
];

function harness(role, opts) {
  const o = opts || {};
  const h = loadRuntime({
    mutate: o.mutate,
    tree: [el('article', { 'data-nac-id': 'probe', 'data-nac-role': 'plugin', 'data-nac-plugin': 'probe' },
      [el('div', { 'data-nac-id': 'probe.one', 'data-nac-role': role })])],
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

async function drive(role, declaredEvent, emitEvent, opts) {
  const h = harness(role, opts);
  if (declaredEvent) h.NAC.declare_completion_event(role, [declaredEvent]);
  if (emitEvent) {
    h.byId('probe.one').addEventListener('click', () => {
      h.document._fire(new HEvent(emitEvent, {
        detail: { nac_id: 'probe.one', plugin: 'probe' },
      }), true);
    });
  }
  const started = Date.now();
  try {
    const res = await h.NAC.click('probe.one', { timeout: 600 });
    return { ok: true, res, ms: Date.now() - started, h };
  } catch (e) {
    return { ok: false, error: e, ms: Date.now() - started, h };
  }
}

console.log('runtime/test/declare-completion-event.mjs -- SPEC.md 1.4.1');

/* ---- 0. the shape of the vocabulary this release ships ----------- */
{
  const r = harness('row').NAC.roles();
  check('the canonical vocabulary is 78 roles', r.canonical.length === 78,
    String(r.canonical.length));
  check('the two click maps still partition it exactly',
    Object.keys(r.click_events).length + r.no_click_event.length === r.canonical.length,
    Object.keys(r.click_events).length + ' + ' + r.no_click_event.length);
  check('the host half of the contract has its own key and starts empty',
    r.host_click_events && Object.keys(r.host_click_events).length === 0,
    JSON.stringify(r.host_click_events));
  for (const [role] of NAMED) {
    check('role=' + role + ' has NO completion event in the protocol',
      r.no_click_event.indexOf(role) >= 0 && !r.click_events[role],
      JSON.stringify(r.click_events[role]));
  }
  /* The eight of PND-171, and the one of them that is operated. */
  for (const role of ['cell', 'column-header', 'form', 'badge', 'tooltip', 'progress', 'image']) {
    check('v2.10 role=' + role + ' is declared and read-only',
      r.canonical.indexOf(role) >= 0 && r.no_click_event.indexOf(role) >= 0);
  }
  check('v2.10 role=menu-item is declared WITH the action contract',
    r.canonical.indexOf('menu-item') >= 0
    && r.click_events['menu-item'] && r.click_events['menu-item'][0] === 'nac:action:succeeded',
    JSON.stringify(r.click_events['menu-item']));
}

/* ---- 1. the five named roles, through the door ------------------- */
for (const [role, ev] of NAMED) {
  const out = await drive(role, ev, ev);
  check('click on role=' + role + ' resolves on the declared ' + ev,
    out.ok, out.ok ? '' : String(out.error.message).slice(0, 160));
  if (out.ok) {
    check('click on role=' + role + ' resolves FAST, not on a timeout',
      out.ms < 500, out.ms + 'ms');
    check('click on role=' + role + ' reports the event it resolved on',
      out.res && out.res.event && out.res.event.event === ev,
      JSON.stringify(out.res && out.res.event));
  }
  const r = out.h.NAC.roles();
  check('roles() attributes ' + role + ' to the HOST, not the protocol',
    r.host_click_events[role] && r.host_click_events[role][0] === ev && !r.click_events[role],
    JSON.stringify(r.host_click_events));
}

/* ---- 2. with no declaration, the old behaviour, plus the door ---- */
{
  const out = await drive('row', null, null);
  check('without a declaration click on role=row still rejects', !out.ok,
    'resolved unexpectedly');
  if (!out.ok) {
    const m = String(out.error.message);
    check('and still says the role has no completion event',
      /has no completion event in NAC3/.test(m), m.slice(0, 180));
    check('and still names the old way out (bindAction)',
      /nac:action:succeeded/.test(m) && /bindAction/.test(m), m.slice(0, 220));
    check('and now names this door, with the role already filled in',
      m.indexOf('NAC.declare_completion_event("row"') >= 0 && /1\.4\.1/.test(m),
      m.slice(-220));
  }
}

/* ---- 3. the compatibility half ----------------------------------- */
{
  const served = await drive('row', null, 'nac:action:succeeded');
  check('a host that emits nac:action:succeeded on role=row is still served',
    served.ok, served.ok ? '' : String(served.error.message).slice(0, 140));
  const both = await drive('row', 'nac:dt:selection_changed', 'nac:action:succeeded');
  check('and it is STILL served after a declaration (the action family stays)',
    both.ok, both.ok ? '' : String(both.error.message).slice(0, 140));
}

/* ---- 4. every refusal, by its code ------------------------------- */
{
  const N = harness('row').NAC;
  const refuse = (name, fn, code, needle) => {
    let err = null;
    try { fn(); } catch (e) { err = e; }
    check('REFUSES ' + name, !!err && err.code === code,
      err ? 'code=' + err.code : 'no refusal at all');
    if (err && needle) {
      check('  and the refusal explains it', String(err.message).indexOf(needle) >= 0,
        String(err.message).slice(0, 180));
    }
  };
  refuse('a canonical role that already has a family',
    () => N.declare_completion_event('tab', ['nac:x:y']), 'role_has_completion_event',
    'already has a completion event');
  refuse('a role this protocol does not declare',
    () => N.declare_completion_event('gantt-bar', ['nac:x:y']), 'role_not_canonical',
    'NAC.register_role');
  refuse('an empty event list',
    () => N.declare_completion_event('cell', []), 'invalid',
    'Declaring nothing is not a declaration');
  refuse('an event outside this protocol',
    () => N.declare_completion_event('cell', ['boom']), 'invalid',
    'must be nac:<family>:<name>');

  const first = N.declare_completion_event('cell', ['nac:dt:cell_edited']);
  check('a first declaration reports already=false', first.ok && first.already === false,
    JSON.stringify(first));
  const again = N.declare_completion_event('cell', ['nac:dt:cell_edited']);
  check('an identical re-declaration is idempotent', again.ok && again.already === true,
    JSON.stringify(again));
  refuse('a second, DIFFERENT declaration for the same role',
    () => N.declare_completion_event('cell', ['nac:dt:committed']), 'role_conflict',
    'Two answers');

  /* A declared alias resolves before anything else looks at the role,
     exactly as it does for click() since 2.8. */
  refuse('an alias of a role that has a family',
    () => N.declare_completion_event('treenode', ['nac:x:y']), 'role_has_completion_event',
    '"tree-node"');
  const viaAlias = N.declare_completion_event('timeline-entry', ['nac:timeline:loaded']);
  check('an alias of an eventless role is accepted under its canonical name',
    viaAlias.ok && viaAlias.role === 'timeline-item', JSON.stringify(viaAlias));
  check('and only two events are ever kept',
    N.declare_completion_event('badge', ['nac:a:b', 'nac:c:d', 'nac:e:f']).events.length === 2);
}

/* ---- 5. no document (section 19) --------------------------------- */
{
  const h = loadRuntime({ headless: true });
  let out = null; let err = null;
  try { out = h.NAC.declare_completion_event('row', ['nac:dt:selection_changed']); }
  catch (e) { err = e; }
  check('with NO document the door still works', !err && out && out.ok === true,
    err ? String(err.message).slice(0, 140) : JSON.stringify(out));
  check('and it is not in the document-primitive guard tables',
    h.NAC.documentPrimitives().sync.indexOf('declare_completion_event') < 0
    && h.NAC.documentPrimitives().async.indexOf('declare_completion_event') < 0);
  check('and roles() reports it with no document',
    h.NAC.roles().host_click_events.row[0] === 'nac:dt:selection_changed',
    JSON.stringify(h.NAC.roles().host_click_events));
}

/* ---- 6. provenance ----------------------------------------------- */
{
  const h = harness('row');
  h.NAC.declare_completion_event('row', ['nac:dt:selection_changed']);
  const ev = h.events.filter((e) => e.type === 'nac:completion_event_declared');
  check('the declaration emits nac:completion_event_declared once',
    ev.length === 1, 'saw ' + ev.length);
  if (ev.length) {
    check('and the event carries the role and the events',
      ev[0].detail && ev[0].detail.role === 'row'
      && ev[0].detail.events[0] === 'nac:dt:selection_changed',
      JSON.stringify(ev[0].detail));
  }
}

/* ==================================================================
   RED. One real mutation each, in memory, so every lock above has
   been seen failing.
   ================================================================== */
console.log('--- RED: the locks, watched failing');

async function red(name, mutate, probe) {
  let verdict;
  try { verdict = await probe(mutate); } catch (e) { verdict = 'threw: ' + e.message; }
  check('RED ' + name, verdict === true, String(verdict).slice(0, 180));
}

/* 1. click() stops consulting the host declaration -> the declared
      event is ignored and the five-second wait comes back. */
await red('click() ignores the host declaration',
  (src) => src.replace('|| _HOST_COMPLETION_EVENTS.get(role)\n', ''),
  async (mutate) => {
    const out = await drive('row', 'nac:dt:selection_changed', 'nac:dt:selection_changed', { mutate });
    return out.ok === false || 'the click resolved anyway, so the lock proves nothing';
  });

/* 2. the canonical-family refusal is dropped -> a page can redefine
      what click() means for `tab`. */
await red('a page can redefine a canonical completion event',
  (src) => src.replace("    if (Object.prototype.hasOwnProperty.call(_CLICK_EVENT_FAMILY, raw)) {\n      throw NacError('role_has_completion_event',",
    "    if (false) {\n      throw NacError('role_has_completion_event',"),
  async (mutate) => {
    const N = harness('row', { mutate }).NAC;
    try { N.declare_completion_event('tab', ['nac:x:y']); return true; }
    catch (e) { return 'still refused (' + e.code + '), so the mutation did not land'; }
  });

/* 3. the canonical check is dropped -> register_role's door is
      bypassed and a role nothing declares gets a completion event. */
await red('a role no registry declares gets a completion event',
  (src) => src.replace('    if (!_KNOWN_ROLES_V22.has(raw)) {', '    if (false) {'),
  async (mutate) => {
    const N = harness('row', { mutate }).NAC;
    try { N.declare_completion_event('gantt-bar', ['nac:x:y']); return true; }
    catch (e) { return 'still refused (' + e.code + ')'; }
  });

/* 4. the nac: prefix check is dropped -> an event nothing in this
      protocol can wait for is accepted. */
await red('an event outside the protocol is accepted',
  (src) => src.replace("if (typeof list[i] !== 'string' || list[i].indexOf('nac:') !== 0) {",
    'if (false) {'),
  async (mutate) => {
    const N = harness('row', { mutate }).NAC;
    try { N.declare_completion_event('cell', ['boom']); return true; }
    catch (e) { return 'still refused (' + e.code + ')'; }
  });

/* 5. the empty list is accepted -> the caller believes the wait was
      fixed and nothing changed. */
await red('declaring nothing passes for a declaration',
  (src) => src.replace('    if (!list.length) {', '    if (false) {'),
  async (mutate) => {
    const N = harness('row', { mutate }).NAC;
    try { N.declare_completion_event('cell', []); return true; }
    catch (e) { return 'still refused (' + e.code + ')'; }
  });

/* 6. the conflict throw is dropped -> two answers to "what
      acknowledges this role" live on one page. */
await red('a conflicting second declaration is swallowed',
  (src) => src.replace('    const prior = _HOST_COMPLETION_EVENTS.get(raw);\n    if (prior) {',
    '    const prior = _HOST_COMPLETION_EVENTS.get(raw);\n    if (false) {'),
  async (mutate) => {
    const N = harness('row', { mutate }).NAC;
    N.declare_completion_event('cell', ['nac:dt:cell_edited']);
    try { N.declare_completion_event('cell', ['nac:dt:committed']); return true; }
    catch (e) { return 'still refused (' + e.code + ')'; }
  });

/* 7. the timeout message stops naming the door -> a host that hits the
      five-second wait is told to do the one thing it already could,
      and not the thing this release added. */
await red('the refusal stops naming the door',
  (src) => src.replace("' -- section 1.4.1.'", "''"),
  async (mutate) => {
    const out = await drive('row', null, null, { mutate });
    if (out.ok) return 'the click resolved, so this says nothing about the message';
    return String(out.error.message).indexOf('1.4.1') < 0
      || 'the message still names the door, so the mutation did not land';
  });

console.log('');
if (failures.length) {
  console.error('FAILURES (' + failures.length + '):');
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log('declare-completion-event: ' + passed + ' checks passed');
