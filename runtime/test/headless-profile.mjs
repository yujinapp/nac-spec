/* headless-profile.mjs -- NAC3 v2.7, SPEC.md section 19.
 *
 * WHY THIS SUITE EXISTS. Owner decision D-26 (2026-11-25) answered the
 * seventh surface of 15.12: a voice-only interface with no document at
 * all. The answer has two halves and this file is the receipt for the
 * one that is code -- the HEADLESS PROFILE, where the manifest is the
 * surface and the extension contract (sec 15) is the only way in.
 *
 * What it asserts, and every one of these was MEASURED broken before
 * the profile existed:
 *
 *   19.1  the profile is DECLARED (headless: true), checked at register
 *         time against every binding -- the whole state chain, not just
 *         its first link -- and readable afterwards through profile().
 *   19.3  a DOM primitive with no document refuses by NAME. Before:
 *         find/describe/narrate/tree/context threw a raw
 *         "ReferenceError: document is not defined", and
 *         validate_global returned {ok: true} for a tree that does not
 *         exist -- a false green.
 *   19.3b EVERY export, not the eight the text happens to list
 *         (PND-162, 2026-11-28). This suite asserted the rule against
 *         six names, and 19.3 ends with "and any other that resolves a
 *         name by querying the document": measured that day, 69 of the
 *         151 exports still died with the raw ReferenceError. Section 9
 *         ENUMERATES the surface, so nothing is left to a list somebody
 *         has to remember to extend. The worst of the 69 was wait_for
 *         (PND-163): it scheduled a timer BEFORE touching the document,
 *         so the error came out of the timer -- outside every try/catch
 *         the caller could write -- and killed the process. Section 10
 *         runs it in a child and asks whether the child is still alive,
 *         which is the only honest way to ask.
 *   19.4  provenance survives the absence of a document. Before: the
 *         emit helper dispatched inside a try/catch, so every
 *         nac:plugin:* row vanished with no document and the call still
 *         reported success. That is the silent damage section 7 exists
 *         to remove, committed by the runtime itself.
 *   19.5  the effect is confirmed against the APPLICATION's own state
 *         (expect / diff over read), never against the protocol's
 *         bookkeeping.
 *
 * And the thirteen RED cases at the bottom plant one real mutation each
 * in the runtime's bytes, in memory, so every lock above has been seen
 * failing. A lock nobody watched fail is a second way of writing the
 * rule down.
 *
 * ASCII only.
 */

import { spawnSync } from 'node:child_process';
import { loadRuntime, el } from './lib/dom-harness.mjs';

let passed = 0;
const failures = [];

function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); return; }
  failures.push(name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL  ' + name + (detail ? '  -- ' + detail : ''));
}

function red(name, cond, detail) {
  if (cond) { passed++; console.log('RED   ' + name); return; }
  failures.push('[red] ' + name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL(red) ' + name + (detail ? '  -- ' + detail : ''));
}

/* ==================================================================
   The application under test: an appointment line with no screen.
   Pure state and a listener list -- there is no page anywhere in this
   file, which is the point. Every assertion below reads THIS object,
   not the protocol's accounting of it.
   ================================================================== */

function clinic() {
  const app = {
    slots:    ['tue-09:00', 'tue-11:30', 'wed-16:00'],
    held:     null,
    confirmed: null,
    calls:    [],
    _l:       {},
    hold(args) {
      app.calls.push(['hold', args && args.slot]);
      if (!app.slots.includes(args && args.slot)) {
        const e = new Error('no such slot: ' + (args && args.slot));
        e._code = 'plugin.slot_not_offered';
        throw e;
      }
      app.held = args.slot;
      app._emit('held', { slot: args.slot });
      return { ok: true, held: args.slot };
    },
    confirm() {
      app.calls.push(['confirm', app.held]);
      app.confirmed = app.held;
      app._emit('confirmed', { slot: app.confirmed });
      return { ok: true, confirmed: app.confirmed };
    },
    on(ev, fn) { (app._l[ev] = app._l[ev] || []).push(fn); },
    off(ev, fn) { app._l[ev] = (app._l[ev] || []).filter((f) => f !== fn); },
    _emit(ev, payload) { (app._l[ev] || []).slice().forEach((f) => f(payload)); },
  };
  return app;
}

/* The manifest: DOM-free by construction. sdk-call reaches the handle,
   emitter-listen listens to the app's own emitter. No selector anywhere. */
function manifest(extra) {
  return Object.assign({
    slug:     'clinic',
    headless: true,
    label:    'Appointment line',
    hint:     'Books one appointment by voice, with no screen',
    verbs: {
      'hold': {
        backend: 'sdk-call', handle: 'clinic', path: 'hold', mode: 'invoke',
        label: 'Hold a slot',
        params: [{ name: 'slot', type: 'string', required: true,
          hint: 'one of the offered slots, verbatim' }],
      },
      'confirm': {
        backend: 'sdk-call', handle: 'clinic', path: 'confirm', mode: 'invoke',
        label: 'Confirm the held slot',
      },
    },
    state: {
      'slots':     [{ backend: 'sdk-call', handle: 'clinic', path: 'slots', mode: 'read',
        label: 'The slots on offer' }],
      'held':      [{ backend: 'sdk-call', handle: 'clinic', path: 'held', mode: 'read',
        label: 'The slot being held' }],
      'confirmed': [{ backend: 'sdk-call', handle: 'clinic', path: 'confirmed', mode: 'read',
        label: 'The confirmed appointment' }],
    },
    events: {
      'confirmed': { backend: 'emitter-listen', handle: 'clinic', event: 'confirmed',
        label: 'The appointment was confirmed' },
    },
  }, extra || {});
}

/* A screenless sandbox with the app already wired in. */
function screenless(opts) {
  const o = opts || {};
  const h = loadRuntime({ headless: true, mutate: o.mutate });
  const app = clinic();
  h.NAC.registerApiHandle('clinic', app);
  const rows = [];
  if (o.sink !== false) {
    h.NAC.setEventSink(o.sink === 'throws'
      ? () => { throw new Error('a host sink that throws'); }
      : (ev) => rows.push(ev));
  }
  if (o.register !== false) h.NAC.registerPlugin('clinic', manifest(o.extra));
  return { NAC: h.NAC, app, rows };
}

/* ==================================================================
   1. There really is no document -- the premise of everything below
   ================================================================== */
{
  const h = loadRuntime({ headless: true });
  check('the sandbox has no document at all',
    h.window.document === undefined && typeof h.NAC.version === 'string', h.NAC.version);
  check('and the runtime still loaded and exports the v2.7 surface',
    typeof h.NAC.profile === 'function' && typeof h.NAC.setEventSink === 'function'
    && typeof h.NAC.provenanceStatus === 'function');
}

/* ==================================================================
   2. 19.1 -- the profile is declared, and the predicate is mechanical
   ================================================================== */
{
  const s = screenless();
  const p = s.NAC.profile('clinic');
  check('profile() reports a DOM-free manifest as headless',
    p.headless === true && p.declared_headless === true && p.dom_required.length === 0,
    JSON.stringify(p));

  /* The same predicate, for a manifest that never heard of the profile. */
  s.NAC.registerPlugin('mixed', {
    slug: 'mixed',
    verbs: { 'go': { backend: 'sdk-call', handle: 'clinic', path: 'confirm', mode: 'invoke' } },
    state: { 'bold': [{ backend: 'dom-mirror', selector: '.b', extract: 'classList.contains:on' }] },
    events: {},
  });
  const q = s.NAC.profile('mixed');
  check('profile() reports a manifest that needs a page as not headless',
    q.headless === false && q.declared_headless === false && q.dom_required.length === 1,
    JSON.stringify(q.dom_required));
  check('and it names the binding, its backend and why it needs one',
    q.dom_required[0].kind === 'state' && q.dom_required[0].path === 'bold'
    && q.dom_required[0].backend === 'dom-mirror'
    && /CSS selector/.test(q.dom_required[0].why),
    JSON.stringify(q.dom_required[0]));

  check('profile() refuses a slug nobody registered',
    (() => { try { s.NAC.profile('ghost'); return false; }
      catch (e) { return e.code === 'plugin_not_registered'; } })());

  /* The descriptor carries it, so DISCOVERY answers the question too:
     an agent that found the plugin with plugins() does not have to
     call a second verb to learn it needs no page. */
  const d = s.NAC.describePlugin('clinic');
  check('describePlugin() exposes the declaration to a discovering agent',
    d.headless === true, JSON.stringify(d.headless));
  check('and plugins() carries it for every registered plugin',
    s.NAC.plugins().filter((x) => x.slug === 'mixed')[0].headless === false);
}

/* ==================================================================
   3. 19.1 -- the declaration is CHECKED at register time
   ================================================================== */
{
  const s = screenless();
  let err = null;
  try {
    s.NAC.registerPlugin('bad', {
      slug: 'bad', headless: true,
      verbs: { 'open': { backend: 'postmessage', target: '#frame', message: 'OPEN' } },
      state: {}, events: {},
    });
  } catch (e) { err = e; }
  check('a declared-headless manifest with a DOM binding is refused at register',
    err && err.code === 'invalid', err ? err.code : 'nothing thrown');
  check('and the refusal names the offending binding and its backend',
    err && /verb "open"/.test(err.message) && /postmessage/.test(err.message),
    err ? err.message : 'n/a');
  check('and it hands back the whole list, not just the message',
    err && Array.isArray(err.dom_required) && err.dom_required.length === 1
    && err.dom_required[0].path === 'open');
  check('the refused plugin is NOT in the registry afterwards',
    (() => { try { s.NAC.describePlugin('bad'); return false; }
      catch (e) { return e.code === 'plugin_not_registered'; } })());

  /* The whole chain, not the first link. A chain whose FALLBACK reads
     the DOM works in a browser and degrades to nothing without one --
     which in this profile is a declaration error, not a degradation. */
  let err2 = null;
  try {
    s.NAC.registerPlugin('fallback', {
      slug: 'fallback', headless: true,
      verbs: {},
      state: { 'zoom': [
        { backend: 'sdk-call', handle: 'clinic', path: 'held', mode: 'read' },
        { backend: 'dom-mirror', selector: '.zoom', extract: 'text' },
      ] },
      events: {},
    });
  } catch (e) { err2 = e; }
  check('a DOM-reading FALLBACK in a state chain is refused too',
    err2 && err2.code === 'invalid' && err2.dom_required[0].binding_index === 1,
    err2 ? JSON.stringify(err2.dom_required) : 'nothing thrown');

  /* synthetic-poll inherits the question from what it observes. */
  let err3 = null;
  try {
    s.NAC.registerPlugin('poll-dom', {
      slug: 'poll-dom', headless: true,
      verbs: {},
      state: { 'bold': [{ backend: 'dom-mirror', selector: '.b', extract: 'text' }] },
      events: { 'changed': { backend: 'synthetic-poll', observe: ['bold'], interval_ms: 50 } },
    });
  } catch (e) { err3 = e; }
  check('synthetic-poll over DOM state is refused in the profile',
    err3 && err3.code === 'invalid' && err3.dom_required.length === 2,
    err3 ? err3.message : 'nothing thrown');
  check('and the poll is named in its own right, naming what it observes',
    err3 && err3.dom_required.filter((r) => r.kind === 'event'
      && r.backend === 'synthetic-poll' && r.observes === 'bold'
      && /needs a document/.test(r.why)).length === 1,
    err3 ? JSON.stringify(err3.dom_required) : 'nothing thrown');

  s.NAC.registerPlugin('poll-free', {
    slug: 'poll-free', headless: true,
    verbs: {},
    state: { 'held': [{ backend: 'sdk-call', handle: 'clinic', path: 'held', mode: 'read' }] },
    events: { 'changed': { backend: 'synthetic-poll', observe: ['held'], interval_ms: 50 } },
  });
  check('and synthetic-poll over DOM-FREE state is accepted',
    s.NAC.profile('poll-free').headless === true);

  let err4 = null;
  try {
    s.NAC.registerPlugin('poll-ghost', {
      slug: 'poll-ghost', headless: true, verbs: {}, state: {},
      events: { 'changed': { backend: 'synthetic-poll', observe: ['nowhere'] } },
    });
  } catch (e) { err4 = e; }
  check('an observed state path the manifest never declares is refused',
    err4 && err4.code === 'invalid' && /does not declare/.test(err4.message),
    err4 ? err4.message : 'nothing thrown');

  let err5 = null;
  try { s.NAC.registerPlugin('typo', { slug: 'typo', headless: 'true', verbs: {}, state: {}, events: {} }); }
  catch (e) { err5 = e; }
  check('headless: "true" is a typo and is refused, never coerced',
    err5 && err5.code === 'invalid' && /must be a boolean/.test(err5.message),
    err5 ? err5.message : 'nothing thrown');
}

/* ==================================================================
   4. 19.4 -- provenance survives, or the call does not happen
   ================================================================== */
{
  /* No document, no sink: refused BEFORE the effect. */
  const s = screenless({ sink: false });
  check('provenance is unobservable with neither a document nor a sink',
    s.NAC.provenanceStatus().observable === false,
    JSON.stringify(s.NAC.provenanceStatus()));
  let err = null;
  try { await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' }); } catch (e) { err = e; }
  check('call() on a declared-headless plugin refuses with provenance_unobservable',
    err && err.code === 'provenance_unobservable', err ? err.code : 'it resolved');
  check('and the refusal happened BEFORE the effect -- the app was not touched',
    s.app.calls.length === 0 && s.app.held === null, JSON.stringify(s.app.calls));
  check('the message says what to install',
    err && /setEventSink/.test(err.message), err ? err.message : 'n/a');

  let err2 = null;
  try { await s.NAC.read('clinic', 'held'); } catch (e) { err2 = e; }
  check('read() is gated the same way', err2 && err2.code === 'provenance_unobservable');
  let err3 = null;
  try { s.NAC.subscribe('clinic', 'confirmed', () => {}); } catch (e) { err3 = e; }
  check('subscribe() is gated the same way', err3 && err3.code === 'provenance_unobservable');

  /* Installing the sink opens the gate -- nothing else changes. */
  const rows = [];
  s.NAC.setEventSink((ev) => rows.push(ev));
  const out = await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' });
  check('with a sink installed the same call goes through',
    out && out.held === 'tue-09:00' && s.app.held === 'tue-09:00', JSON.stringify(out));
  check('and the provenance row arrived on the non-DOM bus',
    rows.length === 1 && rows[0].type === 'nac:plugin:invoked', JSON.stringify(rows.map((r) => r.type)));
  check('the row keeps the 15.7 detail shape, unchanged by the bus',
    rows[0].detail.plugin === 'clinic' && rows[0].detail.verb_path === 'hold'
    && rows[0].detail.backend === 'sdk-call' && rows[0].detail.ok === true
    && typeof rows[0].detail.request_id === 'string'
    && typeof rows[0].detail.duration_ms === 'number'
    && rows[0].detail.source === 'agent' && rows[0].detail.trusted === false,
    JSON.stringify(rows[0].detail));
  check('and the status counts it on the bus it took',
    s.NAC.provenanceStatus().to_sink === 1 && s.NAC.provenanceStatus().to_document === 0
    && s.NAC.provenanceStatus().dropped === 0,
    JSON.stringify(s.NAC.provenanceStatus()));

  /* A FAILED call keeps its row -- the agent's request happened. */
  let err4 = null;
  try { await s.NAC.call('clinic', 'hold', { slot: 'never' }); } catch (e) { err4 = e; }
  check('a plugin-owned failure code survives the headless bus',
    err4 && err4.code === 'plugin.slot_not_offered', err4 ? err4.code : 'it resolved');
  const failed = rows.filter((r) => r.detail.ok === false);
  check('and the failure has its own provenance row with ok:false',
    failed.length === 1 && /no such slot: never/.test(String(failed[0].detail.error)),
    JSON.stringify(failed.map((r) => r.detail.error)));

  check('setEventSink(null) removes the sink again',
    s.NAC.setEventSink(null) === null && s.NAC.eventSink() === null
    && s.NAC.provenanceStatus().observable === false);
  check('setEventSink refuses anything that is not a function or null',
    (() => { try { s.NAC.setEventSink(5); return false; }
      catch (e) { return e.code === 'invalid'; } })());
}

/* ==================================================================
   5. 19.4 -- a plugin OUTSIDE the profile is untouched, and a loss
             that is not refused is at least READABLE
   ================================================================== */
{
  const s = screenless({ sink: false, register: false });
  s.NAC.registerPlugin('clinic', manifest({ headless: false }));
  const out = await s.NAC.call('clinic', 'hold', { slot: 'wed-16:00' });
  check('a plugin that does NOT declare the profile still runs with no document',
    out && out.held === 'wed-16:00' && s.app.held === 'wed-16:00', JSON.stringify(out));
  check('its provenance row is lost -- and the loss is counted, not swallowed',
    s.NAC.provenanceStatus().dropped === 1 && s.NAC.provenanceStatus().to_sink === 0,
    JSON.stringify(s.NAC.provenanceStatus()));
}

/* A sink that throws: the row is gone, the effect is not undone, and
   the count is where a caller can read it. */
{
  const s = screenless({ sink: 'throws' });
  const out = await s.NAC.call('clinic', 'hold', { slot: 'tue-11:30' });
  check('a throwing sink does not take the call down with it',
    out && out.held === 'tue-11:30' && s.app.held === 'tue-11:30');
  check('and the lost row is counted as a sink error',
    s.NAC.provenanceStatus().sink_errors === 1
    && s.NAC.provenanceStatus().to_sink === 0,
    JSON.stringify(s.NAC.provenanceStatus()));
}

/* Both buses at once, in a browser-shaped sandbox: the sink is
   ADDITIVE, so installing one to collect an audit log does not take
   the events away from any existing DOM consumer. */
{
  const h = loadRuntime({ tree: [el('div', { 'data-nac-plugin': 'ui' })] });
  const app = clinic();
  h.NAC.registerApiHandle('clinic', app);
  h.NAC.registerPlugin('clinic', manifest());
  const rows = [];
  h.NAC.setEventSink((ev) => rows.push(ev));
  await h.NAC.call('clinic', 'hold', { slot: 'tue-09:00' });
  const onDom = h.events.filter((e) => e.type === 'nac:plugin:invoked');
  check('with a document AND a sink the row reaches both buses',
    onDom.length === 1 && rows.length === 1
    && rows[0].detail.request_id === onDom[0].detail.request_id,
    'dom=' + onDom.length + ' sink=' + rows.length);
  check('and the status says so', h.NAC.provenanceStatus().to_document === 1
    && h.NAC.provenanceStatus().to_sink === 1);
  check('a declared-headless plugin is NOT gated where a document exists',
    h.NAC.provenanceStatus().observable === true);
}

/* ==================================================================
   6. 19.3 -- the DOM primitives refuse by name
   ================================================================== */
{
  const s = screenless();
  const sync = [
    ['find', () => s.NAC.find('x')],
    ['describe', () => s.NAC.describe()],
    ['validate_global', () => s.NAC.validate_global()],
    ['narrate', () => s.NAC.narrate('ui', 'x')],
    ['tree', () => s.NAC.tree('ui')],
    ['context', () => s.NAC.context('ui')],
  ];
  for (const [name, fn] of sync) {
    let e = null;
    try { fn(); } catch (err) { e = err; }
    check('NAC.' + name + ' refuses with no_document instead of crashing',
      e && e.code === 'no_document' && e.name === 'NacError',
      e ? (e.name + ':' + e.code) : 'it returned');
  }
  check('and the refusal points at the way in that does exist',
    (() => { try { s.NAC.find('x'); return false; }
      catch (e) { return /NAC\.call/.test(e.message) && /sec 19/.test(e.message); } })());

  for (const [name, fn] of [['click', () => s.NAC.click('x')], ['fill', () => s.NAC.fill('x', 'y')]]) {
    let e = null;
    try { await fn(); } catch (err) { e = err; }
    check('NAC.' + name + ' rejects with no_document',
      e && e.code === 'no_document', e ? e.code : 'it resolved');
  }

  /* The one that was worse than a crash. */
  let fake = null;
  try { s.NAC.validate_global(); } catch (e) { fake = e; }
  check('validate_global no longer answers {ok:true} for a tree that does not exist',
    fake && fake.code === 'no_document');
}

/* ==================================================================
   7. 19.1 -- a DOM backend reached with no document refuses by code
   ================================================================== */
{
  const s = screenless({ register: false });
  s.NAC.registerPlugin('dommy', {
    slug: 'dommy',
    verbs: { 'open': { backend: 'postmessage', target: '#f', message: 'OPEN' } },
    state: { 'bold': [{ backend: 'dom-mirror', selector: '.b', extract: 'text' }] },
    events: {
      'mut': { backend: 'synthetic-mutation', observe: ['bold'] },
      'msg': { backend: 'postmessage-listen', message: 'M', extract: 'a' },
    },
  });
  let e1 = null;
  try { await s.NAC.call('dommy', 'open', {}); } catch (e) { e1 = e; }
  check('a postmessage verb with no document refuses with no_document',
    e1 && e1.code === 'no_document' && /iframe/.test(e1.message), e1 ? e1.code : 'it resolved');
  let e2 = null;
  try { await s.NAC.read('dommy', 'bold'); } catch (e) { e2 = e; }
  /* The aggregate message of a failed chain is deliberately generic --
     a chain can fail for a different reason at every link -- so the
     reason per link travels on err.attempts, which is where an adopter
     reads that the missing thing was the document itself. */
  check('a dom-mirror state with no document is unreadable, and the chain says why',
    e2 && e2.code === 'state_unreadable' && Array.isArray(e2.attempts)
    && e2.attempts.length === 1 && e2.attempts[0].backend === 'dom-mirror'
    && /needs a document/.test(e2.attempts[0].reason),
    e2 ? e2.code + ': ' + JSON.stringify(e2.attempts) : 'it resolved');
  for (const [name, path] of [['synthetic-mutation', 'mut'], ['postmessage-listen', 'msg']]) {
    let e3 = null;
    try { s.NAC.subscribe('dommy', path, () => {}); } catch (e) { e3 = e; }
    check('subscribing to a ' + name + ' event with no document refuses by code',
      e3 && e3.code === 'no_document', e3 ? e3.code : 'it returned a handle');
  }
}

/* ==================================================================
   8. 19.5 -- a whole task, with the eyes closed
   ================================================================== */
{
  const s = screenless();
  /* This is the screenless assistant's loop, with the utterances
     standing in for the recogniser: discover -> read -> act -> confirm.
     Nothing here knows what a node is. */
  const d = s.NAC.describePlugin('clinic');
  check('the agent discovers the capability from the manifest alone',
    d.verbs.map((v) => v.verb_path).join(',') === 'confirm,hold'
    && d.verbs.filter((v) => v.verb_path === 'hold')[0].params[0].name === 'slot',
    JSON.stringify(d.verbs.map((v) => v.verb_path)));
  const slots = await s.NAC.read('clinic', 'slots');
  check('it reads what to offer out loud from declared state',
    Array.isArray(slots) && slots.length === 3, JSON.stringify(slots));

  const heard = [];
  const handle = s.NAC.subscribe('clinic', 'confirmed', (p) => heard.push(p));

  await s.NAC.call('clinic', 'hold', { slot: slots[1] });
  const held = await s.NAC.expect('clinic', 'held', 'tue-11:30', { timeout_ms: 500 });
  check('the effect is confirmed against the application state, not the protocol',
    held === 'tue-11:30' && s.app.held === 'tue-11:30', String(held));

  const d2 = await s.NAC.diff('clinic', 'confirmed', () => s.NAC.call('clinic', 'confirm'));
  check('diff() snapshots the application around the action',
    d2.before === null && d2.after === 'tue-11:30' && d2.changed === true,
    JSON.stringify(d2));
  check('the application event reached the agent through the manifest',
    heard.length === 1 && heard[0].slot === 'tue-11:30', JSON.stringify(heard));
  check('the appointment is really booked in the app, with no page involved',
    s.app.confirmed === 'tue-11:30'
    && JSON.stringify(s.app.calls) === JSON.stringify([['hold', 'tue-11:30'], ['confirm', 'tue-11:30']]),
    JSON.stringify(s.app.calls));
  s.NAC.unsubscribe(handle);
  await s.NAC.call('clinic', 'hold', { slot: 'wed-16:00' });
  check('unsubscribe still ends the subscription on this bus too',
    heard.length === 1);
  check('every step left a provenance row -- the whole task is auditable',
    s.rows.filter((r) => r.type === 'nac:plugin:invoked').length === 3
    && s.rows.filter((r) => r.type === 'nac:plugin:read').length >= 2
    && s.rows.filter((r) => r.type === 'nac:plugin:event').length === 1
    && s.NAC.provenanceStatus().dropped === 0,
    JSON.stringify(s.rows.map((r) => r.type)));
}

/* ==================================================================
   9. 19.3b -- the rule against the WHOLE surface (PND-162)
   ==================================================================

   Two questions, and the second is the one that makes this a lock and
   not a wish:

     (a) with no document, does EVERY export either work or refuse by
         name? A raw ReferenceError is the failure.
     (b) does the refusal arrive through the channel the primitive
         already used? An adopter who wrote NAC.confirm(..).catch(h)
         must keep getting a rejection. The oracle for that is NOT the
         table inside the runtime -- a test that reads the table
         compares it with itself -- it is the SAME primitive called
         WITH a document: if it hands back a thenable there, then its
         refusal belongs on a promise. */
{
  const screened = loadRuntime({ tree: [] });        /* has a document */
  const blind = loadRuntime({ headless: true });     /* has none */

  /* Plausible arguments: an id, a value, an options object. Calling
     with none would hit the arity guards first and hide the question. */
  const ARGS = ['x', 'x', {}];
  const names = Object.keys(blind.NAC).filter((k) => typeof blind.NAC[k] === 'function').sort();

  /* wait_for is measured in section 10, in its own process, because
     the defect it carried was a dead process rather than a bad answer. */
  const enumerated = names.filter((n) => n !== 'wait_for');

  const refErrors = [];
  const channelDrift = [];
  const refusals = [];

  for (const name of enumerated) {
    /* (b) the oracle first: what shape does this primitive have when
       there IS a document? */
    let wantsPromise = false;
    try {
      const out = screened.NAC[name].apply(screened.NAC, ARGS);
      wantsPromise = !!(out && typeof out.then === 'function');
      if (wantsPromise) out.then(() => {}, () => {});
    } catch (e) { wantsPromise = false; }

    /* (a) and now with none. */
    let channel = 'returned';
    let err = null;
    try {
      const out = blind.NAC[name].apply(blind.NAC, ARGS);
      if (out && typeof out.then === 'function') {
        channel = 'promise';
        await out.then(() => { channel = 'resolved'; }, (e) => { err = e; });
      }
    } catch (e) { channel = 'threw'; err = e; }

    const isRef = err && (err instanceof ReferenceError || err.name === 'ReferenceError'
      || /is not defined/.test(String(err.message || '')));
    if (isRef) { refErrors.push(name + ' (' + channel + ')'); continue; }

    if (err && err.code === 'no_document') {
      refusals.push(name);
      const arrivedOnPromise = channel === 'promise';
      if (arrivedOnPromise !== wantsPromise) {
        channelDrift.push(name + ': refuses on ' + (arrivedOnPromise ? 'a promise' : 'a throw')
          + ' but with a document it returns ' + (wantsPromise ? 'a promise' : 'a value'));
      }
    }
  }

  check('no export dies with a raw ReferenceError when there is no document',
    refErrors.length === 0, refErrors.join(', '));
  check('and the refusal arrives through the channel that primitive already used',
    channelDrift.length === 0, channelDrift.join(' | '));
  /* The count is not the point, but a suite that asserted the rule and
     reached two primitives would also be green. */
  check('and the rule really reaches the family, not a handful of names',
    refusals.length >= 69, 'only ' + refusals.length + ' primitives refused by name');
  check('the enumeration covered the whole surface',
    enumerated.length >= 150, String(enumerated.length));

  /* The declaration the runtime publishes has to match what it did: a
     name in the table that is not exported means the table and the
     surface have drifted, and nothing else in the tree would notice. */
  const decl = blind.NAC.documentPrimitives();
  check('every declared DOM primitive is actually exported',
    Array.isArray(decl.missing) && decl.missing.length === 0, JSON.stringify(decl.missing));
  check('and the declaration is readable from outside, so a caller can ask first',
    decl.sync.length + decl.async.length >= 69 && decl.sync.indexOf('toast') >= 0
    && decl.async.indexOf('wait_for') >= 0,
    JSON.stringify({ sync: decl.sync.length, async: decl.async.length }));

  /* And two the review named by hand, asserted by name so a reader of
     this file can see the finding instead of a count. */
  let eField = null;
  try { blind.NAC.edit_field('row.x'); } catch (e) { eField = e; }
  check('edit_field refuses by name instead of dying on document',
    eField && eField.code === 'no_document' && eField.primitive === 'edit_field',
    eField ? String(eField.code) : 'it returned');
  let eToast = null;
  try { blind.NAC.toast('hi'); } catch (e) { eToast = e; }
  check('and so does toast, which an assistant calls on every answer',
    eToast && eToast.code === 'no_document', eToast ? String(eToast.code) : 'it returned');
}

/* ==================================================================
   10. 19.3b -- wait_for no longer takes the process with it (PND-163)
   ==================================================================

   This one cannot be asserted in-process: the whole defect was that
   the throw came from a TIMER, where no catch of ours runs, so a suite
   that survived it would be a suite that swallowed it. The exit code
   of the child IS the assertion. */
{
  const harnessUrl = new URL('./lib/dom-harness.mjs', import.meta.url).href;
  const program = [
    'import { loadRuntime } from ' + JSON.stringify(harnessUrl) + ';',
    'const s = loadRuntime({ headless: true });',
    'let code = null, shape = null;',
    'try {',
    '  const r = s.NAC.wait_for("nac:nothing", 40);',
    '  shape = r && typeof r.then === "function" ? "promise" : "value";',
    '  if (shape === "promise") await r.catch((e) => { code = (e && e.code) || String(e); });',
    '} catch (e) { shape = "threw"; code = (e && e.code) || String(e); }',
    /* Past the timeout the old code had already scheduled: if that
       timer is still out there, this is where the process dies. */
    'await new Promise((r) => setTimeout(r, 300));',
    'console.log(JSON.stringify({ shape: shape, code: code }));',
  ].join('\n');

  const child = spawnSync(process.execPath, ['--input-type=module', '-e', program],
    { encoding: 'utf8' });
  let out = null;
  try {
    const lines = String(child.stdout || '').trim().split('\n');
    out = JSON.parse(lines[lines.length - 1]);
  } catch (e) { out = null; }

  check('wait_for with no document leaves the process ALIVE (PND-163)',
    child.status === 0,
    'exit ' + child.status + ' :: ' + String(child.stderr || '').slice(0, 300));
  check('and it refuses by name, on the promise it always returned',
    !!out && out.shape === 'promise' && out.code === 'no_document', JSON.stringify(out));
}

/* ==================================================================
   RED. Every lock above, seen failing against a mutated runtime.
   ================================================================== */

/* R0. wait_for without its guard: the timer fires into a context with
       no document and the CHILD DIES. That is the defect of PND-163,
       replayed. In-process this assertion is impossible, which is
       exactly why 39 green suites had never seen it. */
{
  const harnessUrl = new URL('./lib/dom-harness.mjs', import.meta.url).href;
  /* The one place the name is DECLARED as needing a document. Taking
     it out of the table is the whole mutation: a reader can see that
     this red is about the declaration and nothing else. */
  const LIST_LINE = " 'wait_for',";
  const WITHOUT = '';
  const program = [
    'import { loadRuntime } from ' + JSON.stringify(harnessUrl) + ';',
    'const s = loadRuntime({ headless: true, mutate: (src) => src.replace(',
    '  ' + JSON.stringify(LIST_LINE) + ',',
    '  ' + JSON.stringify(WITHOUT) + ') });',
    'try { s.NAC.wait_for("nac:nothing", 40).catch(() => {}); } catch (e) {}',
    'await new Promise((r) => setTimeout(r, 300));',
    'console.log("SURVIVED");',
  ].join('\n');
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', program],
    { encoding: 'utf8' });
  red('a runtime that does not guard wait_for kills the process from a timer',
    child.status !== 0 && /document is not defined/.test(String(child.stderr || '')),
    'exit ' + child.status + ' :: ' + String(child.stderr || '').slice(0, 200));
}

/* R0c. a primitive declared on the WRONG channel. The oracle in
        section 9 is the same primitive WITH a document, so moving
        toast into the async list has to be caught -- otherwise that
        section is comparing the table with itself. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '  const _NAC_DOM_PRIMITIVES_ASYNC = [',
      "  const _NAC_DOM_PRIMITIVES_ASYNC = [\n    'toast',"),
  });
  const out = s.NAC.toast('hi');
  red('a primitive declared async refuses on a promise, which the oracle catches',
    !!out && typeof out.then === 'function', typeof out);
  if (out && typeof out.then === 'function') out.catch(() => {});
}

/* R0b. the guard pass neutralised: the 69 go back to ReferenceError.
        One mutation at the install loop, because one producer applies
        the rule to all of them. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      "    if (typeof fn !== 'function') return false;",
      '    if (true) return true;'),
  });
  let e = null;
  try { s.NAC.toast('hi'); } catch (err) { e = err; }
  red('a runtime whose guard pass wraps nothing crashes again on toast',
    e && e.code !== 'no_document' && /is not defined/.test(String(e.message || '')),
    e ? (e.name + ':' + String(e.code)) : 'it returned');
}

/* R1. the sink delivery removed: the headless bus goes quiet. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '        _v25_event_sink({ type: type, detail: detail });',
      '        void type;'),
  });
  await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' });
  red('a runtime that drops the sink delivery is caught', s.rows.length === 0,
    JSON.stringify(s.rows.map((r) => r.type)));
}

/* R2. the gate made a no-op: an unobservable call reaches the app. */
{
  const s = screenless({
    sink: false,
    mutate: (src) => src.replace(
      '    if (!entry || !entry.headless) return null;',
      '    if (true) return null;'),
  });
  let ok = false;
  try { await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' }); ok = true; } catch (e) { ok = false; }
  red('a runtime that lets an unauditable headless call through is caught',
    ok === true && s.app.held === 'tue-09:00', 'held=' + String(s.app.held));
}

/* R3. only the FIRST link of a state chain classified: the DOM
       fallback sneaks into the profile. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '      for (let j = 0; j < chain.length; j++) {\n        const need = _v25_bindingDomNeed(\'state\', statePaths[i], chain[j], entry, seen);',
      '      for (let j = 0; j < 1; j++) {\n        const need = _v25_bindingDomNeed(\'state\', statePaths[i], chain[j], entry, seen);'),
  });
  let threw = false;
  try {
    s.NAC.registerPlugin('fallback', {
      slug: 'fallback', headless: true, verbs: {},
      state: { 'zoom': [
        { backend: 'sdk-call', handle: 'clinic', path: 'held', mode: 'read' },
        { backend: 'dom-mirror', selector: '.zoom', extract: 'text' },
      ] },
      events: {},
    });
  } catch (e) { threw = true; }
  red('a runtime that only classifies the first link of a chain is caught',
    threw === false);
}

/* R4. the no-document guard removed: the raw ReferenceError is back. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '  function _nac_requireDocument(where) {\n    if (typeof document !== \'undefined\' && document) return;',
      '  function _nac_requireDocument(where) {\n    if (true) return;'),
  });
  let e = null;
  try { s.NAC.find('x'); } catch (err) { e = err; }
  red('a runtime without the no-document guard crashes instead of refusing',
    e && e.code !== 'no_document', e ? (e.name + ':' + String(e.code)) : 'it returned');
}

/* R5. headless coerced instead of validated: a typo silently leaves
       the plugin outside the profile it meant to declare. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      "    if (manifest.headless !== undefined && typeof manifest.headless !== 'boolean') {",
      '    if (false) {'),
  });
  let threw = false;
  try { s.NAC.registerPlugin('typo', { slug: 'typo', headless: 'true', verbs: {}, state: {}, events: {} }); }
  catch (e) { threw = true; }
  red('a runtime that coerces headless: "true" is caught',
    threw === false && s.NAC.profile('typo').declared_headless === false,
    'declared=' + String(threw === false && s.NAC.profile('typo').declared_headless));
}

/* R6. the drop counter removed: an invisible loss becomes invisible
       again, which is the whole defect this section closes. */
{
  const s = screenless({
    sink: false, register: false,
    mutate: (src) => src.replace(
      '    if (!delivered) _v25_prov_stats.dropped++;',
      '    if (!delivered) void delivered;'),
  });
  s.NAC.registerPlugin('clinic', manifest({ headless: false }));
  await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' });
  red('a runtime that stops counting dropped provenance is caught',
    s.NAC.provenanceStatus().dropped === 0,
    JSON.stringify(s.NAC.provenanceStatus()));
}

/* R7. synthetic-poll declared unconditionally DOM-free instead of
       inheriting the question from what it observes: a poll over a
       state path nobody declared passes the profile, and then re-reads
       an undeclared state on every tick -- a subscription that resolves
       and never fires, which is the failure shape 15.4 exists to
       refuse. (A poll over a DOM state is caught twice over, by its
       own row and by the state's; this is the case where the
       inheritance is the ONLY thing standing there.) */
{
  const s = screenless({
    mutate: (src) => src.replace(
      "    'synthetic-poll':  'inherits',",
      "    'synthetic-poll':  true,"),
  });
  let threw = false;
  try {
    s.NAC.registerPlugin('poll-ghost', {
      slug: 'poll-ghost', headless: true, verbs: {}, state: {},
      events: { 'changed': { backend: 'synthetic-poll', observe: ['nowhere'] } },
    });
  } catch (e) { threw = true; }
  red('a runtime that calls synthetic-poll DOM-free unconditionally is caught',
    threw === false);
}

/* R8. the register-time check removed: the adopter finds out on the
       device instead of on the bench. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '    if (manifest.headless === true) {\n      const need = _v25_domRequired({',
      '    if (false) {\n      const need = _v25_domRequired({'),
  });
  let threw = false;
  try {
    s.NAC.registerPlugin('bad', {
      slug: 'bad', headless: true,
      verbs: { 'open': { backend: 'postmessage', target: '#f', message: 'O' } },
      state: {}, events: {},
    });
  } catch (e) { threw = true; }
  red('a runtime that accepts a declared-headless manifest needing a page is caught',
    threw === false);
}

/* R9. the descriptor stops carrying the declaration: discovery goes
       back to being unable to answer the question. */
{
  const s = screenless({
    mutate: (src) => src.replace(
      '      headless: !!entry.headless,\n      verbs:  [],',
      '      verbs:  [],'),
  });
  red('a runtime whose descriptor hides the profile is caught',
    s.NAC.describePlugin('clinic').headless === undefined,
    String(s.NAC.describePlugin('clinic').headless));
}

/* R10. provenanceStatus lying about observability: the gate opens on
        a bus that is not there. */
{
  const s = screenless({
    sink: false,
    mutate: (src) => src.replace(
      '    return hasDoc || !!_v25_event_sink;',
      '    return true;'),
  });
  let ok = false;
  try { await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' }); ok = true; } catch (e) { ok = false; }
  red('a runtime that reports provenance observable when it is not is caught',
    ok === true && s.NAC.provenanceStatus().dropped === 1,
    JSON.stringify(s.NAC.provenanceStatus()));
}

/* R11. the DOM backends stop refusing: dom-mirror reaches for a
        document that is not there and takes the read down with a
        ReferenceError instead of an unreadable state. */
{
  const s = screenless({
    register: false,
    mutate: (src) => src.replace(
      "    const miss = _v25_noDocument('dom-mirror');\n    if (miss) return Promise.reject(miss);",
      ''),
  });
  s.NAC.registerPlugin('dommy', {
    slug: 'dommy', verbs: {},
    state: { 'bold': [{ backend: 'dom-mirror', selector: '.b', extract: 'text' }] },
    events: {},
  });
  let e = null;
  try { await s.NAC.read('dommy', 'bold'); } catch (err) { e = err; }
  red('a runtime whose dom-mirror does not refuse first is caught',
    e && !/needs a document/.test(String(e.message)),
    e ? String(e.message).slice(0, 80) : 'it resolved');
}

/* R12. the gate placed AFTER the dispatch: the refusal arrives once
        the appointment is already booked, which is worse than no
        refusal at all because it reads like a failure. */
{
  const s = screenless({
    sink: false,
    mutate: (src) => src.replace(
      "    const gated = _v25_provGate('call', plugin, _v25_plugins[plugin]);\n    if (gated) return Promise.reject(gated);",
      ''),
  });
  let e = null;
  try { await s.NAC.call('clinic', 'hold', { slot: 'tue-09:00' }); } catch (err) { e = err; }
  red('a runtime that drops the call gate is caught',
    e === null && s.app.held === 'tue-09:00', 'held=' + String(s.app.held));
}

/* R13. the profile predicate always answering yes. */
{
  const s = screenless();
  const t = screenless({
    mutate: (src) => src.replace(
      '    const dom_required = _v25_domRequired(entry);\n    return {\n      slug:              slug,',
      '    const dom_required = [];\n    return {\n      slug:              slug,'),
    register: false,
  });
  t.NAC.registerPlugin('mixed', {
    slug: 'mixed', verbs: {},
    state: { 'bold': [{ backend: 'dom-mirror', selector: '.b', extract: 'text' }] },
    events: {},
  });
  red('a runtime whose profile() always says headless is caught',
    t.NAC.profile('mixed').headless === true
    && s.NAC.profile('clinic').headless === true,
    'mutant=' + t.NAC.profile('mixed').headless);
}

console.log('');
if (failures.length) {
  console.error('headless-profile: FAILED -- ' + failures.length + ' of '
    + (passed + failures.length));
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('headless-profile: ' + passed + ' passed, 0 failed');
