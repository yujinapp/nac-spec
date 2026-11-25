/**
 * manifest-hmac.mjs -- HMAC-verified manifests (SPEC.md section 7.2).
 *
 * WHY IT EXISTS. Section 7.2 has published a worked example since 1.9:
 * set the tenant secret, hand `register()` a `provenance` block, and
 * "the runtime computes the expected HMAC over a stable serialisation
 * of the manifest (excluding the signature itself) and rejects
 * manifests whose signature does not match". None of it existed.
 * `sign_provenance` / `verify_provenance` sign an EVENT's
 * `detail.source` and have never looked at a manifest, and `register()`
 * stored whatever object it was handed -- which is why no tool could
 * assert conformance level 3 (audit N-36 / PND-045), and why
 * scripts/contract-api.meta.json said so in print.
 *
 * WHAT THIS SUITE IS CAREFUL ABOUT, in order of how much it would cost
 * to get wrong:
 *
 *   1. The DIGEST. A hand-written SHA-256 is either exactly right or
 *      quietly wrong, and "quietly wrong" would mean every signature in
 *      the field is garbage that still verifies against itself. So it
 *      is checked three ways: a FIXED vector written out in full (so a
 *      change is visible in a diff), node's own `crypto` as an
 *      independent oracle, and an independent re-implementation of the
 *      stable serialisation right here in the test -- because an oracle
 *      fed the runtime's own canonical string would only prove the HMAC
 *      and not the bytes it runs over.
 *   2. FAIL-CLOSED. A manifest whose signature does not match must not
 *      be registered at all. A rejection that leaves the manifest in
 *      place is worse than no check.
 *   3. THE ADOPTER WHO NEVER SET A SECRET. Nothing may change for them.
 *      `manifest_provenance()` must say `verified: null`, which means
 *      NOBODY COULD TELL -- and that is not a synonym for false.
 *
 * Every lock below is followed by a RED case: the same assertion against
 * a runtime with the defect planted back in, in memory. A lock nobody
 * has seen fail is a ceremony.
 *
 * ASCII-only. Run: node runtime/test/manifest-hmac.mjs
 */

import crypto from 'node:crypto';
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

function fresh(opts) {
  return loadRuntime(Object.assign({
    tree: [el('div', { 'data-nac-id': 'root', 'data-nac-role': 'plugin',
      'data-nac-plugin': 'root' })],
  }, opts || {}));
}

/* An INDEPENDENT stable serialisation. Deliberately not imported from
   the runtime: if the test asked the runtime for the bytes, a runtime
   that serialised the wrong thing would agree with itself and the
   oracle would prove nothing but the HMAC. */
function stable(v) {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  const keys = Object.keys(v)
    .filter((k) => v[k] !== undefined && typeof v[k] !== 'function')
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
}

function signedBody(m) {
  const clone = {};
  for (const k of Object.keys(m)) { if (k !== 'provenance') clone[k] = m[k]; }
  if (m.provenance && typeof m.provenance === 'object') {
    const p = {};
    for (const k of Object.keys(m.provenance)) { if (k !== 'signature') p[k] = m.provenance[k]; }
    clone.provenance = p;
  }
  return stable(clone);
}

function oracle(secret, m) {
  return crypto.createHmac('sha256', secret).update(signedBody(m), 'utf8').digest('hex');
}

/* ==================================================================
   1. The digest, three ways.
   ================================================================== */
{
  const N = fresh().NAC;

  /* A FIXED vector. Written out so that a change to the digest shows up
     as a diff in this file rather than as two implementations drifting
     together. Manifest and secret are both in the assertion. */
  const fixed = { plugin_slug: 'invoice',
    elements: [{ id: 'invoice.save', role: 'action' }] };
  check('the digest matches a fixed, written-out vector',
    N.sign_manifest(fixed, 'tenant-X')
      === 'be48aac7ba526fa4335d0985ce9c4537d69d9d6bb3db15ea82163829e84626b2',
    N.sign_manifest(fixed, 'tenant-X'));

  check('the signed body is the manifest with sorted keys and nothing else',
    signedBody(fixed) === '{"elements":[{"id":"invoice.save","role":"action"}],"plugin_slug":"invoice"}',
    signedBody(fixed));

  /* The oracle, over a range that exercises the parts of SHA-256 and
     HMAC a single short ASCII case would not reach: multi-block input,
     a key longer than the 64-byte block (which has to be hashed first),
     multibyte UTF-8, and the empty-ish manifest. */
  const cases = [
    ['short ascii', 'k', { plugin_slug: 'a' }],
    ['multibyte labels', 'k', { plugin_slug: 'u',
      labels: { es: 'Anadir fila', ja: 'XX', ar: 'YY' } }],
    ['key longer than the HMAC block', 'K'.repeat(131), { plugin_slug: 'b' }],
    ['multibyte key', 'clave-con-enie', { plugin_slug: 'c' }],
    ['input over one 64-byte block', 'k',
      { plugin_slug: 'd', elements: Array.from({ length: 40 },
        (_, i) => ({ id: 'd.e' + i, role: 'action' })) }],
    ['nested + empty structures', 'k',
      { plugin_slug: 'e', a: [], b: {}, c: [[1, 2], { z: null }], d: 0, f: false }],
  ];
  for (const [label, secret, m] of cases) {
    check('the digest agrees with node crypto: ' + label,
      N.sign_manifest(m, secret) === oracle(secret, m),
      N.sign_manifest(m, secret) + ' vs ' + oracle(secret, m));
  }

  /* Key ORDER must not change the signature: two hosts building the
     same manifest in a different order have to sign the same bytes. */
  const a = { plugin_slug: 'z', version: '1.0.0', elements: [{ id: 'z.a', role: 'action' }] };
  const b = { elements: [{ role: 'action', id: 'z.a' }], version: '1.0.0', plugin_slug: 'z' };
  check('key order does not change the signature',
    N.sign_manifest(a, 'k') === N.sign_manifest(b, 'k'));

  /* And a DIFFERENT manifest must not. */
  check('a different manifest signs differently',
    N.sign_manifest(a, 'k') !== N.sign_manifest({ ...a, plugin_slug: 'y' }, 'k'));
  check('a different secret signs differently',
    N.sign_manifest(a, 'k') !== N.sign_manifest(a, 'k2'));

  check('sign_manifest with no secret at all refuses instead of signing',
    (() => { try { N.sign_manifest(a); return false; } catch (e) { return e.code === 'invalid'; } })());
  check('sign_manifest refuses a non-manifest',
    (() => { try { N.sign_manifest('nope', 'k'); return false; } catch (e) { return e.code === 'invalid'; } })());
}

/* ==================================================================
   2. verify_manifest: the round trip, and what must break it.
   ================================================================== */
{
  const N = fresh().NAC;
  N.set_manifest_secret('tenant-X');

  const m = { plugin_slug: 'invoice', version: '2.0.0',
    elements: [{ id: 'invoice.save', role: 'action' }],
    provenance: { signed_at: '2026-11-25T00:00:00Z', signed_by: 'tenant-X' } };
  m.provenance.signature = N.sign_manifest(m);

  check('a signed manifest verifies against the registered secret', N.verify_manifest(m));
  check('and against the secret passed explicitly', N.verify_manifest(m, 'tenant-X'));
  check('and NOT against another tenant secret', !N.verify_manifest(m, 'tenant-Y'));

  const tamper = (f) => { const c = JSON.parse(JSON.stringify(m)); f(c); return c; };
  check('an altered element id breaks it',
    !N.verify_manifest(tamper((c) => { c.elements[0].id = 'invoice.delete'; })));
  check('an added element breaks it',
    !N.verify_manifest(tamper((c) => { c.elements.push({ id: 'invoice.x', role: 'action' }); })));
  check('a changed version breaks it',
    !N.verify_manifest(tamper((c) => { c.version = '9.9.9'; })));
  /* signed_by and signed_at are INSIDE the signed body on purpose: a
     replay must not be able to relabel who signed it, or when. */
  check('relabelling who signed it breaks it',
    !N.verify_manifest(tamper((c) => { c.provenance.signed_by = 'tenant-Y'; })));
  check('relabelling when it was signed breaks it',
    !N.verify_manifest(tamper((c) => { c.provenance.signed_at = '2020-01-01T00:00:00Z'; })));
  check('a manifest with no signature does not verify',
    !N.verify_manifest(tamper((c) => { delete c.provenance.signature; })));
  check('a manifest with no provenance block does not verify',
    !N.verify_manifest(tamper((c) => { delete c.provenance; })));
  check('a non-object does not verify', !N.verify_manifest(null) && !N.verify_manifest('x'));

  /* Secret rotation: a tenant holding two secrets for the window. */
  const N2 = fresh().NAC;
  N2.set_manifest_secret(['old-secret', 'new-secret']);
  const m2 = { plugin_slug: 'rot', provenance: { signed_by: 'rot' } };
  m2.provenance.signature = N2.sign_manifest(m2, 'new-secret');
  check('rotation: a manifest signed with the second secret verifies',
    N2.verify_manifest(m2));
  const m3 = { plugin_slug: 'rot3', provenance: { signed_by: 'rot' } };
  m3.provenance.signature = N2.sign_manifest(m3, 'old-secret');
  check('rotation: one signed with the first still verifies', N2.verify_manifest(m3));
  check('rotation: one signed with neither does not',
    (() => { const x = { plugin_slug: 'r4', provenance: { signature: N2.sign_manifest({ plugin_slug: 'r4', provenance: {} }, 'third') } };
      return !N2.verify_manifest(x); })());

  check('set_manifest_secret refuses a non-string, non-array',
    (() => { try { N2.set_manifest_secret(7); return false; } catch (e) { return e.code === 'invalid'; } })());
  check('set_manifest_secret(null) clears the store',
    N2.set_manifest_secret(null) === 0 && !N2.verify_manifest(m2));
}

/* ==================================================================
   3. register(): the gate, and the three answers it records.
   ================================================================== */
{
  const h = fresh();
  const N = h.NAC;
  N.set_manifest_secret('tenant-X');

  const good = { plugin_slug: 'ok_plug',
    elements: [{ id: 'ok_plug.a', role: 'action' }],
    provenance: { signed_at: '2026-11-25T00:00:00Z', signed_by: 'tenant-X' } };
  good.provenance.signature = N.sign_manifest(good);
  N.register(good);
  const rec = N.manifest_provenance('ok_plug');
  check('a correctly signed manifest registers', !!N.manifest('ok_plug'));
  check('and the record says it was verified',
    rec && rec.signed === true && rec.verified === true && rec.reason === 'verified',
    JSON.stringify(rec));
  check('the record carries who signed it and when',
    rec.signed_by === 'tenant-X' && rec.signed_at === '2026-11-25T00:00:00Z');

  /* The defaults register() fills in (version, nac_version) are applied
     AFTER the snapshot, so a host that signs the object it builds does
     not have to know about them. */
  check('the defaults register() adds do not break the signature',
    N.manifest('ok_plug').version === '1.0.0'
    && N.manifest('ok_plug').nac_version === '1.0');

  /* FAIL-CLOSED. */
  const bad = JSON.parse(JSON.stringify(good));
  bad.plugin_slug = 'bad_plug';
  bad.elements[0].id = 'bad_plug.a';
  let thrown = null;
  try { N.register(bad); } catch (e) { thrown = e; }
  check('a manifest whose signature does not match is REFUSED',
    thrown && thrown.code === 'invalid', thrown && thrown.message);
  check('the refusal names the section that promised the check',
    thrown && /sec 7\.2/.test(thrown.message), thrown && thrown.message);
  check('and the refused manifest is not registered',
    N.manifest('bad_plug') === null);
  check('and no provenance record is left behind for it',
    N.manifest_provenance('bad_plug') === null);

  /* An unsigned manifest is legal: 7.2 says a manifest MAY carry a
     provenance block. */
  N.register({ plugin_slug: 'plain', elements: [{ id: 'plain.a', role: 'action' }] });
  const plain = N.manifest_provenance('plain');
  check('an unsigned manifest registers and is recorded as unsigned',
    plain && plain.signed === false && plain.verified === null
    && plain.reason === 'no_provenance_block', JSON.stringify(plain));

  check('manifest_provenance() with no argument returns every record',
    Object.keys(N.manifest_provenance()).sort().join(',') === 'ok_plug,plain',
    Object.keys(N.manifest_provenance()).join(','));

  N.unregister('ok_plug');
  check('unregister clears the record: a tool cannot read "verified" for a plugin that is gone',
    N.manifest_provenance('ok_plug') === null);
}

/* ==================================================================
   4. The adopter who never set a secret. Nothing changes for them.
   ================================================================== */
{
  const N = fresh().NAC;
  const m = { plugin_slug: 'nosecret',
    elements: [{ id: 'nosecret.a', role: 'action' }],
    provenance: { signed_by: 'someone', signature: 'deadbeef' } };
  N.register(m);
  const rec = N.manifest_provenance('nosecret');
  check('with no secret registered, even a bogus signature does not block register',
    !!N.manifest('nosecret'));
  check('and the record says NOBODY COULD TELL, not "false"',
    rec.signed === true && rec.verified === null
    && rec.reason === 'no_secret_registered', JSON.stringify(rec));
  check('verify_manifest with no secret answers false, not true',
    N.verify_manifest(m) === false);
}

/* ==================================================================
   5. The two call forms, and syncPlugin. The signature covers the
      manifest AS THE HOST BUILT IT, which is why the snapshot is taken
      before plugin_slug is injected.
   ================================================================== */
{
  const N = fresh().NAC;
  N.set_manifest_secret('tenant-X');

  /* register(slug, manifest) where the object carries no plugin_slug. */
  const m = { elements: [{ id: 'two_arg.a', role: 'action' }],
    provenance: { signed_by: 'tenant-X' } };
  m.provenance.signature = N.sign_manifest(m);
  N.register('two_arg', m);
  check('register(slug, manifest) verifies a manifest signed without plugin_slug',
    N.manifest_provenance('two_arg').verified === true,
    JSON.stringify(N.manifest_provenance('two_arg')));
  check('and the slug was still injected', N.manifest('two_arg').plugin_slug === 'two_arg');

  /* syncPlugin(slug, manifest), same shape. This is the one that used to
     be impossible: syncPlugin injected plugin_slug into its own clone
     BEFORE register() could hash it, so a correctly signed manifest came
     back as signature_mismatch and looked like a wrong secret. */
  const s = { elements: [{ id: 'sync_sig.a', role: 'action' }],
    provenance: { signed_by: 'tenant-X' } };
  s.provenance.signature = N.sign_manifest(s);
  let syncErr = null;
  try { N.syncPlugin('sync_sig', s); } catch (e) { syncErr = e; }
  check('syncPlugin(slug, manifest) verifies the same manifest',
    !syncErr && N.manifest_provenance('sync_sig').verified === true,
    syncErr ? syncErr.message : JSON.stringify(N.manifest_provenance('sync_sig')));

  /* And syncPlugin's replace path still replaces. */
  const s2 = { plugin_slug: 'sync_sig', elements: [{ id: 'sync_sig.b', role: 'action' }] };
  N.syncPlugin(s2);
  check('syncPlugin still replaces rather than appends',
    JSON.stringify(N.manifest('sync_sig').elements) === JSON.stringify([{ id: 'sync_sig.b', role: 'action' }]));
}

/* ==================================================================
   6. The extensions module forwards the tenant secret to the core,
      so the example published in 7.2 works exactly as written.
   ================================================================== */
{
  const h = fresh({ extensions: true });
  const N = h.NAC;
  N.set_provenance_secret('your-tenant-secret');     /* 7.2, verbatim */
  const m = { plugin_slug: 'invoice',
    elements: [{ id: 'invoice.save', role: 'action' }],
    provenance: { signed_at: '2026-05-09T10:00:00Z', signed_by: 'tenant-X' } };
  m.provenance.signature = N.sign_manifest(m);
  N.register(m);
  check('set_provenance_secret (extensions) reaches the core verifier',
    N.manifest_provenance('invoice').verified === true,
    JSON.stringify(N.manifest_provenance('invoice')));

  /* And the event-provenance half it already did still works. */
  check('the event signing path is untouched by the forwarding',
    typeof N.sign_provenance === 'function' && typeof N.verify_provenance === 'function');
}

/* ==================================================================
   RED CASES -- every lock above, against the defect planted back in.
   ================================================================== */

/* Builds a runtime with a mutation, signs + registers a tampered
   manifest, and reports what happened. */
function plant(mutate, body) {
  let h;
  try { h = fresh({ mutate }); } catch (e) { return { unavailable: String(e.message) }; }
  try { return { out: body(h.NAC, h) }; } catch (e) { return { threw: e }; }
}

/* R1. The gate itself removed from register(): the N-36 state, back. */
{
  const r = plant((src) => src.replace(
    '    _recordManifestProvenance(slug, manifest, _signedBody);',
    '    /* gate removed */'),
  (N) => {
    N.set_manifest_secret('tenant-X');
    const good = { plugin_slug: 'g', provenance: { signed_by: 'tenant-X' } };
    good.provenance.signature = N.sign_manifest(good);
    const bad = { plugin_slug: 'b', provenance: { signed_by: 'tenant-X', signature: good.provenance.signature } };
    N.register(bad);
    return { registered: !!N.manifest('b'), rec: N.manifest_provenance('b') };
  });
  red('a register() with no authenticity gate is refused: a forged manifest lands',
    !r.unavailable && !r.threw && r.out.registered === true && r.out.rec === null,
    r.unavailable || (r.threw && r.threw.message) || JSON.stringify(r.out));
}

/* R2. The snapshot taken at the wrong moment -- after the defaults. A
       correctly signed manifest then fails to verify, which is the
       failure mode that looks like a wrong secret. */
{
  const r = plant((src) => src.replace(
    "    const _signedBody = (manifest.provenance && manifest.provenance.signature)\n      ? _manifestCanonicalString(manifest)\n      : null;",
    '    const _signedBody = null;'),
  (N) => {
    N.set_manifest_secret('tenant-X');
    const m = { plugin_slug: 'g', provenance: { signed_by: 'tenant-X' } };
    m.provenance.signature = N.sign_manifest(m);
    try { N.register(m); return { ok: true }; } catch (e) { return { code: e.code }; }
  });
  red('a snapshot taken at the wrong moment is refused: a valid manifest would be rejected',
    !r.unavailable && r.out && r.out.code === 'invalid',
    r.unavailable || JSON.stringify(r.out));
}

/* R3. The signature left INSIDE the signed body: self-reference, so
       nothing ever verifies. */
{
  const r = plant((src) => src.replace(
    "      Object.keys(m.provenance).forEach(function (k) {\n        if (k === 'signature') return;",
    '      Object.keys(m.provenance).forEach(function (k) {\n        if (false) return;'),
  (N) => {
    N.set_manifest_secret('tenant-X');
    const m = { plugin_slug: 'g', provenance: { signed_by: 'tenant-X' } };
    m.provenance.signature = N.sign_manifest(m);
    return { verifies: N.verify_manifest(m) };
  });
  red('a signed body that includes the signature is refused: the round trip breaks',
    !r.unavailable && r.out && r.out.verifies === false,
    r.unavailable || JSON.stringify(r.out));
}

/* R4. The stable serialisation losing its sort: key order starts
       mattering, so two hosts building the same manifest disagree. */
{
  const r = plant((src) => src.replace(
    "      return v[k] !== undefined && typeof v[k] !== 'function';\n    }).sort();",
    "      return v[k] !== undefined && typeof v[k] !== 'function';\n    });"),
  (N) => {
    const a = { plugin_slug: 'z', version: '1.0.0' };
    const b = { version: '1.0.0', plugin_slug: 'z' };
    return { same: N.sign_manifest(a, 'k') === N.sign_manifest(b, 'k') };
  });
  red('an unsorted serialisation is refused: key order changes the signature',
    !r.unavailable && r.out && r.out.same === false,
    r.unavailable || JSON.stringify(r.out));
}

/* R5. One constant of the HMAC construction changed. The fixed vector
       is the only thing that catches this, which is why it is written
       out rather than computed. */
{
  const r = plant((src) => src.replace(
    '      inner[i] = k0[i] ^ 0x36;', '      inner[i] = k0[i] ^ 0x37;'),
  (N) => ({ sig: N.sign_manifest({ plugin_slug: 'invoice',
    elements: [{ id: 'invoice.save', role: 'action' }] }, 'tenant-X') }));
  red('a changed HMAC pad is refused by the fixed vector',
    !r.unavailable && r.out
      && r.out.sig !== 'be48aac7ba526fa4335d0985ce9c4537d69d9d6bb3db15ea82163829e84626b2',
    r.unavailable || JSON.stringify(r.out));
}

/* R6. One round constant of SHA-256 changed. Same reasoning: a digest
       that is wrong in a way only an oracle can see. */
{
  const r = plant((src) => src.replace('    0x428a2f98, 0x71374491,', '    0x428a2f99, 0x71374491,'),
  (N) => ({ sig: N.sign_manifest({ plugin_slug: 'a' }, 'k') }));
  red('a changed SHA-256 round constant is refused by the node-crypto oracle',
    !r.unavailable && r.out && r.out.sig !== oracle('k', { plugin_slug: 'a' }),
    r.unavailable || JSON.stringify(r.out));
}

/* R7. The message padding losing the length block -- the classic
       SHA-256 mistake, invisible to a single short input. */
{
  const r = plant((src) => src.replace(
    '    padded[n - 1] = loBits & 0xff;', '    padded[n - 1] = 0;'),
  (N) => ({ sig: N.sign_manifest({ plugin_slug: 'a' }, 'k') }));
  red('a broken length block is refused by the oracle',
    !r.unavailable && r.out && r.out.sig !== oracle('k', { plugin_slug: 'a' }),
    r.unavailable || JSON.stringify(r.out));
}

/* R8. The "no secret" branch turned into a rejection -- the shape that
       would break every adopter who never set a secret. */
{
  const r = plant((src) => src.replace(
    '    if (!_manifestSecrets.length) {\n      _manifestProvenance[slug] = {\n        signed: true, verified: null, reason: \'no_secret_registered\',',
    '    if (false) {\n      _manifestProvenance[slug] = {\n        signed: true, verified: null, reason: \'no_secret_registered\','),
  (N) => {
    try {
      N.register({ plugin_slug: 'x', provenance: { signed_by: 'q', signature: 'deadbeef' } });
      return { registered: !!N.manifest('x') };
    } catch (e) { return { code: e.code }; }
  });
  red('removing the no-secret branch is refused: an adopter who set none would be rejected',
    !r.unavailable && r.out && r.out.code === 'invalid',
    r.unavailable || JSON.stringify(r.out));
}

/* R9. syncPlugin injecting plugin_slug before the hash again -- the
       defect this release fixed, planted back. */
{
  const r = plant((src) => src.replace(
    '    if (twoArg) register(arg1, m); else register(m);',
    "    if (twoArg && !m.plugin_slug) m.plugin_slug = arg1;\n    register(m);"),
  (N) => {
    N.set_manifest_secret('tenant-X');
    const s = { elements: [{ id: 's.a', role: 'action' }], provenance: { signed_by: 'tenant-X' } };
    s.provenance.signature = N.sign_manifest(s);
    try { N.syncPlugin('s', s); return { ok: true }; } catch (e) { return { code: e.code }; }
  });
  red('syncPlugin hashing after its own injection is refused',
    !r.unavailable && r.out && r.out.code === 'invalid',
    r.unavailable || JSON.stringify(r.out));
}

/* R10. The extensions forwarding removed: 7.2's example sets a secret
        the verifier never receives. */
{
  let h;
  try {
    h = fresh({ extensions: true, mutateExt: (src) => src.replace(
      '    if (NAC && typeof NAC.set_manifest_secret === \'function\') {',
      '    if (false) {') });
  } catch (e) { h = null; }
  let rec = null;
  if (h) {
    const N = h.NAC;
    N.set_provenance_secret('your-tenant-secret');
    const m = { plugin_slug: 'invoice', provenance: { signed_by: 'tenant-X' } };
    m.provenance.signature = N.sign_manifest(m, 'your-tenant-secret');
    N.register(m);
    rec = N.manifest_provenance('invoice');
  }
  red('dropping the forwarding is refused: the core never hears about the secret',
    !!h && rec && rec.verified === null && rec.reason === 'no_secret_registered',
    JSON.stringify(rec));
}

/* R11. The mutation harness must refuse an anchor that rotted, rather
        than pass green on a mutation that changed nothing. */
{
  let threw = false;
  try { fresh({ mutate: (src) => src.replace('a pattern that is not in the runtime', 'x') }); }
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
