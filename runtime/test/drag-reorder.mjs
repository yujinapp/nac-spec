/**
 * drag-reorder.mjs -- drag_drop() and reorder(), which between them
 * had almost no coverage in the battery.
 *
 * WHY IT EXISTS. TF-D08 measured it: `reorder` appeared in zero suites
 * and `drag_drop` only in two of the five that nothing executed. So
 * the four drag defects of the list lived on the runtime's least
 * protected path, which is not a coincidence -- it is the reason they
 * survived.
 *
 * The four, each with its own section below:
 *
 *   TF-A01  the runtime DELETED an element out of the host document,
 *           on a CSS class convention from this repository's demo.
 *   TF-A02  80 ms of the demo's UX, charged to every adopter, with no
 *           way to switch it off.
 *   TF-A06  reorder() clamped the index in silence AND reported the
 *           clamped value, so "moved where you asked" and "moved as
 *           far as it would go" were the same answer.
 *   TF-A07  three bounds with two different limits in one family, and
 *           not a line saying why.
 *
 * It runs on runtime/test/lib/dom-harness.mjs, which exists because
 * none of the eighteen hand-rolled harnesses had nextSibling or a
 * document that really holds nodes -- so these two verbs could not be
 * driven at all. That was the structural half of TF-D11.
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

/* A board: a left list with three draggables, a right list with a
   placeholder. The exact shape of this repository's own demo, which is
   the page the deleted-element defect came from. */
function board(opts) {
  const o = opts || {};
  const rightAttrs = {
    'data-nac-id': 'board.right',
    'data-nac-role': 'drop-target',
    'data-nac-state': 'idle',
  };
  if (o.declarePlaceholder) rightAttrs['data-nac-drop-placeholder'] = '.ne-drag-empty';
  if (o.accept) rightAttrs['data-nac-drag-accept'] = o.accept;

  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'board', 'data-nac-role': 'plugin', 'data-nac-plugin': 'board' }, [
      el('ul', { 'data-nac-id': 'board.left', 'data-nac-role': 'drop-target', 'data-nac-state': 'idle' }, [
        el('li', { 'data-nac-id': 'board.alpha', 'data-nac-role': 'draggable', 'data-nac-state': 'idle', text: 'Alpha' }),
        el('li', { 'data-nac-id': 'board.beta', 'data-nac-role': 'draggable', 'data-nac-state': 'idle', text: 'Beta' }),
        el('li', { 'data-nac-id': 'board.gamma', 'data-nac-role': 'draggable', 'data-nac-state': 'idle', text: 'Gamma' }),
      ]),
      el('ul', rightAttrs, [
        /* The host's own element, carrying the class this repository's
           demo uses. In the defect, the runtime deleted it. */
        el('li', { 'data-nac-id': 'board.hint', class: 'ne-drag-empty', text: 'drop here' }),
      ]),
    ])],
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

/* ==================================================================
   TF-A01 -- the runtime does not delete host DOM it was not asked to.
   ================================================================== */
{
  const h = board({ declarePlaceholder: false });
  const before = h.orderOf('board.right');
  await h.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  const after = h.orderOf('board.right');

  check('TF-A01: the host element carrying .ne-drag-empty survives a drop',
    after.indexOf('board.hint') >= 0,
    'before=' + JSON.stringify(before) + ' after=' + JSON.stringify(after));
  check('TF-A01: and it is still attached to the document, not merely in the array',
    h.byId('board.hint') !== null && h.byId('board.hint').parentNode !== null);
  check('TF-A01: the drop itself still happened',
    after.indexOf('board.alpha') >= 0, JSON.stringify(after));

  /* And the host that DOES ask for it gets it. A default of
     "remove nothing" would be useless if the opt-in did not work. */
  const h2 = board({ declarePlaceholder: true });
  await h2.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  const after2 = h2.orderOf('board.right');
  check('TF-A01: a target declaring data-nac-drop-placeholder DOES get it removed',
    after2.indexOf('board.hint') < 0 && after2.indexOf('board.alpha') >= 0,
    JSON.stringify(after2));

  /* The tree-wide default, for a host that wants it everywhere. */
  const h3 = board({ declarePlaceholder: false });
  h3.NAC.drop_placeholder_selector = '.ne-drag-empty';
  await h3.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  check('TF-A01: NAC.drop_placeholder_selector works as the tree-wide default',
    h3.orderOf('board.right').indexOf('board.hint') < 0,
    JSON.stringify(h3.orderOf('board.right')));

  /* The blast radius: the selector is queried inside the TARGET, so a
     host cannot be made to delete something elsewhere on its page. */
  const h4 = board({ declarePlaceholder: false });
  h4.byId('board.left').setAttribute('data-nac-drop-placeholder', '.ne-drag-empty');
  await h4.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  check('TF-A01: a placeholder declared on another element is not honoured',
    h4.byId('board.hint') !== null);
}

/* ==================================================================
   TF-A02 -- the settle delay belongs to the host.
   ================================================================== */
{
  const h = board({ declarePlaceholder: true });
  const t0 = Date.now();
  await h.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  const fast = Date.now() - t0;
  check('TF-A02: settle_ms: 0 is honoured, not replaced by the default',
    fast < 60, fast + 'ms -- a `|| 80` would turn 0 back into 80, which is the usual way this option ends up not working');

  const h2 = board({ declarePlaceholder: true });
  h2.NAC.drag_settle_ms = 0;
  const t1 = Date.now();
  await h2.NAC.drag_drop('board.alpha', 'board.right');
  check('TF-A02: NAC.drag_settle_ms is honoured as the per-host default',
    Date.now() - t1 < 60, (Date.now() - t1) + 'ms');

  /* The default has NOT moved, on purpose: an adopter who liked the
     focus pulse keeps it without asking. */
  check('TF-A02: the default is still the historical 80ms',
    board({}).NAC.drag_settle_ms === 80, String(board({}).NAC.drag_settle_ms));

  const h3 = board({ declarePlaceholder: true });
  const t2 = Date.now();
  await h3.NAC.drag_drop('board.alpha', 'board.right');
  const slow = Date.now() - t2;
  check('TF-A02: and with nothing set, the drop really does wait for it',
    slow >= 70, slow + 'ms');
}

/* ==================================================================
   TF-A06 -- a clamped index says so.
   ================================================================== */
{
  const h = board({});
  const exact = await h.NAC.reorder('board.left', 'board.gamma', 0);
  check('TF-A06: an in-range reorder reports bounded: false',
    exact.ok === true && exact.bounded === false
      && exact.to_index === 0 && exact.requested_index === 0,
    JSON.stringify(exact));
  check('TF-A06: and it really moved the item',
    h.orderOf('board.left')[0] === 'board.gamma', JSON.stringify(h.orderOf('board.left')));

  const h2 = board({});
  const clamped = await h2.NAC.reorder('board.left', 'board.alpha', 99);
  check('TF-A06: an out-of-range reorder reports bounded: true',
    clamped.bounded === true, JSON.stringify(clamped));
  check('TF-A06: it reports what was ASKED as well as where it landed',
    clamped.requested_index === 99 && clamped.to_index === 2,
    JSON.stringify(clamped));
  check('TF-A06: the promise carries the indices at all -- it used to resolve bare { ok: true }',
    typeof clamped.from_index === 'number' && typeof clamped.to_index === 'number',
    JSON.stringify(clamped));
  check('TF-A06: and the two answers are now distinguishable',
    exact.bounded !== clamped.bounded,
    'this is the whole finding: "moved where you asked" and "moved as far as it would go" were the same reply');

  /* The event too, since an agent may be listening rather than
     awaiting. */
  const ev = h2.eventsOfType('nac:list:reordered').pop();
  check('TF-A06: nac:list:reordered carries requested_index and bounded',
    ev && ev.detail.requested_index === 99 && ev.detail.bounded === true,
    JSON.stringify(ev && ev.detail));
  check('TF-A06: and to_index still means what it meant -- the fields are additive',
    ev && ev.detail.to_index === 2, JSON.stringify(ev && ev.detail));

  /* A negative index is clamped at the other end, and says so. */
  const h3 = board({});
  const low = await h3.NAC.reorder('board.left', 'board.gamma', -5);
  check('TF-A06: a negative index is clamped to 0 and reported as bounded',
    low.to_index === 0 && low.requested_index === -5 && low.bounded === true,
    JSON.stringify(low));
}

/* ==================================================================
   TF-A07 -- the two limits, and the reason, asserted as behaviour.

   The claim is not "the numbers differ" but WHY: a move within n items
   has n slots, an insert into n has n + 1. If someone ever "fixes" the
   asymmetry by making them agree, one of these two goes red.
   ================================================================== */
{
  /* reorder: a list of 3 has slots 0..2. Asking for 3 lands on 2. */
  const h = board({});
  const r = await h.NAC.reorder('board.left', 'board.alpha', 3);
  check('TF-A07: reorder bounds to n-1 -- a move within 3 items has 3 slots',
    r.to_index === 2 && r.bounded === true, JSON.stringify(r));

  /* drag_drop: inserting into a list of 3 has slots 0..3. Index 3 is
     VALID -- after the last -- and must not be reported as clamped by
     landing somewhere else. */
  const h2 = board({ declarePlaceholder: true });
  await h2.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  await h2.NAC.drag_drop('board.beta', 'board.right', { settle_ms: 0 });
  await h2.NAC.drag_drop('board.gamma', 'board.right', { to_index: 3, settle_ms: 0 });
  const order = h2.orderOf('board.right');
  check('TF-A07: drag_drop bounds to n -- inserting into 2 items, index 2 is the end',
    order[order.length - 1] === 'board.gamma', JSON.stringify(order));

  /* And index 0 of an insert is the front, which is the other end of
     the same claim. */
  const h3 = board({ declarePlaceholder: true });
  await h3.NAC.drag_drop('board.alpha', 'board.right', { settle_ms: 0 });
  await h3.NAC.drag_drop('board.beta', 'board.right', { to_index: 0, settle_ms: 0 });
  check('TF-A07: and index 0 of an insert lands at the front',
    h3.orderOf('board.right')[0] === 'board.beta',
    JSON.stringify(h3.orderOf('board.right')));

  /* The third site, step_to: selects one of n existing steps, so n
     slots like reorder. Asserted here because the reason is shared --
     the three bounds are one decision. */
  /* role="stepper" on the container, which is what _stepperRoot looks
     for. Worth noticing in passing: `stepper` is NOT one of the twenty
     roles SPEC.md section 1 declares, and the runtime requires it --
     the same family as the 83-events-against-16-declared gap, which is
     the protocol growth front and out of this task force's scope. */
  const h4 = loadRuntime({
    tree: [el('ol', { 'data-nac-id': 'wiz', 'data-nac-role': 'stepper' }, [
      el('li', { 'data-nac-id': 'wiz.1', 'data-nac-role': 'step', 'data-nac-state': 'current' }),
      el('li', { 'data-nac-id': 'wiz.2', 'data-nac-role': 'step', 'data-nac-state': 'pending' }),
      el('li', { 'data-nac-id': 'wiz.3', 'data-nac-role': 'step', 'data-nac-state': 'pending' }),
    ])],
  });
  const st = h4.NAC.step_to('wiz', 99);
  check('TF-A07: step_to bounds to n-1 -- selecting one of 3 steps has 3 slots',
    st.current === 2 && st.total === 3, JSON.stringify(st));
}

/* ==================================================================
   The reason is WRITTEN, at all three sites. The defect was not the
   numbers -- those were right -- it was that a reader comparing them
   could not tell a deliberate asymmetry from a copy-paste slip.
   ================================================================== */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'nac.js'), 'utf8');
  const sites = [
    ['reorder', /Bounded to siblings\.length - 1, NOT siblings\.length/],
    ['drag_drop', /Bounded to siblings\.length, NOT siblings\.length - 1/],
    ['step_to', /n slots for n steps/],
  ];
  for (const [where, rx] of sites) {
    check('TF-A07: the bound in ' + where + ' says why it differs', rx.test(src));
  }
}

console.log('');
if (failures === 0) console.log('DRAG-REORDER PASS');
else console.error('DRAG-REORDER FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
