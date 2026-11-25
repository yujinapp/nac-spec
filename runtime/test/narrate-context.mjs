/**
 * narrate-context.mjs -- narrate() and context().
 *
 * WHY IT EXISTS. TF-D02: both verbs had ZERO coverage, and context()
 * could not be tested at all -- it reads document.activeElement and
 * not one of the eighteen harnesses had one. That is the whole of
 * TF-D11 in one sentence: the gap was structural, so no amount of
 * remembering would have closed it.
 *
 * Why narrate() matters more than its size suggests: the three
 * accessibility verbs all delegate to it, so a defect in its
 * precedence propagates to all three at once -- and the precedence is
 * written as a CONTRACT in js/nac.js (four tiers, in order), which
 * means a contract nothing exercised.
 *
 * The four tiers are asserted one at a time, each with the tiers above
 * it absent, because a resolution order can only be read by taking the
 * winner away and seeing who answers next.
 */

import { loadRuntime, el } from './lib/dom-harness.mjs';

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

/* ==================================================================
   narrate() -- the four-tier precedence, one tier at a time.
   ================================================================== */
{
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'p', 'data-nac-role': 'plugin', 'data-nac-plugin': 'p' }, [
      /* tier 1 wins over everything below it */
      el('button', { 'data-nac-id': 'p.all', 'data-nac-role': 'action',
        'aria-label': 'Aria', 'data-nac-label': 'Explicit' }, [el('span', { text: 'Visible' })]),
      /* tier 2: no aria-label, visible text present */
      el('button', { 'data-nac-id': 'p.text', 'data-nac-role': 'action',
        'data-nac-label': 'Explicit' }, [el('span', { text: 'Visible' })]),
      /* tier 3: no aria-label, no text */
      el('button', { 'data-nac-id': 'p.label', 'data-nac-role': 'action',
        'data-nac-label': 'Explicit' }),
      /* tier 4: nothing at all */
      el('button', { 'data-nac-id': 'p.bare', 'data-nac-role': 'action' }),
    ])],
  });

  check('narrate tier 1: aria-label wins',
    h.NAC.narrate('p', 'p.all') === 'Aria', JSON.stringify(h.NAC.narrate('p', 'p.all')));
  check('narrate tier 2: with no aria-label, the visible text',
    h.NAC.narrate('p', 'p.text') === 'Visible', JSON.stringify(h.NAC.narrate('p', 'p.text')));
  check('narrate tier 3: with no text either, data-nac-label',
    h.NAC.narrate('p', 'p.label') === 'Explicit', JSON.stringify(h.NAC.narrate('p', 'p.label')));
  check('narrate tier 4: with nothing, the nac_id itself',
    h.NAC.narrate('p', 'p.bare') === 'p.bare', JSON.stringify(h.NAC.narrate('p', 'p.bare')));

  /* The documented edge: a whitespace-only label collapses to the next
     tier rather than narrating a blank. A screen reader saying nothing
     is worse than it saying the id. */
  const h2 = loadRuntime({
    tree: [el('article', { 'data-nac-plugin': 'p' }, [
      el('button', { 'data-nac-id': 'p.ws', 'data-nac-role': 'action', 'aria-label': '   ',
        'data-nac-label': 'Explicit' }),
    ])],
  });
  check('narrate: a whitespace-only aria-label collapses to the next tier',
    h2.NAC.narrate('p', 'p.ws') === 'Explicit', JSON.stringify(h2.NAC.narrate('p', 'p.ws')));

  /* Nested nac-addressable subtrees are skipped: they have their own
     label, so borrowing their text would narrate the child. */
  const h3 = loadRuntime({
    tree: [el('article', { 'data-nac-plugin': 'p' }, [
      el('div', { 'data-nac-id': 'p.outer', 'data-nac-role': 'region' }, [
        el('span', { text: 'Outer ' }),
        el('button', { 'data-nac-id': 'p.inner', 'data-nac-role': 'action' }, [el('span', { text: 'Inner' })]),
      ]),
    ])],
  });
  check('narrate skips a nested addressable subtree instead of borrowing its text',
    h3.NAC.narrate('p', 'p.outer') === 'Outer',
    JSON.stringify(h3.NAC.narrate('p', 'p.outer')));
  check('and the nested element narrates itself',
    h3.NAC.narrate('p', 'p.inner') === 'Inner', JSON.stringify(h3.NAC.narrate('p', 'p.inner')));

  /* The refusals: a verb that answers something for an id that does
     not exist is worse than one that answers null. */
  check('narrate returns null for an id the page does not have',
    h.NAC.narrate('p', 'p.nope') === null, JSON.stringify(h.NAC.narrate('p', 'p.nope')));
  check('narrate returns null for a plugin the page does not have',
    h.NAC.narrate('nosuch', 'p.bare') === null, JSON.stringify(h.NAC.narrate('nosuch', 'p.bare')));
  check('narrate returns null for an empty nac_id',
    h.NAC.narrate('p', '') === null, JSON.stringify(h.NAC.narrate('p', '')));

  /* A plugin narrating ITS OWN id. Found by writing this suite: the
     scoped lookup used querySelector, which searches descendants, so a
     root carrying both data-nac-plugin and data-nac-id -- the usual
     shape -- could not narrate itself. context() labels its whole
     breadcrumb with narrate(), and the breadcrumb includes the root,
     so the FIRST entry of every breadcrumb came back as null. An
     assistive consumer reading it aloud started with nothing. */
  const h5 = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'self', 'data-nac-role': 'plugin',
      'data-nac-plugin': 'self', 'aria-label': 'The plugin itself' }, [
      el('button', { 'data-nac-id': 'self.go', 'data-nac-role': 'action', 'aria-label': 'Go' }),
    ])],
  });
  check('a plugin can narrate its OWN id when scoped to itself',
    h5.NAC.narrate('self', 'self') === 'The plugin itself',
    JSON.stringify(h5.NAC.narrate('self', 'self')));
  check('and a descendant still resolves as before',
    h5.NAC.narrate('self', 'self.go') === 'Go',
    JSON.stringify(h5.NAC.narrate('self', 'self.go')));
  check('an id that is neither the root nor a descendant is still null',
    h5.NAC.narrate('self', 'somewhere.else') === null,
    JSON.stringify(h5.NAC.narrate('self', 'somewhere.else')));

  /* Scoping: with no plugin given it searches globally, and with one
     given it must NOT reach outside that plugin. */
  const h4 = loadRuntime({
    tree: [
      el('article', { 'data-nac-plugin': 'one' }, [
        el('button', { 'data-nac-id': 'shared.id', 'data-nac-role': 'action', 'aria-label': 'In one' }),
      ]),
      el('article', { 'data-nac-plugin': 'two' }, [
        el('button', { 'data-nac-id': 'two.only', 'data-nac-role': 'action', 'aria-label': 'In two' }),
      ]),
    ],
  });
  check('narrate scoped to a plugin does not reach into another',
    h4.NAC.narrate('two', 'shared.id') === null,
    JSON.stringify(h4.NAC.narrate('two', 'shared.id')));
  check('and unscoped it finds it anywhere',
    h4.NAC.narrate(null, 'shared.id') === 'In one',
    JSON.stringify(h4.NAC.narrate(null, 'shared.id')));
}

/* ==================================================================
   context() -- the verb that could not be called before, because no
   harness had document.activeElement.
   ================================================================== */
{
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'form', 'data-nac-role': 'plugin', 'data-nac-plugin': 'form' }, [
      el('section', { 'data-nac-id': 'form.body', 'data-nac-role': 'section', 'aria-label': 'Body' }, [
        el('div', { 'data-nac-id': 'form.body.card', 'data-nac-role': 'region', 'aria-label': 'Card' }, [
          /* A plain wrapper with NO nac-id: it must not appear in the
             breadcrumb, which is what makes this a breadcrumb of
             ADDRESSABLE ancestors rather than of DOM ancestors. */
          el('div', { class: 'wrapper' }, [
            el('input', { 'data-nac-id': 'form.body.card.name', 'data-nac-role': 'field',
              'aria-label': 'Name' }),
          ]),
        ]),
      ]),
    ])],
  });

  /* Nothing focused: an empty breadcrumb, not a crash and not a
     guess. A browser points activeElement at the body. */
  check('context with nothing focused returns an empty breadcrumb',
    JSON.stringify(h.NAC.context('form')) === JSON.stringify({ breadcrumb: [] }),
    JSON.stringify(h.NAC.context('form')));

  h.byId('form.body.card.name').focus();
  const ctx = h.NAC.context('form');
  const ids = ctx.breadcrumb.map((b) => b.nac_id);
  check('context builds the breadcrumb from the focused element upwards',
    JSON.stringify(ids) === JSON.stringify(['form', 'form.body', 'form.body.card', 'form.body.card.name']),
    JSON.stringify(ids));
  check('context skips ancestors with no nac-id',
    ids.indexOf(undefined) < 0 && ids.length === 4, JSON.stringify(ids));
  check('and each entry carries the label narrate() would give it',
    ctx.breadcrumb.every((b) => typeof b.label === 'string' && b.label.length > 0)
      && ctx.breadcrumb[3].label === 'Name',
    JSON.stringify(ctx.breadcrumb));
  check('context delegates its labels to narrate -- the same resolution, not a second one',
    ctx.breadcrumb[1].label === h.NAC.narrate('form', 'form.body'),
    ctx.breadcrumb[1].label + ' vs ' + h.NAC.narrate('form', 'form.body'));

  /* Focus OUTSIDE the plugin: the breadcrumb is empty rather than
     reporting a path the plugin does not own. */
  const h2 = loadRuntime({
    tree: [
      el('article', { 'data-nac-id': 'a', 'data-nac-role': 'plugin', 'data-nac-plugin': 'a' }, [
        el('input', { 'data-nac-id': 'a.in', 'data-nac-role': 'field' }),
      ]),
      el('article', { 'data-nac-id': 'b', 'data-nac-role': 'plugin', 'data-nac-plugin': 'b' }, [
        el('input', { 'data-nac-id': 'b.in', 'data-nac-role': 'field' }),
      ]),
    ],
  });
  h2.byId('b.in').focus();
  check('context of a plugin that does not contain the focus is empty',
    h2.NAC.context('a').breadcrumb.length === 0,
    JSON.stringify(h2.NAC.context('a')));
  check('and the plugin that DOES contain it reports it',
    h2.NAC.context('b').breadcrumb.map((x) => x.nac_id).indexOf('b.in') >= 0,
    JSON.stringify(h2.NAC.context('b')));

  /* An unknown plugin is answered, not crashed into. */
  check('context of an unknown plugin returns an empty breadcrumb',
    JSON.stringify(h2.NAC.context('nosuch')) === JSON.stringify({ breadcrumb: [] }),
    JSON.stringify(h2.NAC.context('nosuch')));
}

console.log('');
if (failures === 0) console.log('NARRATE-CONTEXT PASS');
else console.error('NARRATE-CONTEXT FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
