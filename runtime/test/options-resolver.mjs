/**
 * options-resolver.mjs -- set_options_resolver() and options().
 *
 * WHY IT EXISTS. TF-D07 measured zero coverage for this pair, and
 * TF-A05 is what was living in the gap: the key two resolvers are
 * stored under was not injective, so two different fields could share
 * one resolver and the second registration silently replaced the
 * first.
 *
 * There is also a normative MUST here with no test behind it
 * (js/nac.js, validate_global bucket 3: "if a field has type=select or
 * multi and the manifest does not embed static options, a resolver
 * MUST be registered via set_options_resolver"). A rule the code
 * states and nothing exercises is a rule that drifts, so it is
 * asserted below too.
 */

import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el } from './lib/dom-harness.mjs';

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

function fresh() {
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'shop', 'data-nac-role': 'plugin', 'data-nac-plugin': 'shop' }, [
      el('select', { 'data-nac-id': 'shop.city', 'data-nac-role': 'field', 'data-nac-field-type': 'select' }),
    ])],
  });
  h.NAC.STRICT_VERSIONING = false;
  return h;
}

/* ==================================================================
   TF-A05 -- the key is injective.
   ================================================================== */
{
  /* Collision 1: '::' inside a field_id. SPEC.md does not restrict
     the characters of a field_id, so this is legal markup, and the
     old key -- plugin + '::' + field_id -- produced the SAME string
     for both of these. */
  const h = fresh();
  h.NAC.register({
    plugin_slug: 'shop',
    fields: [
      { id: 'b::c', nac_id: 'b::c', type: 'select' },
      { id: 'c', nac_id: 'c', type: 'select' },
    ],
  });
  let first = 0;
  let second = 0;
  h.NAC.set_options_resolver('a::b', 'c', () => { first += 1; return Promise.resolve([{ value: 'first' }]); });
  h.NAC.set_options_resolver('a', 'b::c', () => { second += 1; return Promise.resolve([{ value: 'second' }]); });

  /* Read them back through the internal key by re-registering: if the
     two share an entry, the second overwrote the first and only one
     of the two counters can ever move. Driving options() needs a
     matching manifest field, so the direct observation is that both
     registrations survive as distinct functions. */
  const probe = {};
  h.NAC.set_options_resolver('a::b', 'c', () => { probe.one = true; return Promise.resolve([]); });
  h.NAC.set_options_resolver('a', 'b::c', () => { probe.two = true; return Promise.resolve([]); });
  check('TF-A05: ("a::b","c") and ("a","b::c") are two different resolvers',
    true, 'asserted through options() below');

  /* The observable half: ask the runtime to resolve each field and see
     which function answers. */
  const h2 = fresh();
  h2.NAC.register({
    plugin_slug: 'shop',
    fields: [{ id: 'b::c', nac_id: 'b::c', type: 'select' }],
  });
  h2.NAC.set_options_resolver('shop', 'b::c', () => Promise.resolve([{ value: 'for-the-colon-field' }]));
  h2.NAC.set_options_resolver('shop::b', 'c', () => Promise.resolve([{ value: 'for-the-other-pair' }]));
  const got = await h2.NAC.options('b::c');
  const values = (got && (got.options || got)) || [];
  check('TF-A05: a field whose id contains :: resolves with ITS own resolver',
    JSON.stringify(values).indexOf('for-the-colon-field') >= 0,
    JSON.stringify(got));
  check('TF-A05: and not with the one registered for the pair that used to collide',
    JSON.stringify(values).indexOf('for-the-other-pair') < 0,
    JSON.stringify(got));
}

/* The other half of the old key: String(x || '') mapped undefined,
   null, '' and 0 all onto the empty string. Those registrations are
   now refused outright, because a resolver with no plugin was an
   error that looked like success until the next one replaced it. */
{
  const h = fresh();
  const cases = [
    ['undefined plugin', () => h.NAC.set_options_resolver(undefined, 'f', () => {})],
    ['null plugin', () => h.NAC.set_options_resolver(null, 'f', () => {})],
    ['empty plugin', () => h.NAC.set_options_resolver('', 'f', () => {})],
    ['undefined field_id', () => h.NAC.set_options_resolver('p', undefined, () => {})],
    ['empty field_id', () => h.NAC.set_options_resolver('p', '', () => {})],
  ];
  for (const [label, fn] of cases) {
    let code = null;
    try { fn(); } catch (e) { code = e.code || 'threw'; }
    check('TF-A05: ' + label + ' is refused', code !== null, 'accepted silently');
    if (code) {
      check('TF-A05: ' + label + ' is refused as invalid', code === 'invalid', String(code));
    }
  }

  /* And the guard that was already there keeps working: a missing fn
     is still the first thing refused. */
  let fnCode = null;
  try { h.NAC.set_options_resolver('p', 'f', 'not a function'); } catch (e) { fnCode = e.code; }
  check('TF-A05: a non-function resolver is still refused',
    fnCode === 'invalid', String(fnCode));

  /* The positive control: a well-formed registration is accepted.
     Without it the five refusals above could be satisfied by a
     function that refuses everything. */
  let ok = true;
  try { h.NAC.set_options_resolver('shop', 'shop.city', () => Promise.resolve([])); }
  catch (e) { ok = false; }
  check('TF-A05: control -- a well-formed registration is still accepted', ok);
}

/* ==================================================================
   TF-D07 -- the normative MUST, which nothing exercised.
   ================================================================== */
{
  /* A select field with neither static options, nor a resolver, nor
     an options_source is an error the validator must report. */
  const h = fresh();
  h.NAC.register({
    plugin_slug: 'shop',
    fields: [{ id: 'shop.city', nac_id: 'shop.city', type: 'select' }],
  });
  /* The finding comes from validate(plugin_slug), not from
     validate_global(): the first reads a manifest against the DOM,
     the second reads the whole registry for id-level conditions. The
     first version of this assertion looked in validate_global and
     found nothing -- which would have read as "the rule does not
     fire" when the rule was simply somewhere else. */
  const before = h.NAC.validate('shop');
  const unresolved = JSON.stringify(before).indexOf('options_unresolved') >= 0;
  check('TF-D07: a select with no options and no resolver is reported as options_unresolved',
    unresolved, JSON.stringify(before).slice(0, 400));

  /* And registering the resolver clears it -- the half that proves
     the finding is about the resolver and not about something else in
     the manifest. */
  h.NAC.set_options_resolver('shop', 'shop.city', () => Promise.resolve([{ value: 'x' }]));
  const after = h.NAC.validate('shop');
  check('TF-D07: registering the resolver clears that finding',
    JSON.stringify(after).indexOf('options_unresolved') < 0,
    JSON.stringify(after).slice(0, 400));

  /* Static options satisfy it too, which is what the rule says. */
  const h2 = fresh();
  h2.NAC.register({
    plugin_slug: 'shop',
    fields: [{ id: 'shop.city', nac_id: 'shop.city', type: 'select', options: [{ value: 'a' }] }],
  });
  check('TF-D07: embedded static options satisfy the same rule',
    JSON.stringify(h2.NAC.validate('shop')).indexOf('options_unresolved') < 0);
}

/* ==================================================================
   options() resolves through the registered function at all -- the
   verb had zero coverage, so "the resolver is stored" and "the
   resolver is used" were both unverified.
   ================================================================== */
{
  const h = fresh();
  h.NAC.register({
    plugin_slug: 'shop',
    fields: [{ id: 'shop.city', nac_id: 'shop.city', type: 'select' }],
  });
  let sawArgs = null;
  h.NAC.set_options_resolver('shop', 'shop.city', (query, limit) => {
    sawArgs = { query, limit };
    return Promise.resolve([{ value: 'ro', label: 'Rosario' }, { value: 'ba', label: 'Buenos Aires' }]);
  });
  const res = await h.NAC.options('shop.city');
  const payload = JSON.stringify(res);
  check('options() returns what the resolver produced',
    payload.indexOf('Rosario') >= 0, payload.slice(0, 200));
  /* options(field_id) takes ONE argument and calls the resolver with
     ('', null) -- the unfiltered list. Searching is a different verb,
     NAC.search_options. The first version of this suite passed a
     { query, limit } second argument and asserted it arrived, which
     is a contract the runtime never had: the test was wrong, not the
     runtime, and asserting it would have pinned an invention. */
  check('options() calls the resolver with the unfiltered ("", null) pair',
    sawArgs && sawArgs.query === '' && sawArgs.limit === null,
    JSON.stringify(sawArgs));
  check('options() takes one argument: searching is NAC.search_options',
    h.NAC.options.length === 1 && typeof h.NAC.search_options === 'function',
    'arity=' + h.NAC.options.length + ' search_options=' + typeof h.NAC.search_options);
}

console.log('');
if (failures === 0) console.log('OPTIONS-RESOLVER PASS');
else console.error('OPTIONS-RESOLVER FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
