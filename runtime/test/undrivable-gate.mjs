/**
 * undrivable-gate.mjs -- `undrivable_until` (SPEC.md section 4.2,
 * reported by section 10.1).
 *
 * WHY IT EXISTS. On 2026-11-25 the probe that 2.7.0 added was pointed
 * at this project's own landing page and reported seven
 * `nac_id_declared_not_reachable` findings: chat.lang, chat.tts,
 * chat.mic, chat.voice.always_on, chat.log, chat.input, chat.send. All
 * seven are correct and all seven were useless to everybody. The panel
 * is closed on purpose. An agent read a manifest advertising seven
 * addressable ids, called click() on one, got NacError('hidden') and
 * had nothing to do about it -- the one thing it needed to know (open
 * the panel first) was the one thing the protocol had no way to say.
 * And the author's only routes to conformance level 3, which asks for
 * zero findings, were to stop declaring the surface (worse for the
 * agent) or to stop painting it until opened (a rewrite of a published
 * widget). So the field was added, and this suite is what makes it a
 * promise instead of a comment.
 *
 * THE THREE THINGS IT HAS TO HOLD, and the third is the one that keeps
 * this from being a loophole:
 *   1. click() STILL REFUSES a hidden element. The element really is
 *      unreachable; a field that made the runtime click it anyway
 *      would be the silent damage this protocol exists to remove. What
 *      changes is that the rejection names the gate.
 *   2. the probe moves it out of `unreachable` into `gated`, which is
 *      not a findings bucket -- so declaring a gated surface honestly
 *      stops costing a conformance level.
 *   3. a gate that does not hold up -- not declared, not mounted, or
 *      itself unreachable -- is an ERROR, harder than the warn it
 *      replaced. A promised way in that does not open is worse than no
 *      promise, because an agent will wait for it.
 *
 * Every red below plants the defect in the runtime's own bytes in
 * memory (loadRuntime's `mutate`), so each lock is seen failing on the
 * real regression rather than on a fixture written to fail.
 *
 * ASCII-only. Run: node runtime/test/undrivable-gate.mjs
 */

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

/* The landing page's shape, reduced to what matters: a visible toggle
   and a panel that is hidden until it is operated. */
function page(opts) {
  const o = opts || {};
  return loadRuntime({
    mutate: o.mutate,
    tree: [
      el('button', { 'data-nac-id': 'ui.chat.toggle', 'data-nac-role': 'action',
        'data-nac-action': 'chat_toggle', text: 'chat',
        ...(o.hideGate ? { hidden: true } : {}) }),
      ...(o.twinGate ? [el('button', { 'data-nac-id': 'ui.chat.toggle',
        'data-nac-role': 'action', 'data-nac-action': 'chat_toggle',
        text: 'chat again' })] : []),
      el('aside', { 'data-nac-plugin': 'chat',
        ...(o.open ? {} : { 'aria-hidden': 'true' }) }, [
        el('button', { 'data-nac-id': 'chat.send', 'data-nac-role': 'action',
          'data-nac-action': 'send', text: 'send' }),
      ]),
    ],
  });
}

function registerPair(h, gateValue, opts) {
  const o = opts || {};
  h.NAC.STRICT_VERSIONING = false;
  const li = (s) => ({ es: s, en: s, pt: s, fr: s, it: s, de: s, ja: s, zh: s, hi: s, ar: s });
  h.NAC.register({
    plugin_slug: 'ui',
    nac_version: '2.5',
    elements: [
      { id: 'ui.chat.toggle', role: 'action', actions: [{ verb: 'chat_toggle' }],
        label_i18n: li('chat') },
    ],
  });
  const send = { id: 'chat.send', role: 'action', actions: [{ verb: 'send' }],
    label_i18n: li('send') };
  if (gateValue !== undefined) send.undrivable_until = gateValue;
  const elements = [send];
  if (o.extraGhost) {
    elements.push({ id: 'chat.ghost', role: 'action', actions: [{ verb: 'x' }],
      label_i18n: li('ghost') });
  }
  h.NAC.register({ plugin_slug: 'chat', nac_version: '2.5', elements });
}

/* ==================================================================
   1. The refusal does not move. It only learns to say what to do.
   ================================================================== */
{
  const h = page();
  registerPair(h, 'ui.chat.toggle');
  let err = null;
  try { await h.NAC.click('chat.send'); } catch (e) { err = e; }
  check('click() still refuses a hidden element that declares its gate',
    err && err.code === 'hidden', err ? err.code : 'no error thrown');
  check('and the rejection names the gate',
    err && err.gate === 'ui.chat.toggle', err ? String(err.gate) : 'n/a');
  check('the message tells an agent what to operate first',
    err && /ui\.chat\.toggle/.test(err.message) && /undrivable until/.test(err.message),
    err ? err.message : 'n/a');
  const rej = h.eventsOfType('nac:command:rejected');
  check('nac:command:rejected carries the gate too',
    rej.length === 1 && rej[0].detail.gate === 'ui.chat.toggle',
    JSON.stringify(rej.map((e) => e.detail.gate)));
}

/* A hidden element with NO declaration keeps the 2.7.0 behaviour
   exactly: refused, and no gate to name. */
{
  const h = page();
  registerPair(h);
  let err = null;
  try { await h.NAC.click('chat.send'); } catch (e) { err = e; }
  check('an undeclared gating still rejects with nothing invented',
    err && err.code === 'hidden' && err.gate === undefined
      && !/undrivable until/.test(err.message), err ? err.message : 'no error');
}

/* And once the panel is open, the element works -- the field gates
   nothing by itself. */
{
  const h = page({ open: true });
  registerPair(h, 'ui.chat.toggle');
  let threw = null;
  h.document.querySelector('[data-nac-id="chat.send"]')
    .addEventListener('click', () => {
      h.emit('nac:action:succeeded', { action_id: 'chat.send', plugin: 'chat' });
    });
  try { await h.NAC.click('chat.send'); } catch (e) { threw = e; }
  check('with the panel open the declared element is clickable',
    threw === null, threw ? threw.code + ': ' + threw.message : 'n/a');
}

/* ==================================================================
   2. The probe: gated is reported, and is not a finding.
   ================================================================== */
{
  const h = page();
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  check('the gated element is out of the unreachable bucket',
    !r.unreachable.some((f) => f.nac_id === 'chat.send'),
    JSON.stringify(r.unreachable.map((f) => f.nac_id)));
  check('and into gated, with its code and its gate',
    r.gated.length === 1 && r.gated[0].code === 'nac_id_undrivable_until_gate'
      && r.gated[0].nac_id === 'chat.send' && r.gated[0].gate === 'ui.chat.toggle'
      && r.gated[0].severity === 'info', JSON.stringify(r.gated));
  check('gated does not make the report fail',
    r.ok === true && r.has_errors === false,
    'ok=' + r.ok + ' has_errors=' + r.has_errors);
  check('the gated bucket exists and is empty when nobody probed',
    Array.isArray(h.NAC.validate_global().gated)
      && h.NAC.validate_global().gated.length === 0);
  /* The reason is still reported: an agent should know WHY, not only
     that there is a gate. */
  check('the gated finding keeps the reason the probe measured',
    r.gated[0].reason === 'aria_hidden' || r.gated[0].reason === 'not_displayed',
    String(r.gated[0].reason));
}

/* An element WITHOUT the field stays exactly where it was. */
{
  const h = page();
  registerPair(h);
  const r = h.NAC.validate_global({ probe: true });
  check('an undeclared gating is still reported as not reachable',
    r.gated.length === 0
      && r.unreachable.some((f) => f.nac_id === 'chat.send'
        && f.code === 'nac_id_declared_not_reachable' && f.severity === 'warn'),
    JSON.stringify(r.unreachable));
  check('and its hint now names the way out that 2.7.0 added',
    /undrivable_until/.test(r.unreachable.find((f) => f.nac_id === 'chat.send').hint));
}

/* ==================================================================
   3. A gate that does not hold up is an ERROR. Three shapes.
   ================================================================== */
{
  const h = page();
  registerPair(h, 'ui.nonexistent');
  const r = h.NAC.validate_global({ probe: true });
  const f = r.unreachable.find((x) => x.nac_id === 'chat.send');
  check('a gate no manifest declares is an error, not a warn',
    f && f.code === 'nac_id_undrivable_gate_unusable' && f.severity === 'error'
      && f.gate_problem === 'gate_not_declared', JSON.stringify(f));
  check('and it is NOT filed as gated',
    r.gated.length === 0, JSON.stringify(r.gated));
}
{
  /* Declared, but not in the DOM. */
  const h = page();
  registerPair(h, 'chat.ghost', { extraGhost: true });
  const r = h.NAC.validate_global({ probe: true });
  const f = r.unreachable.find((x) => x.nac_id === 'chat.send');
  check('a gate that is declared but not mounted is an error',
    f && f.code === 'nac_id_undrivable_gate_unusable'
      && f.gate_problem === 'gate_not_mounted', JSON.stringify(f));
}
{
  /* Mounted, declared, and itself hidden: the recursive case, which is
     the one a real page produces when a panel gates a panel. */
  const h = page({ hideGate: true });
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  const f = r.unreachable.find((x) => x.nac_id === 'chat.send');
  check('a gate that is itself unreachable is an error',
    f && f.code === 'nac_id_undrivable_gate_unusable'
      && f.gate_problem === 'gate_not_reachable', JSON.stringify(f));
}

{
  /* Mounted TWICE: find() picks by document order, so "operate the
     gate" does not name one thing. A separate value from not_mounted
     because it is a separate fix. */
  const h = page({ twinGate: true });
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  const f = r.unreachable.find((x) => x.nac_id === 'chat.send');
  check('a gate whose id is on two nodes is an error of its own kind',
    f && f.code === 'nac_id_undrivable_gate_unusable'
      && f.gate_problem === 'gate_ambiguous', JSON.stringify(f));
  check('and the ambiguity of the gate itself is still reported separately',
    r.ambiguous.some((x) => x.nac_id === 'ui.chat.toggle'),
    JSON.stringify(r.ambiguous.map((x) => x.nac_id)));
}

/* ==================================================================
   3b. The asymmetry this suite found, and the sentence it restores.

   Section 10.1 publishes the `unreachable` bucket as "exactly what
   NAC.click() refuses with NacError('hidden')". Until 2.7.0 that was
   false for the commonest shape of all: the two checks in click() read
   the element ITSELF (its own aria-hidden, its own zero-size rect)
   while the probe reads closest('[aria-hidden="true"]'), inert and the
   computed style. So a button inside a hidden PANEL was called
   unreachable by the validator and clicked by the verb -- and because
   the host handler never runs in a closed panel, the agent waited out
   the five-second completion timeout for a click nobody could see.
   ================================================================== */
{
  const h = page();
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  const probeSays = r.gated.concat(r.unreachable).some((f) => f.nac_id === 'chat.send');
  let verbSays = false;
  try { await h.NAC.click('chat.send'); } catch (e) { verbSays = e.code === 'hidden'; }
  check('what the probe calls undrivable, the verb refuses -- same definition',
    probeSays && verbSays, 'probe=' + probeSays + ' verb=' + verbSays);
}
{
  /* And the red: a runtime where click() reads only the element, which
     is what every version through 2.6 did. */
  const h = page({
    mutate: (src) => src.replace(
      'var hiddenByAncestor = _probeUnreachable(el);',
      'var hiddenByAncestor = null;'),
  });
  registerPair(h, 'ui.chat.toggle');
  let code = null;
  try { await h.NAC.click('chat.send'); } catch (e) { code = e.code; }
  red('a runtime that only looks at the element itself fires into the closed panel',
    code === 'timeout', String(code));
}

/* ==================================================================
   4. The reds. Each one plants the real regression in the runtime.
   ================================================================== */

/* R1. The field is ignored -- which is the state of every version
       before 2.7.0. The gated element goes back to being a finding. */
{
  const h = page({
    mutate: (src) => src.replace(
      'return e.undrivable_until ? String(e.undrivable_until) : null;',
      'return null;'),
  });
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  red('a runtime that ignores the field reports the finding again',
    r.gated.length === 0
      && r.unreachable.some((f) => f.code === 'nac_id_declared_not_reachable'),
    JSON.stringify({ gated: r.gated.length, unreachable: r.unreachable.length }));
  let err = null;
  try { await h.NAC.click('chat.send'); } catch (e) { err = e; }
  red('and its rejection has no gate to offer',
    err && err.code === 'hidden' && err.gate === undefined,
    err ? String(err.gate) : 'no error');
}

/* R2. The loophole: the field makes click() stop refusing. This is the
       mutation that would turn an honest declaration into silent
       damage, so it is the one that matters most. */
{
  const h = page({
    mutate: (src) => src.replace(
      'if (hiddenByAria || hiddenByLayout || hiddenByAncestor) {',
      'if ((hiddenByAria || hiddenByLayout || hiddenByAncestor) && !_resolveGate(nac_id)) {'),
  });
  registerPair(h, 'ui.chat.toggle');
  let err = null;
  try { await h.NAC.click('chat.send'); } catch (e) { err = e; }
  /* The mutant does not click successfully -- nothing is listening in a
     closed panel -- so the thing to assert is that the REFUSAL is gone:
     the agent no longer gets 'hidden' and a reason, it gets the
     five-second silence the field exists to replace. */
  red('a runtime that lets the declaration unlock a hidden click is caught',
    err === null || err.code !== 'hidden',
    'the mutant still refused with ' + (err && err.code) + ', so this lock proves nothing');
}

/* R3. The gate is trusted without being checked: a gate nobody
       declares stops being an error. */
{
  const h = page({
    mutate: (src) => src.replace(
      "const gateBad = !gate ? null",
      "const gateBad = true ? null"),
  });
  registerPair(h, 'ui.nonexistent');
  const r = h.NAC.validate_global({ probe: true });
  red('a runtime that trusts an undeclared gate is caught',
    r.gated.some((f) => f.gate === 'ui.nonexistent')
      && !r.unreachable.some((f) => f.code === 'nac_id_undrivable_gate_unusable'),
    JSON.stringify({ gated: r.gated, unreachable: r.unreachable }));
}

/* R3b. An ambiguous gate trusted: the id is on two nodes, so "operate
        the gate" does not name one thing, and a runtime that shrugs at
        that promises a way in it cannot point at. */
{
  const h = page({
    twinGate: true,
    mutate: (src) => src.replace(
      "                  : (gateNodes.length >= 2 ? 'gate_ambiguous'",
      "                  : (false ? 'gate_ambiguous'"),
  });
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  red('a runtime that trusts a gate sitting on two nodes is caught',
    !r.unreachable.some((f) => f.gate_problem === 'gate_ambiguous'),
    JSON.stringify(r.unreachable.concat(r.gated)));
}

/* R4. gated counted as a finding: the mutation that would make the
       honest declaration cost the conformance level anyway. */
{
  const h = page({
    mutate: (src) => src.replace(
      'out.ok = !out.duplicates.length && !out.ambiguous.length;',
      'out.ok = !out.duplicates.length && !out.ambiguous.length && !out.gated.length;'),
  });
  registerPair(h, 'ui.chat.toggle');
  const r = h.NAC.validate_global({ probe: true });
  red('a runtime that counts a gated element against the report is caught',
    r.ok === false, 'ok=' + r.ok);
}

console.log('');
if (failures.length) {
  console.error('undrivable-gate: FAILED -- ' + failures.length + ' of '
    + (passed + failures.length));
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('undrivable-gate: ' + passed + ' passed, 0 failed');
