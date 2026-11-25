/**
 * dispatch-source.mjs -- NAC.set_source (SPEC.md section 15.7).
 *
 * WHY IT EXISTS. 15.7 has told hosts since 2.5 that the `source` field
 * of `nac:plugin:invoked` / `:read` / `:event` "defaults to 'agent';
 * hosts that wrap the runtime in a user-facing UI MAY override via the
 * existing `NAC.set_source(...)` mechanism (sec 7)". The mechanism was
 * not existing: zero occurrences of `set_source` in `js/`. So every
 * dispatch from a host where a HUMAN pressed the button was sealed
 * `source: 'agent', trusted: false`, and an auditor reading the log
 * could not tell a person from a robot. That is discrepancy D-09, and
 * this suite is what closes it.
 *
 * WHAT IT IS NOT, and the suite says so where it matters: an
 * attestation is not a measurement. The threat model (7.3) already
 * grants that an agent with user-level access can do anything the user
 * can, including calling this. What the runtime owes is that the claim
 * is EXPLICIT, that the default is untouched, and that every change of
 * the claim is itself in the log -- so the three assertions about
 * `nac:source_changed` matter as much as the ones about the override.
 *
 * ASCII-only. Run: node runtime/test/dispatch-source.mjs
 */

import { loadRuntime } from './lib/dom-harness.mjs';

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

/* A runtime with one plugin whose verb and state both route through
   sdk-call, which is the backend that needs nothing but a window path
   -- so the provenance event is the only thing under test. */
function wired(opts) {
  const h = loadRuntime(Object.assign({ tree: [] }, opts || {}));
  h.window.hostApp = { value: 7, run: (p) => ({ echoed: p }) };
  h.NAC.registerPlugin('host.ui', {
    slug: 'host.ui',
    verbs: { 'do.run': { backend: 'sdk-call', path: 'hostApp.run', mode: 'invoke' } },
    state: { 'val.now': [{ backend: 'sdk-call', path: 'hostApp.value', mode: 'read' }] },
    events: {},
  });
  return h;
}

const sourcesOf = (h, type) => h.eventsOfType(type)
  .map((e) => e.detail.source + '/' + e.detail.trusted);

/* ==================================================================
   1. The default, which must not move.
   ================================================================== */
{
  const h = wired();
  const N = h.NAC;
  check('the default claim is agent, untrusted',
    JSON.stringify(N.get_source()) === '{"source":"agent","trusted":false}',
    JSON.stringify(N.get_source()));

  await N.call('host.ui', 'do.run', { x: 1 });
  await N.read('host.ui', 'val.now');
  check('a dispatch with no override is stamped agent/false on the verb',
    sourcesOf(h, 'nac:plugin:invoked').join(',') === 'agent/false',
    sourcesOf(h, 'nac:plugin:invoked').join(','));
  check('and on the state read',
    sourcesOf(h, 'nac:plugin:read').join(',') === 'agent/false',
    sourcesOf(h, 'nac:plugin:read').join(','));
  check('nothing announced a change nobody made',
    h.eventsOfType('nac:source_changed').length === 0);
}

/* ==================================================================
   2. The override, on both dispatch paths.
   ================================================================== */
{
  const h = wired();
  const N = h.NAC;

  const ret = N.set_source('user');
  check('set_source returns the claim it installed',
    JSON.stringify(ret) === '{"source":"user","trusted":false}', JSON.stringify(ret));
  check('and get_source reads it back', N.get_source().source === 'user');

  await N.call('host.ui', 'do.run', { x: 1 });
  check('the verb dispatch carries the override',
    sourcesOf(h, 'nac:plugin:invoked').join(',') === 'user/false',
    sourcesOf(h, 'nac:plugin:invoked').join(','));

  /* A STRING is a label and nothing else: it cannot smuggle trust. A
     host that wants to attest a real interaction has to say so. */
  check('a bare string does not claim trust', N.get_source().trusted === false);

  N.set_source({ source: 'operator', trusted: true });
  await N.read('host.ui', 'val.now');
  check('an object claim carries trusted through to the read event',
    sourcesOf(h, 'nac:plugin:read').join(',') === 'operator/true',
    sourcesOf(h, 'nac:plugin:read').join(','));

  /* {type} is accepted as well, because sec 6.2.1 provenance already
     spells the field `source.type` and a host should not have to know
     which of the two shapes this verb wanted. */
  N.set_source({ type: 'kiosk' });
  check('the {type} spelling of 6.2.1 is accepted too', N.get_source().source === 'kiosk');

  N.set_source(null);
  check('null resets to the published default',
    JSON.stringify(N.get_source()) === '{"source":"agent","trusted":false}',
    JSON.stringify(N.get_source()));

  await N.call('host.ui', 'do.run', { x: 2 });
  check('after the reset the dispatch is agent again',
    sourcesOf(h, 'nac:plugin:invoked').join(',') === 'user/false,agent/false',
    sourcesOf(h, 'nac:plugin:invoked').join(','));
}

/* ==================================================================
   3. The audit trail. An override that nobody can see in the log is
      worse than no override: it makes the log quietly wrong.
   ================================================================== */
{
  const h = wired();
  const N = h.NAC;
  N.set_source('user');
  N.set_source({ source: 'operator', trusted: true });
  N.set_source(null);
  const ch = h.eventsOfType('nac:source_changed').map((e) => e.detail);
  check('every change emits nac:source_changed', ch.length === 3, String(ch.length));
  check('and each one names what it replaced',
    ch[0].previous_source === 'agent' && ch[0].source === 'user'
    && ch[1].previous_source === 'user' && ch[1].source === 'operator'
    && ch[2].previous_source === 'operator' && ch[2].source === 'agent',
    JSON.stringify(ch));
  check('including the trust it replaced',
    ch[1].previous_trusted === false && ch[1].trusted === true
    && ch[2].previous_trusted === true && ch[2].trusted === false,
    JSON.stringify(ch));
}

/* ==================================================================
   4. Refusals. The file's own convention: a setter that takes bad
      input THROWS rather than warning and setting anyway, which is the
      lesson D-14.2 took out of locale().
   ================================================================== */
{
  const N = wired().NAC;
  const refuses = (arg) => {
    try { N.set_source(arg); return false; } catch (e) { return e.code === 'invalid'; }
  };
  check('an empty string is refused', refuses(''));
  check('a blank string is refused', refuses('   '));
  check('a number is refused', refuses(7));
  check('an object with no label is refused', refuses({ trusted: true }));
  check('an object with a non-string label is refused', refuses({ source: 9 }));
  check('and after every refusal the claim is untouched',
    N.get_source().source === 'agent');
}

/* ==================================================================
   RED CASES
   ================================================================== */

function plant(mutate, body) {
  let h;
  try { h = wired({ mutate }); } catch (e) { return { unavailable: String(e.message) }; }
  return { h, out: body(h.NAC, h) };
}

/* R1. The stamp hard-coded back to 'agent' -- the D-09 state. */
{
  const r = plant((src) => src.replace(
    '      source:      _dispatchSource.source,\n      trusted:     _dispatchSource.trusted,',
    "      source:      'agent',\n      trusted:     false,"),
  (N) => N.set_source({ source: 'user', trusted: true }));
  if (!r.unavailable) await r.h.NAC.call('host.ui', 'do.run', { x: 1 });
  red('a hard-coded agent stamp is refused: the override cannot reach the log',
    !r.unavailable && sourcesOf(r.h, 'nac:plugin:invoked').join(',') === 'agent/false',
    r.unavailable || sourcesOf(r.h, 'nac:plugin:invoked').join(','));
}

/* R2. The reset branch removed: null stops meaning "back to the
       default", which would strand a host in a claim it cannot drop. */
{
  const r = plant((src) => src.replace(
    "    if (src == null) {\n      next = { source: 'agent', trusted: false };",
    "    if (false) {\n      next = { source: 'agent', trusted: false };"),
  (N) => {
    N.set_source('user');
    /* With the branch gone, null falls through to the object arm --
       typeof null is 'object' -- and reading .source off it throws a
       raw TypeError. What the lock cares about is not WHICH error:
       it is that the host can no longer drop its claim. */
    try { N.set_source(null); } catch (e) { return { threw: String(e.name || e.code) }; }
    return { threw: null, still: N.get_source().source };
  });
  red('a set_source that cannot reset is refused',
    !r.unavailable && (r.out.threw !== null || r.out.still !== 'agent'),
    r.unavailable || JSON.stringify(r.out));
}

/* R3. The audit event removed. */
{
  const r = plant((src) => src.replace(
    "      document.dispatchEvent(new CustomEvent('nac:source_changed', {",
    "      ((x) => x)(new CustomEvent('nac:source_changed', {"),
  (N) => N.set_source('user'));
  red('an override that leaves no trace in the log is refused',
    !r.unavailable && r.h.eventsOfType('nac:source_changed').length === 0,
    r.unavailable || String(r.h.eventsOfType('nac:source_changed').length));
}

/* R4. The validation dropped: a bare string that is empty would install
       a claim nobody can read, warning-and-setting-anyway style. */
{
  const r = plant((src) => src.replace(
    "      if (!src.trim()) {\n        throw NacError('invalid', 'NAC.set_source: source string must not be empty');\n      }",
    '      /* validation removed */'),
  (N) => {
    try { N.set_source(''); return { set: N.get_source().source }; } catch (e) { return { code: e.code }; }
  });
  red('a set_source that accepts an empty label is refused',
    !r.unavailable && r.out.set === '', r.unavailable || JSON.stringify(r.out));
}

/* R5. trusted coerced to true for a bare string -- a label smuggling an
       attestation the host never made. */
{
  const r = plant((src) => src.replace(
      "      next = { source: src, trusted: false };",
      '      next = { source: src, trusted: true };'),
  (N) => N.set_source('user'));
  red('a string claim that grants trust by itself is refused',
    !r.unavailable && r.h.NAC.get_source().trusted === true,
    r.unavailable || JSON.stringify(r.h.NAC.get_source()));
}

/* R6. The harness itself. */
{
  let threw = false;
  try { wired({ mutate: (src) => src.replace('a pattern that is not in the runtime', 'x') }); }
  catch (e) { threw = /matched nothing/.test(String(e.message)); }
  red('a mutation that matches nothing is refused instead of passing green', threw);
}

console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed');
