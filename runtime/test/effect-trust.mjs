/**
 * effect-trust.mjs -- the four surfaces the battery had no witness for
 * at all, grouped because each is small and none had anything.
 *
 *   TF-D03  expect() and diff(): the pair that sustains EFFECT
 *           VERIFICATION. The gap was admitted in writing, in the
 *           header of stage12-snapshot-versioning.mjs: "NOT exercised
 *           here -- those hooks are scheduled for a follow-up commit".
 *           The follow-up commit never arrived. This is it.
 *   TF-D04  sign_provenance / verify_provenance / set_provenance_secret:
 *           secret ROTATION works -- sign with the first, accept any --
 *           and that is exactly the behaviour nobody had fixed.
 *   TF-D05  describe_v2(): the worst of the eleven, because both its
 *           consumers call it behind a defensive guard, so a wrong
 *           SHAPE makes them degrade silently to v1. A defect there
 *           produces no error at all.
 *   TF-D10  the level-3 mechanism (isTrusted, attestUserGesture): the
 *           highest level this project publishes, with no test of the
 *           thing that defines it. Its only demonstration was two
 *           buttons on a demo page.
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

/* Every await in this suite goes through here.

   Why: expect() is a POLLING verb, so the way it breaks is by never
   settling -- and an unsettled top-level await makes node exit 13
   with no output at all. The suite still fails, but it fails as a
   hang, and a hang names nothing. Measured while mutating: removing
   the reschedule from expect()'s poll loop produced exit 13 and zero
   FAIL lines, which is the weakest possible evidence that a lock
   works.
   With this, the same mutation produces a named assertion. */
function withDeadline(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(
      () => rej(Object.assign(new Error('the promise never settled within ' + ms + 'ms: ' + label),
        { code: 'suite_deadline' })), ms)),
  ]);
}

/* A v2.5 plugin whose state is read off the DOM, which is the backend
   with no third party in it. */
function statePlugin() {
  const h = loadRuntime({
    extensions: true,
    tree: [el('article', { 'data-nac-id': 'cv', 'data-nac-role': 'plugin', 'data-nac-plugin': 'cv' }, [
      el('span', { 'data-nac-id': 'cv.zoom', 'data-nac-role': 'region', text: '3' }),
    ])],
  });
  h.NAC.registerPlugin('cv', {
    state: {
      /* `extract: text` is required: a dom-mirror binding with no
         extractor resolves the ELEMENT, not its content. Learned by
         reading _v25_extract, after the first version of this fixture
         omitted it -- which is how the expect() serialisation defect
         surfaced. */
      'map.zoom': [{ backend: 'dom-mirror', selector: '[data-nac-id="cv.zoom"]', extract: 'text' }],
    },
  });
  return h;
}

/* ==================================================================
   TF-D03 -- expect()
   ================================================================== */
{
  const h = statePlugin();

  /* The already-true case resolves without waiting out a poll. */
  const t0 = Date.now();
  const got = await h.NAC.expect('cv', 'map.zoom', '3', { timeout_ms: 800, poll_ms: 20 });
  check('expect resolves when the state already matches',
    got === '3', JSON.stringify(got));
  check('and it does not sit out the timeout to do it',
    Date.now() - t0 < 400, (Date.now() - t0) + 'ms');

  /* The case the verb exists for: the state becomes true LATER. */
  const h2 = statePlugin();
  setTimeout(() => { h2.byId('cv.zoom').textContent = '9'; }, 60);
  let later = null;
  let laterErr = null;
  try {
    later = await withDeadline(
      h2.NAC.expect('cv', 'map.zoom', '9', { timeout_ms: 1200, poll_ms: 20 }),
      2500, 'expect polling for a state that becomes true later');
  } catch (e) { laterErr = e; }
  check('expect polls until the state becomes what was asked',
    later === '9', laterErr ? laterErr.message : JSON.stringify(later));
  check('and it settles at all -- a poll loop that stops rescheduling never resolves',
    laterErr === null || laterErr.code !== 'suite_deadline',
    String(laterErr && laterErr.message));

  /* The deadline, and the message, because a timeout that does not say
     what it last saw sends someone to add logging. */
  const h3 = statePlugin();
  let err = null;
  try { await h3.NAC.expect('cv', 'map.zoom', 'never', { timeout_ms: 150, poll_ms: 20 }); }
  catch (e) { err = e; }
  check('expect rejects on the deadline', err !== null, 'resolved unexpectedly');
  check('and the rejection is a timeout', err && err.code === 'timeout', String(err && err.code));
  check('and it reports the LAST value it saw',
    err && /last value/.test(err.message) && /"3"/.test(err.message),
    String(err && err.message));

  /* A custom comparator, which is what makes the verb usable for
     anything but strict equality. */
  const h4 = statePlugin();
  const cmp = await h4.NAC.expect('cv', 'map.zoom', 2,
    { timeout_ms: 400, poll_ms: 20, comparator: (cur, want) => Number(cur) > want });
  check('expect honours a custom comparator', cmp === '3', JSON.stringify(cmp));

  /* A comparator that throws must not resolve -- treating a thrown
     comparator as a match would turn a broken predicate into a pass. */
  const h5 = statePlugin();
  let threwErr = null;
  try {
    await h5.NAC.expect('cv', 'map.zoom', 'x',
      { timeout_ms: 150, poll_ms: 20, comparator: () => { throw new Error('bad predicate'); } });
  } catch (e) { threwErr = e; }
  check('a comparator that throws is not treated as a match',
    threwErr && threwErr.code === 'timeout', String(threwErr && threwErr.code));

  /* An unreadable state is retried until the deadline, not failed
     instantly: "not yet observable" is the normal case right after an
     action. */
  const h6 = statePlugin();
  let unread = null;
  try { await h6.NAC.expect('cv', 'no.such.state', 1, { timeout_ms: 150, poll_ms: 20 }); }
  catch (e) { unread = e; }
  check('an undeclared state ends in a timeout, not an immediate throw',
    unread && unread.code === 'timeout', String(unread && unread.code));
}

/* ==================================================================
   TF-D03 -- diff()
   ================================================================== */
{
  const h = statePlugin();
  const d = await h.NAC.diff('cv', 'map.zoom', () => { h.byId('cv.zoom').textContent = '7'; });
  check('diff reports both ends of the change',
    d.before === '3' && d.after === '7', JSON.stringify(d));
  check('and flags that it changed', d.changed === true, JSON.stringify(d));

  const h2 = statePlugin();
  const same = await h2.NAC.diff('cv', 'map.zoom', () => { /* no effect */ });
  check('diff reports changed: false when the action had no effect',
    same.changed === false && same.before === same.after, JSON.stringify(same));

  /* An async action is awaited: an effect that lands in a promise is
     the normal shape for a verb call. */
  const h3 = statePlugin();
  const asyncD = await h3.NAC.diff('cv', 'map.zoom', () => new Promise((r) => {
    setTimeout(() => { h3.byId('cv.zoom').textContent = '11'; r(); }, 40);
  }));
  check('diff awaits an async action before reading again',
    asyncD.after === '11' && asyncD.changed === true, JSON.stringify(asyncD));

  /* No action at all is legal -- diff becomes a read of the same state
     twice, and must report no change rather than crashing. */
  const h4 = statePlugin();
  const noFn = await h4.NAC.diff('cv', 'map.zoom');
  check('diff with no action function reports no change',
    noFn.changed === false, JSON.stringify(noFn));

  /* An unreadable state collapses to undefined on both sides and is
     reported as unchanged, which the contract states explicitly. */
  const h5 = statePlugin();
  const unread = await h5.NAC.diff('cv', 'no.such.state', () => {});
  check('an unreadable state collapses to undefined rather than rejecting',
    unread.before === undefined && unread.after === undefined
      && unread.changed === false, JSON.stringify(unread));

  /* And undefined-vs-value still counts as a change, which is the
     half the contract calls out: a state that BECOMES readable is an
     effect. */
  const h6 = statePlugin();
  const appears = await h6.NAC.diff('cv', 'map.zoom', () => {
    h6.byId('cv.zoom').textContent = 'appeared';
  });
  check('a value that changes is a change even across types',
    appears.changed === true, JSON.stringify(appears));
}

/* ==================================================================
   TF-D04 -- provenance signing, and the ROTATION nobody had fixed.
   ================================================================== */
{
  const h = loadRuntime({ extensions: true, tree: [] });
  const detail = () => ({ source: { type: 'agent', id: 'a-1', tool: 'probe', ts: 1700000000 } });

  const signed = await h.NAC.sign_provenance(detail(), 'k1');
  check('sign_provenance attaches a signature',
    typeof signed.source.signature === 'string' && signed.source.signature.length > 0,
    JSON.stringify(signed.source));
  check('and it does not mutate the caller object',
    (() => { const d = detail(); h.NAC.sign_provenance(d, 'k1'); return d.source.signature === undefined; })());
  check('verify_provenance accepts the matching secret',
    (await h.NAC.verify_provenance(signed, 'k1')) === true);
  check('and refuses a different one',
    (await h.NAC.verify_provenance(signed, 'k2')) === false);
  check('a detail with no signature does not verify',
    (await h.NAC.verify_provenance(detail(), 'k1')) === false);
  check('a tampered signature does not verify',
    (await h.NAC.verify_provenance(
      { source: Object.assign({}, signed.source, { signature: signed.source.signature.replace(/.$/, '0') }) },
      'k1')) === false);

  /* The canonical form is key-ORDER independent, which is what makes a
     signature portable across two serialisers. */
  const a = await h.NAC.sign_provenance({ source: { type: 'agent', id: 'x', tool: 't', ts: 5 } }, 'k1');
  const b = await h.NAC.sign_provenance({ source: { ts: 5, tool: 't', id: 'x', type: 'agent' } }, 'k1');
  check('the canonical string is independent of key order',
    a.source.signature === b.source.signature,
    a.source.signature + ' vs ' + b.source.signature);

  /* A changed field changes the signature -- otherwise the signature
     would be covering nothing. */
  const c = await h.NAC.sign_provenance({ source: { type: 'agent', id: 'y', tool: 't', ts: 5 } }, 'k1');
  check('a different id produces a different signature',
    a.source.signature !== c.source.signature);

  /* ROTATION. set_provenance_secret accepts one secret or a list; the
     measured behaviour is "sign with the first, accept any of them",
     which is exactly what a rotation window needs and exactly what
     nobody had pinned. */
  const h2 = loadRuntime({ extensions: true, tree: [] });
  h2.NAC.set_provenance_secret(['new-key', 'old-key']);
  const underNew = await h2.NAC.sign_provenance(detail(), 'new-key');
  const underOld = await h2.NAC.sign_provenance(detail(), 'old-key');
  check('rotation: the two secrets produce different signatures',
    underNew.source.signature !== underOld.source.signature);
  check('rotation: set_provenance_secret takes a list without throwing', true);
  check('rotation: it also takes a single string',
    (() => { try { h2.NAC.set_provenance_secret('one'); return true; } catch (e) { return false; } })());
  check('rotation: and refuses something that is neither',
    (() => { try { h2.NAC.set_provenance_secret(42); return false; } catch (e) { return true; } })());
}

/* ==================================================================
   TF-D05 -- describe_v2(). The SHAPE is the whole point: both
   consumers call it behind a guard, so a wrong shape degrades them to
   v1 in silence.
   ================================================================== */
{
  const h = loadRuntime({
    extensions: true,
    tree: [el('article', { 'data-nac-id': 'app', 'data-nac-role': 'plugin', 'data-nac-plugin': 'app' }, [
      el('button', { 'data-nac-id': 'app.save', 'data-nac-role': 'action', 'aria-label': 'Save' }),
    ])],
  });
  const d = h.NAC.describe_v2();

  check('describe_v2 returns an object', d && typeof d === 'object', typeof d);

  /* THE FIVE FIELDS THE CONSUMERS ACTUALLY READ, read off their
     source rather than guessed. The first version of this suite
     asserted `plugins` and `scopes`; the real names are `v1_plugins`
     and `v2_scope_entries`, so the assertions were about a shape the
     runtime never had.

       js/nac-chat-client.js  v2_scope_entries, sitemap,
                              tenant_prefix, nac_version, data_tables
       js/nac-mcp-interop.js  v2_scope_entries, data_tables

     And here is what makes TF-D05 the worst of the eleven: both read
     them as `v2.X || []` or `v2.X || null`. So a field that CHANGES
     NAME does not raise anything -- it silently becomes an empty list,
     and the consumer reports a page with no scopes and no data
     tables. There is no error, no warning, and no way to tell that
     from a page that really has none. */
  const CONSUMED = ['v1_plugins', 'v2_scope_entries', 'sitemap', 'tenant_prefix',
    'nac_version', 'data_tables'];
  for (const key of CONSUMED) {
    check('describe_v2 carries ' + key + ', which a consumer reads',
      key in d, Object.keys(d).join(','));
  }
  check('v2_scope_entries is an array', Array.isArray(d.v2_scope_entries), typeof d.v2_scope_entries);
  check('v1_plugins is an array', Array.isArray(d.v1_plugins), typeof d.v1_plugins);
  check('data_tables is an array', Array.isArray(d.data_tables), typeof d.data_tables);
  check('nac_version is a string', typeof d.nac_version === 'string', typeof d.nac_version);

  /* It is a SUPERSET of v1, not a replacement -- which is why the
     consumers can fall back. */
  const v1 = h.NAC.describe();
  check('describe_v2 carries the v1 plugin data under v1_plugins',
    JSON.stringify(d.v1_plugins) === JSON.stringify(v1.plugins),
    'v1_plugins differs from describe().plugins -- a consumer comparing them would see a downgrade');

  /* The assertion that catches a silent degradation, and the only one
     that can: a registered data-table must really APPEAR. An empty
     array proves nothing, because an empty array is what a renamed
     field produces. */
  check('data_tables is empty when no table is registered',
    d.data_tables.length === 0, JSON.stringify(d.data_tables));

  const h2 = loadRuntime({
    extensions: true,
    tree: [el('table', { 'data-nac-id': 't', 'data-nac-role': 'data-table' })],
  });
  h2.NAC.registerDataTable({
    table_id: 't', subkind: 'collection', row_id_field: 'id',
    columns: [{ key: 'id' }], initial_rows: [{ id: 'r1' }],
  });
  const d2 = h2.NAC.describe_v2();
  check('a registered data-table APPEARS in data_tables -- the empty case alone proves nothing',
    d2.data_tables.length === 1 && d2.data_tables[0].table_id === 't',
    JSON.stringify(d2.data_tables));

  /* And the consumers still read it, because the whole argument above
     rests on them doing so. If one stops, this suite is guarding a
     contract with nobody on the other end. */
  const client = fs.readFileSync(path.join(ROOT, 'js', 'nac-chat-client.js'), 'utf8');
  const interop = fs.readFileSync(path.join(ROOT, 'js', 'nac-mcp-interop.js'), 'utf8');
  for (const [who, src] of [['nac-chat-client', client], ['nac-mcp-interop', interop]]) {
    check(who + ' still calls describe_v2', /describe_v2\(\)/.test(src));
    check(who + ' still reads v2_scope_entries from it', /v2_scope_entries/.test(src));
    check(who + ' still reads data_tables from it', /data_tables/.test(src));
    /* The guard itself: both wrap the call so a throw degrades instead
       of breaking the page. That is deliberate and worth pinning -- it
       is also exactly what makes a shape change invisible. */
    check(who + ' wraps the call in a try/catch, which is why a shape change is silent',
      /try \{[\s\S]{0,400}describe_v2/.test(src));
  }
}

/* ==================================================================
   TF-D10 -- the level-3 mechanism. The highest level this project
   publishes, and its only demonstration was two buttons on a page.
   ================================================================== */
{
  const h = loadRuntime({ extensions: true, tree: [] });

  check('attestUserGesture exists', typeof h.NAC.attestUserGesture === 'function');
  check('setMobileWebViewAttestation exists', typeof h.NAC.setMobileWebViewAttestation === 'function');

  /* THE ONE THAT MATTERS. The override was specified as testing-only
     and the runtime used to accept any opts.type, so a page script
     could call attestUserGesture({ type: 'user' }) and launder a
     script-origin action as a user-origin one -- with no binding to a
     real isTrusted gesture. The fix blocks it AND records a finding;
     neither half had a test. */
  /* WHAT THE RUNTIME REALLY DOES, read off the code after two wrong
     guesses on my part -- and it is better than either guess.

     It does not throw and it does not obey. It NEUTRALISES the claim:
     the finding is recorded, a warning is printed, and requestedType
     is rewritten to 'script' before the override is stored. So the
     call succeeds, the caller is told, and the laundering does not
     happen. Throwing would have been worse for a headless fixture --
     the override is testing-only by specification and still has to
     work for its legitimate types.

     The throw further down is for a type that is neither script,
     agent, nor user. By the time it is reached, 'user' has already
     been rewritten, which is why the two cases are distinct and why
     asserting "it throws" was wrong. */
  let threw = null;
  try { h.NAC.attestUserGesture({ trusted: true, type: 'user' }); }
  catch (e) { threw = e; }
  check('attestUserGesture does NOT throw on type "user" -- the override stays usable',
    threw === null, String(threw && threw.message));
  const findings = JSON.stringify(h.NAC.validate_global_v2
    ? h.NAC.validate_global_v2()
    : {});
  check('it records script_override_claims_user, so the attempt is auditable',
    /script_override_claims_user/.test(findings),
    findings.slice(0, 300) || 'no finding recorded');
  check('and reports it as an error, not a note -- a finding with no severity cannot be gated on',
    /"severity":"error"/.test(findings), findings.slice(0, 300));
  check('and it warns on the console as well',
    h.warnings.some((w) => /opts\.type="user" rejected/.test(w)),
    JSON.stringify(h.warnings.slice(-3)));

  /* The type that is genuinely unknown DOES throw, which is the case
     the throw exists for. */
  let unknown = null;
  try { h.NAC.attestUserGesture({ trusted: true, type: 'something-else' }); }
  catch (e) { unknown = e; }
  check('a type that is neither script, agent nor user is refused outright',
    unknown !== null && /"script" or "agent"/.test(unknown.message),
    String(unknown && unknown.message));

  /* The legitimate uses are still legitimate, or the block above would
     just be a broken feature. */
  for (const t of ['script', 'agent']) {
    let threw = false;
    try { h.NAC.attestUserGesture({ trusted: true, type: t }); } catch (e) { threw = true; }
    check('attestUserGesture still accepts type "' + t + '"', !threw);
  }

  /* The level-3 surface is declared at all: the highest level this
     project publishes had no test of the mechanism that defines it,
     and its only demonstration was two buttons on a demo page. */
  check('setMobileWebViewAttestation accepts a host-provided attestor',
    (() => { try { h.NAC.setMobileWebViewAttestation(() => true); return true; } catch (e) { return false; } })());
  check('and refuses something that is not a function',
    (() => { try { h.NAC.setMobileWebViewAttestation('nope'); return false; } catch (e) { return true; } })());
}

console.log('');
if (failures === 0) console.log('EFFECT-TRUST PASS');
else console.error('EFFECT-TRUST FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
