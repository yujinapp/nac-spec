/**
 * frozen-promises.mjs -- the four places where the published text and
 * the code disagreed, locked to the side the owner's delegation decided
 * (docs/DECISIONS.md D-12, D-13, D-15, D-16).
 *
 * WHY ONE SUITE FOR FOUR THINGS. They are one kind of defect. In each
 * case the code worked and a PROMISE about it was false, and in each
 * case the decision was the same shape: keep the behaviour, correct the
 * text, and put a lock under the behaviour so the text cannot drift
 * back. What that needs is not a test of a feature, it is a test that
 * something DID NOT HAPPEN -- which is exactly the test nobody writes.
 *
 *   D-12 / TF-A03  six legacy event fields promised removal "in v2.0"
 *                  through five releases past v2.0. They are frozen,
 *                  and the reason no document had noticed is that the
 *                  event matcher READS them: removing them breaks
 *                  click() resolution for a host that emits only an
 *                  alias. Section 1 below drives all eight alias keys.
 *   D-13 / TF-A13  HARD_DEDUP and STRICT_VERSIONING each documented
 *                  "removed in v2.6" while running inside 2.6. Both
 *                  escape hatches are permanent; both defaults stay on.
 *   D-15 / TF-A15  `payload_schema` is declared in manifests and never
 *                  validated. That is now DECIDED rather than open, so
 *                  the lock is that invoke() still does not validate --
 *                  a test that would go red if somebody "fixed" it.
 *   D-16 / TF-A20  section 15.9 published "default 5000 for verbs, 1000
 *                  for state reads" and no release ever implemented the
 *                  1000. The default is measured here, not read off a
 *                  comment, by capturing the deadline the runtime arms.
 *
 * ASCII-only. Run: node runtime/test/frozen-promises.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el, HEvent } from './lib/dom-harness.mjs';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'js', 'nac.js'), 'utf8');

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
   1. D-12 -- the eight legacy alias keys are RESOLUTION KEYS.

   Each one drives a click() whose completion event carries ONLY that
   key in its detail, fired on the document so `event.target` cannot
   resolve it either. If the alias is not read, click() does not
   resolve and times out. One harness per alias, so an alias that
   resolves for somebody else's reason cannot hide.
   ================================================================== */

const ALIASES = ['nac_id', 'from_nac_id', 'target_nac_id', 'id',
  'column_nac_id', 'filter_nac_id', 'step_id', 'over_nac_id'];

async function driveAlias(aliasKey, opts) {
  const h = loadRuntime(Object.assign({
    tree: [el('article', { 'data-nac-id': 'p', 'data-nac-role': 'plugin', 'data-nac-plugin': 'p' },
      [el('button', { 'data-nac-id': 'p.one', 'data-nac-role': 'action' })])],
  }, opts || {}));
  h.NAC.STRICT_VERSIONING = false;
  h.byId('p.one').addEventListener('click', () => {
    const detail = {};
    detail[aliasKey] = 'p.one';
    /* setTarget false: the event is not aimed at the element, so the
       alias is the only thing that can resolve it. */
    h.document._fire(new HEvent('nac:action:succeeded', { detail }), false);
  });
  try {
    const res = await h.NAC.click('p.one', { timeout: 300 });
    return { ok: !!(res && res.ok) };
  } catch (e) {
    return { ok: false, code: e.code, message: String(e.message || '') };
  }
}

for (const key of ALIASES) {
  const out = await driveAlias(key);
  check('D-12: detail.' + key + ' alone resolves a click -- the alias is a resolution key',
    out.ok, out.code ? out.code + ': ' + out.message.slice(0, 90) : '');
}

/* The console warning stopped promising a removal it cannot keep. The
   promise lived in TEXT, so the lock is on the text. */
check('D-12: the legacy-field warning no longer announces a v2.0 removal',
  !/is a legacy alias[\s\S]{0,200}removed in v2\.0/.test(SRC));
check('D-12: and it says what the field actually is now',
  /The alias is frozen, not scheduled/.test(SRC));
check('D-12: no comment in the runtime still promises the v2.0 removal',
  !/removed in v2\.0|drop v2\.0|removed v2\.0/.test(SRC));

/* ==================================================================
   2. D-13 -- the two migration switches.
   ================================================================== */
{
  const h = loadRuntime({ tree: [] });
  check('D-13: HARD_DEDUP is still here, and still defaults to on',
    h.NAC.HARD_DEDUP === true, String(h.NAC.HARD_DEDUP));
  check('D-13: STRICT_VERSIONING is still here, and still defaults to on',
    h.NAC.STRICT_VERSIONING === true, String(h.NAC.STRICT_VERSIONING));
  check('D-13: neither comment still claims the v2.6 removal',
    !/removed in v2\.6|Removed in v2\.6 \(becomes/.test(
      SRC.replace(/"Removed in v2\.6 \(becomes unconditional\)" was/, '')
         .replace(/"The flag is removed in v2\.6 \(enforcement/, '')),
    'the only two mentions left must be the quoted history');
  check('D-13: and both say the withdrawal out loud',
    /The removal is WITHDRAWN/.test(SRC) && /is withdrawn \(D-13/.test(SRC));
}

/* The dedup gate: two roots for one slug with no instance ids. ON it
   throws, OFF it does not. That is the migration window the withdrawn
   removal would have closed. */
function dedupHarness() {
  return loadRuntime({
    tree: [
      el('div', { 'data-nac-plugin': 'twice' }),
      el('div', { 'data-nac-plugin': 'twice' }),
    ],
  });
}
{
  const h = dedupHarness();
  let threw = null;
  try { h.NAC.register({ plugin_slug: 'twice', elements: [] }); } catch (e) { threw = e; }
  check('D-13: with HARD_DEDUP on, a duplicate plugin root is refused',
    threw && threw.code === 'duplicate_plugin_no_instance_id',
    threw ? threw.code : 'no throw');

  const h2 = dedupHarness();
  h2.NAC.HARD_DEDUP = false;
  let threw2 = null;
  try { h2.NAC.register({ plugin_slug: 'twice', elements: [] }); } catch (e) { threw2 = e; }
  check('D-13: with HARD_DEDUP off, the same page still registers -- the hatch works',
    !threw2 && !!h2.NAC.manifest('twice'), threw2 ? threw2.code : '');
}

/* The concurrency gate: a mutating verb with no expected_* snapshot.
   ON it refuses, OFF it proceeds. */
function clickHarness() {
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'p', 'data-nac-role': 'plugin', 'data-nac-plugin': 'p' },
      [el('button', { 'data-nac-id': 'p.one', 'data-nac-role': 'action' })])],
  });
  h.byId('p.one').addEventListener('click', () => {
    h.document._fire(new HEvent('nac:action:succeeded',
      { detail: { nac_id: 'p.one', plugin: 'p' } }), true);
  });
  return h;
}
{
  const h = clickHarness();
  let code = null;
  try { await h.NAC.click('p.one', { timeout: 300 }); } catch (e) { code = e.code; }
  check('D-13: with STRICT_VERSIONING on, a click with no expected_* is refused',
    code === 'version_required', String(code));

  const h2 = clickHarness();
  h2.NAC.STRICT_VERSIONING = false;
  let ok2 = false;
  try { ok2 = !!(await h2.NAC.click('p.one', { timeout: 300 })).ok; } catch (e) { ok2 = false; }
  check('D-13: with STRICT_VERSIONING off, the same click lands -- the hatch works', ok2);
}

/* ==================================================================
   3. D-15 -- payload_schema is carried and NOT validated. The decision
      is "it stays informational", so this is a lock against somebody
      turning enforcement on without an RFC.
   ================================================================== */
{
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'inv', 'data-nac-role': 'plugin', 'data-nac-plugin': 'inv' },
      [el('button', { 'data-nac-id': 'inv.utter', 'data-nac-role': 'action' })])],
  });
  const N = h.NAC;
  N.STRICT_VERSIONING = false;
  const schema = {
    text: { type: 'string', required: true, max: 10 },
    lang: { type: 'string', enum: ['en', 'es'] },
  };
  N.register({
    plugin_slug: 'inv',
    elements: [{ id: 'inv.utter', role: 'action',
      actions: [{ verb: 'utter', payload_schema: schema }] }],
  });

  check('D-15: the declared schema is carried through NAC.manifest() unchanged',
    JSON.stringify(N.manifest('inv').elements[0].actions[0].payload_schema)
      === JSON.stringify(schema));

  /* A payload that violates every rule the schema states: the required
     field missing, the length blown, the enum ignored, an undeclared
     key added. The runtime must still dispatch it. */
  const bad = { lang: 'zz', extra: true, number_where_a_string_goes: 1 };
  const seen = [];
  h.document.addEventListener('nac:action:requested', (e) => { seen.push(e.detail); });
  const p = N.invoke('inv.utter', bad, { timeout: 300 });
  h.document._fire(new HEvent('nac:action:succeeded',
    { detail: { action_id: 'inv.utter', request_id: seen[0] && seen[0].request_id } }), true);
  let invokeOk = false;
  try { invokeOk = !!(await p).ok; } catch (e) { invokeOk = false; }

  check('D-15: invoke() dispatches a payload the schema forbids -- nothing validates it',
    seen.length === 1, JSON.stringify(seen));
  check('D-15: and the host receives the payload verbatim, undeclared keys included',
    seen[0] && JSON.stringify(seen[0].payload) === JSON.stringify(bad),
    seen[0] && JSON.stringify(seen[0].payload));
  check('D-15: and the call resolves rather than being refused', invokeOk);
  check('D-15: no finding code about payloads exists to be emitted',
    !/payload_schema_invalid|payload_invalid/.test(SRC));
}

/* ==================================================================
   4. D-16 -- the state-read timeout. Measured, not read off a comment:
      the deadline the runtime ARMS is captured, so neither path can
      drift to 1000 without this going red.
   ================================================================== */

/* A harness with an iframe the script-bridge backend can find, a
   window that can hold a message listener, and a setTimeout that
   records the deadline instead of arming it. */
function bridgeHarness(opts) {
  const h = loadRuntime(Object.assign({ tree: [] }, opts || {}));
  const frame = h.document.createElement('iframe');
  frame.setAttribute('data-bridge', '');
  frame.contentWindow = { postMessage() {} };
  h.document.body.appendChild(frame);
  h.window.addEventListener = () => {};
  h.window.removeEventListener = () => {};
  const armed = [];
  h.window.setTimeout = (fn, ms) => { armed.push(ms); return 0; };
  h.window.clearTimeout = () => {};
  h.NAC.registerPlugin('bridge', {
    slug: 'bridge',
    verbs: { 'doc.save': { backend: 'script-bridge', target: '[data-bridge]',
      bridge: 'x.python', script: 's', function: 'f', response_match: 'R' } },
    state: { 'doc.title': [{ backend: 'script-bridge', target: '[data-bridge]',
      bridge: 'x.python', script: 's', function: 'f', response_match: 'R' }] },
    events: {},
  });
  return { h, armed };
}
{
  const verb = bridgeHarness();
  verb.h.NAC.call('bridge', 'doc.save', {});
  check('D-16: a VERB arms the published 5000 ms deadline',
    verb.armed.includes(5000), JSON.stringify(verb.armed));

  const read = bridgeHarness();
  read.h.NAC.read('bridge', 'doc.title');
  check('D-16: a STATE READ arms the same 5000, not the 1000 the text used to publish',
    read.armed.includes(5000) && !read.armed.includes(1000), JSON.stringify(read.armed));

  /* And a binding that wants a shorter deadline gets it: the fix for a
     host that needs a read to fail fast is per-binding, not a global
     default nobody can see. */
  const own = loadRuntime({ tree: [] });
  const frame = own.document.createElement('iframe');
  frame.setAttribute('data-bridge', '');
  frame.contentWindow = { postMessage() {} };
  own.document.body.appendChild(frame);
  own.window.addEventListener = () => {};
  own.window.removeEventListener = () => {};
  own.NAC.registerPlugin('fast', {
    slug: 'fast',
    verbs: {},
    state: { 'doc.title': [{ backend: 'script-bridge', target: '[data-bridge]',
      bridge: 'x.python', script: 's', function: 'f', response_match: 'R',
      timeout_ms: 40 }] },
    events: {},
  });
  let code = null;
  const t0 = Date.now();
  try { await own.NAC.read('fast', 'doc.title'); } catch (e) { code = e.code || e._code; }
  const ms = Date.now() - t0;
  check('D-16: a binding that declares its own timeout_ms is honoured',
    code === 'timeout' || code === 'state_unreadable', String(code));
  check('D-16: and it fires on the declared 40 ms, not on a 5000 ms default',
    ms < 1500, ms + 'ms');

  check('D-16: SPEC.md no longer publishes the 1000 that no release implemented',
    !/1000 for state reads\*\*/.test(fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8')));
}

/* ==================================================================
   RED CASES
   ================================================================== */

/* R1. One alias dropped from the matcher -- the v2.0 removal, carried
       out on a single field. Every alias is tried, so the lock catches
       a removal of any one of the eight rather than of a sample. */
for (const key of ['from_nac_id', 'over_nac_id', 'target_nac_id']) {
  const out = await driveAlias(key, {
    mutate: (src) => src.replace('d.' + key + ' === nac_id', 'false'),
  });
  red('D-12: dropping detail.' + key + ' is refused -- the click stops resolving',
    out.ok === false && out.code === 'timeout', JSON.stringify(out));
}

/* R2. The warning text put back the way it was. */
{
  const putBack = SRC.replace(
    "'for removal: the event matcher resolves it (SPEC 7.4, ' +\n        'decision D-12).'",
    "'instead. Will be removed in v2.0.'");
  red('D-12: the old removal promise in the warning would be caught by the text lock',
    /is a legacy alias[\s\S]{0,200}removed in v2\.0/.test(putBack)
      || /Will be removed in v2\.0/.test(putBack),
    'the mutated text must trip the same regex the lock uses');
}

/* R3. Either switch defaulting the other way: a host that never asked
       for the strict behaviour gets it on upgrade. */
{
  const h = loadRuntime({ tree: [], mutate: (src) => src.replace('    HARD_DEDUP: true,', '    HARD_DEDUP: false,') });
  red('D-13: HARD_DEDUP defaulting off is refused', h.NAC.HARD_DEDUP === false);
}
{
  const h = loadRuntime({ tree: [], mutate: (src) => src.replace('    STRICT_VERSIONING:   true,', '    STRICT_VERSIONING:   false,') });
  red('D-13: STRICT_VERSIONING defaulting off is refused', h.NAC.STRICT_VERSIONING === false);
}

/* R4. The hatch itself welded shut -- the removal the comment used to
       announce, actually carried out. */
{
  const h = dedupHarness();
  const h2 = loadRuntime({
    tree: [el('div', { 'data-nac-plugin': 'twice' }), el('div', { 'data-nac-plugin': 'twice' })],
    mutate: (src) => src.replace(
      "    const _hardDedup = (typeof global !== 'undefined' && global.NAC\n        ? global.NAC.HARD_DEDUP !== false",
      "    const _hardDedup = (true\n        ? true"),
  });
  h2.NAC.HARD_DEDUP = false;
  let threw = null;
  try { h2.NAC.register({ plugin_slug: 'twice', elements: [] }); } catch (e) { threw = e; }
  red('D-13: welding the dedup hatch shut is refused -- the opt-out stops working',
    threw && threw.code === 'duplicate_plugin_no_instance_id',
    threw ? threw.code : 'no throw');
  void h;
}

/* R5. payload_schema enforcement turned on without an RFC. Simulated
       the only way a test can: a validator planted in the invoke path.
       The lock is the ASSERTION that the host saw the payload; if
       enforcement existed, invoke would have refused before emitting. */
{
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'inv', 'data-nac-role': 'plugin', 'data-nac-plugin': 'inv' },
      [el('button', { 'data-nac-id': 'inv.utter', 'data-nac-role': 'action' })])],
    mutate: (src) => src.replace(
      '  async function invoke(action_id, payload, opts) {',
      "  async function invoke(action_id, payload, opts) {\n    if (payload && payload.lang && ['en','es'].indexOf(payload.lang) < 0) {\n      throw NacError('invalid', 'payload_schema: lang not in enum');\n    }"),
  });
  h.NAC.STRICT_VERSIONING = false;
  h.NAC.register({ plugin_slug: 'inv',
    elements: [{ id: 'inv.utter', role: 'action',
      actions: [{ verb: 'utter', payload_schema: { lang: { enum: ['en', 'es'] } } }] }] });
  const seen = [];
  h.document.addEventListener('nac:action:requested', (e) => { seen.push(e.detail); });
  let code = null;
  try { await h.NAC.invoke('inv.utter', { lang: 'zz' }, { timeout: 200 }); }
  catch (e) { code = e.code; }
  red('D-15: a runtime that validates payload_schema is refused by this suite',
    code === 'invalid' && seen.length === 0, String(code) + ' seen=' + seen.length);
}

/* R6. The state-read default cut to the 1000 the text used to claim. */
{
  const r = bridgeHarness({ mutate: (src) => src.replace(
    '    const timeoutMs = binding.timeout_ms || 5000;',
    '    const timeoutMs = binding.timeout_ms || 1000;') });
  r.h.NAC.read('bridge', 'doc.title');
  red('D-16: a read default of 1000 is refused -- it would time out a backend that answers in 1.4 s',
    r.armed.includes(1000) && !r.armed.includes(5000), JSON.stringify(r.armed));
}

/* R7. The harness itself. */
{
  let threw = false;
  try { loadRuntime({ tree: [], mutate: (src) => src.replace('a pattern that is not in the runtime', 'x') }); }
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
