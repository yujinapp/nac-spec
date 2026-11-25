/**
 * visibility-editor.mjs -- the one definition of "visible", and the
 * editor control that used to POST the user's text uninvited.
 *
 *   TF-A12  there were TWO definitions of visible in one runtime, both
 *           published, and they disagreed on opacity and on
 *           aria-hidden. One of them also reached
 *           ownerDocument.defaultView with no guard, so in an
 *           environment without one it threw and the other did not.
 *   TF-A11  the editor's "fix my grammar" control POSTed the entire
 *           contents of the textarea to a path no host had declared,
 *           and the only way to change it lived in another file.
 *
 * The visibility half is driven through BOTH consumers on purpose: the
 * agent-facing snapshot and the optimistic-concurrency hash. Asserting
 * one of them would have left the disagreement exactly where it was.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el } from './lib/dom-harness.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

/* A page with one element per condition that makes something
   imperceptible, plus a plain one as the control. */
function page() {
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'v', 'data-nac-role': 'plugin', 'data-nac-plugin': 'v' }, [
      el('div', { 'data-nac-id': 'v.plain', 'data-nac-role': 'action' }),
      el('div', { 'data-nac-id': 'v.faded', 'data-nac-role': 'action', hidden: true }),
      el('div', { 'data-nac-id': 'v.aria', 'data-nac-role': 'action', 'aria-hidden': 'true' }),
    ])],
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

function visibleOf(h, id) {
  for (const p of h.NAC.describe().plugins) {
    for (const e of (p.elements || [])) if (e.nac_id === id) return e.visible;
  }
  return undefined;
}

/* ==================================================================
   TF-A12 -- the agent-facing answer.
   ================================================================== */
{
  const h = page();
  check('TF-A12: a plain element is visible', visibleOf(h, 'v.plain') === true,
    String(visibleOf(h, 'v.plain')));
  check('TF-A12: opacity 0 is not visible', visibleOf(h, 'v.faded') === false,
    String(visibleOf(h, 'v.faded')));
  /* This is the one that CHANGED: aria-hidden used to be visible to
     the agent, because the agent-facing definition did not look at
     it. An element explicitly removed from the accessibility tree is
     not something an agent may act on. */
  check('TF-A12: aria-hidden="true" is not visible to the agent either',
    visibleOf(h, 'v.aria') === false, String(visibleOf(h, 'v.aria')));
}

/* ==================================================================
   TF-A12 -- the hash answer, which must now be the SAME answer.

   The hash is read through element_state_hash, which is what the
   optimistic-concurrency gate compares. If opacity stops mattering to
   one of the two consumers again, these go red.
   ================================================================== */
{
  /* Changing a condition that affects visibility must move the hash.
     That is the property the hash exists for, and the property that
     proves the hash is using the same predicate. */
  for (const [label, mutateEl] of [
    ['opacity', (node) => { node._hidden = true; }],
    ['aria-hidden', (node) => { node.setAttribute('aria-hidden', 'true'); }],
  ]) {
    const h = page();
    h.NAC.register({
      plugin_slug: 'v',
      elements: [{ id: 'v.plain', role: 'action' }],
    });
    const before = h.NAC.describe().plugins
      .flatMap((p) => p.elements || [])
      .find((e) => e.nac_id === 'v.plain');
    mutateEl(h.byId('v.plain'));
    const after = h.NAC.describe().plugins
      .flatMap((p) => p.elements || [])
      .find((e) => e.nac_id === 'v.plain');
    check('TF-A12: the state hash moves when ' + label + ' changes',
      before && after && before.element_state_hash !== after.element_state_hash,
      'before=' + (before && before.element_state_hash)
      + ' after=' + (after && after.element_state_hash));
    check('TF-A12: and the agent-facing visible agrees with it for ' + label,
      after && after.visible === false, String(after && after.visible));
  }
}

/* ==================================================================
   TF-A12 -- one predicate, asserted on the source.

   Behaviour alone cannot show that the two consumers share an
   implementation rather than happening to agree on these fixtures,
   and "they happen to agree today" is what the defect was.
   ================================================================== */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'nac.js'), 'utf8');
  check('TF-A12: there is a single _isPerceivable predicate',
    /function _isPerceivable\(el\)/.test(src));
  check('TF-A12: the agent-facing _isVisible delegates to it',
    /function _isVisible\(el\) \{\s*return _isPerceivable\(el\);\s*\}/.test(src));
  check('TF-A12: the hash-facing one delegates to it too',
    /function _hashIsEffectivelyVisible\(el\) \{\s*return _isPerceivable\(el\);\s*\}/.test(src));
  /* The unguarded reach that threw in an environment with no view. */
  check('TF-A12: nothing reaches defaultView.getComputedStyle unguarded',
    !/ownerDocument\.defaultView\.getComputedStyle/.test(src),
    'the old _isVisible did exactly this, so a document with no view threw in one consumer and not the other');
}

/* ==================================================================
   TF-A12 -- and in an environment with NO defaultView, neither throws.
   ================================================================== */
{
  const h = page();
  h.document.defaultView = undefined;
  delete h.window.getComputedStyle;
  let threw = null;
  let vis;
  try { vis = visibleOf(h, 'v.plain'); } catch (e) { threw = e.message; }
  check('TF-A12: with no defaultView and no global getComputedStyle, reading state does not throw',
    threw === null, String(threw));
  check('TF-A12: and an element nobody can measure is reported as present, not vanished',
    vis === true, String(vis));
}

/* ==================================================================
   TF-A11 -- the editor sends nothing until the host says where.
   ================================================================== */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'nac.js'), 'utf8');

  /* The export exists and is null, which is the whole fix: off until
     declared, and declarable on the runtime's own export so loading
     js/nac.js alone is enough. */
  const h = page();
  check('TF-A11: NAC.editor_ai_endpoint exists',
    'editor_ai_endpoint' in h.NAC, Object.keys(h.NAC).length + ' keys');
  check('TF-A11: and it defaults to null -- the feature is off',
    h.NAC.editor_ai_endpoint === null, String(h.NAC.editor_ai_endpoint));

  /* The hard-coded default is gone from the code path. It survives
     only inside the comment that records why it was removed, so the
     assertion is about the expression, not about the string. */
  const call = /const endpoint = \(global\.NAC && global\.NAC\.editor_ai_endpoint\)[\s\S]{0,160}?\|\| null;/
    .exec(src);
  check('TF-A11: the endpoint is read from the export, the chat client, or nothing',
    !!call, 'the resolution chain was not found in the expected shape');
  check('TF-A11: there is no hard-coded fallback path in the resolution',
    !!call && call[0].indexOf('/crm/') < 0, call ? call[0] : '');

  /* And it refuses before doing anything when nothing is configured.
     Asserted on the source because the editor control is built inside
     a DOM flow this harness does not stand up; the guard returning
     BEFORE the fetch is the property that matters. */
  const guard = /if \(!endpoint\) \{[\s\S]{0,400}?return;\s*\}/.exec(src);
  check('TF-A11: a missing endpoint returns before any fetch',
    !!guard, 'no early return found');
  check('TF-A11: and it says what to set, rather than failing silently',
    !!guard && /editor_ai_endpoint/.test(guard[0]) && /Nothing was sent/.test(guard[0]),
    guard ? guard[0].slice(0, 200) : '');
  check('TF-A11: the action is still acknowledged, so an agent is not left waiting',
    !!guard && /_emitAck/.test(guard[0]), guard ? guard[0].slice(0, 200) : '');

  /* The fetch is downstream of the guard: if that order ever flips,
     the feature sends first and refuses after. */
  const guardAt = src.indexOf('if (!endpoint) {');
  const fetchAt = src.indexOf('const resp = await fetch(endpoint, {');
  check('TF-A11: the guard comes before the fetch in the source',
    guardAt > 0 && fetchAt > guardAt, 'guard@' + guardAt + ' fetch@' + fetchAt);
}

console.log('');
if (failures === 0) console.log('VISIBILITY-EDITOR PASS');
else console.error('VISIBILITY-EDITOR FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
