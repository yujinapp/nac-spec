/**
 * i18n-catalog.mjs -- locale(), registerCatalog(), t(), setAutoRTL().
 *
 * WHY IT EXISTS. TF-D06 measured zero coverage for the whole language
 * mechanism of the runtime -- registerCatalog, setAutoRTL and t() did
 * not appear in a single suite -- and three of the list's defects live
 * in it. For contrast: label_i18n, the OTHER language mechanism,
 * appears in six suites. The one with no tests is the one that had the
 * defects, which is the shape of this whole exercise.
 *
 *   TF-A08  locale() warned about an unsupported code and then set it
 *           anyway, which left the runtime reporting a locale it
 *           cannot resolve and -- silently -- stopped RTL applying.
 *   TF-A09  registerCatalog replaced a key's WHOLE entry, so
 *           correcting one locale deleted the other nine, and the
 *           fallback chain hid it by returning Spanish.
 *   TF-A10  the fallback chain prefers Spanish over English, which is
 *           the normative text. That one is a DECISION, not a defect,
 *           and is settled in docs/DECISIONS.md -- the current
 *           behaviour is pinned here either way, because an
 *           undocumented order that nothing tests is how it changes by
 *           accident.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el } from './lib/dom-harness.mjs';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

function fresh() {
  return loadRuntime({ extensions: true, tree: [el('div', { 'data-nac-id': 'x', 'data-nac-role': 'region' })] });
}

/* ==================================================================
   TF-A08 -- an unsupported locale is refused, not warned about.
   ================================================================== */
{
  const h = fresh();
  const N = h.NAC;
  const before = N.locale();

  let code = null;
  try { N.locale('nl'); } catch (e) { code = e.message; }
  check('TF-A08: an unsupported locale is refused', code !== null, 'accepted silently');
  check('TF-A08: and the current locale did not move',
    N.locale() === before, N.locale() + ' (was ' + before + ')');
  check('TF-A08: the refusal names the supported set and the way to extend it',
    code && /supported/i.test(code) && /setSupportedLocales/.test(code),
    String(code).slice(0, 200));

  /* The escape hatch is not invented for this fix: setSupportedLocales
     has been in the file since 2.0, documented as "extend supported
     list". A host that wants an eleventh locale says so once. */
  N.setSupportedLocales(['en', 'nl']);
  N.locale('nl');
  check('TF-A08: after setSupportedLocales, the same call succeeds',
    N.locale() === 'nl', N.locale());

  /* The consequence that was silent, and the reason this matters more
     than a tidier error: an invalid code is not in the RTL list
     either, so a misspelled `ar` stopped flipping dir=rtl and the page
     rendered Arabic left to right. */
  const h2 = fresh();
  h2.NAC.locale('ar');
  check('TF-A08: a valid RTL locale sets dir=rtl',
    h2.document.documentElement.getAttribute('dir') === 'rtl',
    String(h2.document.documentElement.getAttribute('dir')));

  const h3 = fresh();
  let threw = false;
  try { h3.NAC.locale('arr'); } catch (e) { threw = true; }
  check('TF-A08: a misspelled RTL locale is refused instead of rendering LTR',
    threw && h3.document.documentElement.getAttribute('dir') !== 'rtl'
      && h3.NAC.locale() !== 'arr',
    'threw=' + threw + ' dir=' + h3.document.documentElement.getAttribute('dir')
      + ' locale=' + h3.NAC.locale());

  /* Consistency with its own siblings, which is the argument the fix
     rests on: these three already threw. */
  const h4 = fresh();
  for (const [label, fn] of [
    ['setSupportedLocales', () => h4.NAC.setSupportedLocales('not an array')],
    ['setRTLLocales', () => h4.NAC.setRTLLocales('not an array')],
  ]) {
    let t = false;
    try { fn(); } catch (e) { t = true; }
    check('TF-A08: ' + label + ' still throws on bad input (the sibling locale() now matches)', t);
  }
}

/* ==================================================================
   TF-A09 -- registerCatalog merges per locale.
   ================================================================== */
{
  const h = fresh();
  const N = h.NAC;
  N.setSupportedLocales(['es', 'en', 'pt', 'fr', 'it', 'de', 'ja', 'zh', 'hi', 'ar']);
  const ten = {
    es: 'Guardar', en: 'Save', pt: 'Salvar', fr: 'Sauver', it: 'Salva',
    de: 'Speichern', ja: 'Hozon', zh: 'Baocun', hi: 'Sahejna', ar: 'Hafz',
  };
  N.registerCatalog({ 'save.label': Object.assign({}, ten) });

  /* The exact shape of the defect: correct ONE locale. */
  N.registerCatalog({ 'save.label': { en: 'Store' } });

  const survivors = Object.keys(ten).filter((loc) => N.t('save.label', { locale: loc }) === ten[loc]);
  check('TF-A09: the nine locales not mentioned survive a one-locale re-register',
    survivors.length === 9, 'survived ' + survivors.length + ' of 9: ' + survivors.join(','));
  check('TF-A09: and the locale that WAS mentioned is updated',
    N.t('save.label', { locale: 'en' }) === 'Store',
    N.t('save.label', { locale: 'en' }));

  /* The symptom came out far from the cause -- in another language, on
     another screen -- because t() falls through to Spanish. So assert
     the thing a user would have SEEN: a French reader gets French,
     not Spanish. */
  check('TF-A09: a French reader still gets French, not the Spanish fallback',
    N.t('save.label', { locale: 'fr' }) === 'Sauver',
    N.t('save.label', { locale: 'fr' }));

  /* An overwrite is sometimes what the host means, so it is allowed --
     but it says so, because silence is what made this hard to find. */
  check('TF-A09: overwriting a value warns',
    h.warnings.some((w) => /overwriting save\.label\.en/.test(w)),
    JSON.stringify(h.warnings.slice(0, 3)));
  check('TF-A09: and re-registering an IDENTICAL value does not warn',
    (() => {
      const before = h.warnings.length;
      N.registerCatalog({ 'save.label': { en: 'Store' } });
      return h.warnings.length === before;
    })(), 'a no-op re-register should be quiet');

  /* The replace semantics still exist, explicitly. A default of
     "merge" would be no better than a default of "replace" if the
     other one became unreachable. */
  N.registerCatalog({ 'save.label': { en: 'Only' } }, { replace: true });
  check('TF-A09: { replace: true } restores the whole-entry replacement',
    N.t('save.label', { locale: 'es' }) !== 'Guardar'
      && N.t('save.label', { locale: 'en' }) === 'Only',
    'es=' + N.t('save.label', { locale: 'es' }) + ' en=' + N.t('save.label', { locale: 'en' }));

  /* And a brand new key still arrives whole. */
  const h2 = fresh();
  h2.NAC.registerCatalog({ 'new.key': { en: 'New', es: 'Nuevo' } });
  check('TF-A09: a key that did not exist is registered as given',
    h2.NAC.t('new.key', { locale: 'es' }) === 'Nuevo');

  /* registerCatalog still refuses what it always refused. */
  let bad = false;
  try { h2.NAC.registerCatalog('not an object'); } catch (e) { bad = true; }
  check('TF-A09: a non-object is still refused', bad);
}

/* ==================================================================
   TF-A10 -- the fallback chain, pinned as behaviour.

   This is a DECISION, not a defect: the chain prefers Spanish over
   English, and English is the normative text. Settled in
   docs/DECISIONS.md. What was unacceptable either way is that the
   order was written nowhere and tested nowhere, so it could change by
   accident and nobody would know which way was intended.
   ================================================================== */
{
  const h = fresh();
  const N = h.NAC;
  N.setSupportedLocales(['es', 'en', 'pt', 'fr']);
  N.registerCatalog({ 'k.both': { es: 'ES', en: 'EN' } });
  N.registerCatalog({ 'k.en': { en: 'EN' } });
  N.registerCatalog({ 'k.pt': { pt: 'PT' } });

  check('TF-A10: the requested locale wins when present',
    N.t('k.both', { locale: 'en' }) === 'EN');
  check('TF-A10: with the locale absent, Spanish is preferred over English',
    N.t('k.both', { locale: 'fr' }) === 'ES',
    N.t('k.both', { locale: 'fr' }) + ' -- this is the documented order, not an accident');
  check('TF-A10: with no Spanish, English is next',
    N.t('k.en', { locale: 'fr' }) === 'EN');
  check('TF-A10: with neither, the first available value is used',
    N.t('k.pt', { locale: 'fr' }) === 'PT');
  check('TF-A10: an unknown key returns the explicit fallback',
    N.t('k.missing', { locale: 'en', fallback: 'FB' }) === 'FB');
  check('TF-A10: and with no fallback, the key itself',
    N.t('k.missing', { locale: 'en' }) === 'k.missing');
}

/* ==================================================================
   TF-A10, the other half (2.7.0): the order is now NORMATIVE, so the
   lock has to be on both ends of it.

   Until 2.7.0 the chain was a behaviour with a test and no published
   rule, which is half a contract: a second implementation could pick
   another order and still claim conformance. SPEC.md section 4.3
   publishes it now, and this is the producer/consumer symmetry -- the
   sentence and the code, enforced against each other. A sentence that
   drifts from the resolver is worse than no sentence, because an
   adopter would have a published reason to be wrong.
   ================================================================== */
{
  const specPath = path.join(ROOT, 'SPEC.md');
  const spec = fs.readFileSync(specPath, 'utf8');
  const m = /the requested\s+locale, then `([a-z]{2})`, then `([a-z]{2})`, then the first locale the map\s+carries/.exec(spec);
  check('TF-A10: section 4.3 publishes the chain at all', !!m,
    'the normative sentence is missing -- the order would be folklore again');
  if (m) {
    check('TF-A10: and it publishes the order the runtime resolves (es before en)',
      m[1] === 'es' && m[2] === 'en', m[1] + ' then ' + m[2]);

    /* Drive the published order against the runtime, reading the two
       locale codes OUT OF THE SENTENCE rather than retyping them: if
       the sentence is edited, this test follows it and fails on the
       code instead of agreeing with the edit. */
    const h2 = fresh();
    const N2 = h2.NAC;
    N2.setSupportedLocales(['es', 'en', 'pt', 'fr']);
    const both = {};
    both[m[1]] = 'FIRST';
    both[m[2]] = 'SECOND';
    N2.registerCatalog({ 'k.chain': both });
    check('TF-A10: asked for an absent locale, the runtime answers with the first of the two the sentence names',
      N2.t('k.chain', { locale: 'fr' }) === 'FIRST',
      N2.t('k.chain', { locale: 'fr' }));
    const second = {};
    second[m[2]] = 'SECOND';
    N2.registerCatalog({ 'k.chain2': second });
    check('TF-A10: and with the first absent, with the second one',
      N2.t('k.chain2', { locale: 'fr' }) === 'SECOND',
      N2.t('k.chain2', { locale: 'fr' }));
  }
}

/* ==================================================================
   setAutoRTL -- also at zero coverage, and the switch a host uses to
   stop the runtime touching documentElement.
   ================================================================== */
{
  const h = fresh();
  h.NAC.setAutoRTL(false);
  h.NAC.locale('ar');
  check('setAutoRTL(false) stops the runtime writing dir on documentElement',
    h.document.documentElement.getAttribute('dir') !== 'rtl',
    String(h.document.documentElement.getAttribute('dir')));
  check('and the locale still changed',
    h.NAC.locale() === 'ar', h.NAC.locale());

  const h2 = fresh();
  h2.NAC.locale('ar');
  h2.NAC.locale('en');
  check('moving from an RTL locale to an LTR one clears dir',
    h2.document.documentElement.getAttribute('dir') !== 'rtl',
    String(h2.document.documentElement.getAttribute('dir')));

  /* The event, which is how a host reacts to the change. */
  const h3 = fresh();
  h3.NAC.locale('ar');
  const ev = h3.eventsOfType('nac:locale_changed').pop();
  check('nac:locale_changed carries the locale and the autoRTL state',
    ev && ev.detail.locale === 'ar' && ev.detail.autoRTL === true,
    JSON.stringify(ev && ev.detail));
}

console.log('');
if (failures === 0) console.log('I18N-CATALOG PASS');
else console.error('I18N-CATALOG FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
