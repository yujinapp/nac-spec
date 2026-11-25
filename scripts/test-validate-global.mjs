/*
 * test-validate-global.mjs -- the lock on the global validator.
 *
 * Audit N-14 (the buckets carried no code) and audit N-33 (the id collector
 * could not see a manifest written the way the SPEC documents, so the
 * validator reported total_ids = 0, called every declared element an orphan,
 * and still answered ok = true).
 *
 * Two halves, and the second is the one that matters:
 *   GREEN  -- what the validator says about a fixture that provokes all five
 *             buckets on purpose.
 *   RED-OK -- the same assertions against a runtime with the defect planted
 *             back in, in memory. A lock that was never seen failing is not a
 *             lock, it is a ceremony.
 *
 * ASCII-only. Run: node scripts/test-validate-global.mjs
 */
import { loadRuntimeInFixtureDom, FIXTURE_BUCKETS } from './fixture-dom.mjs';

let passed = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) { passed++; console.log('OK        ' + name); return; }
  failures.push(name + (detail ? ' -- ' + detail : ''));
  console.log('FAIL      ' + name + (detail ? ' -- ' + detail : ''));
}

function redOk(name, cond, detail) {
  if (cond) { passed++; console.log('RED-OK    ' + name); return; }
  failures.push('[red case] ' + name + (detail ? ' -- ' + detail : ''));
  console.log('FAIL(red) ' + name + (detail ? ' -- ' + detail : ''));
}

/*
 * Plants a defect and hands back the report, or hands back the reason it could
 * not. Two worlds have to end cleanly here:
 *   - on HEAD, a mutation anchor that rotted must come out as a NAMED failure,
 *     because a silently skipped red case is a lock that stopped locking;
 *   - at a base ref that predates the fix the anchors do not exist at all, and
 *     this suite is run there on purpose to prove it goes red. A crash in the
 *     middle would hide every case after it, so the reason is reported and the
 *     run continues.
 */
function planted(mutate) {
  try {
    return { result: loadRuntimeInFixtureDom({ mutate }).result };
  } catch (e) {
    return { unavailable: String((e && e.message) || e) };
  }
}


/* ------------------------------------------------------------------ GREEN */

const { result } = loadRuntimeInFixtureDom();

ok('the validator returns named buckets, not a flat array',
  !Array.isArray(result) && typeof result === 'object');

ok('a manifest in the canonical elements[] shape is seen at all',
  result.total_ids > 0, 'total_ids = ' + result.total_ids);

/* 8 since 2026-11-25: the fixture gained alpha.gated, the element that
   declares undrivable_until, because the contract generator refuses to
   publish a bucket's code it cannot read off a real report -- so the
   `gated` bucket had to be PROVOKED here rather than described. The
   number is written down rather than derived on purpose: a derived
   count agrees with itself no matter what the fixture does. */
ok('the canonical ids are all counted (7 from alpha, 1 shared, 1 legacy)',
  result.total_ids === 8, 'total_ids = ' + result.total_ids);

ok('a manifest in the legacy nac_id shape is still read',
  result.unmounted.some((i) => i.nac_id === 'legacy.old_style'));

ok('a DECLARED element that is mounted is not reported as an orphan',
  !result.orphans.some((i) => i.nac_id === 'alpha.ok'),
  result.orphans.map((i) => i.nac_id).join(', '));

ok('the only orphan is the one painted in the DOM and declared nowhere',
  result.orphans.length === 1 && result.orphans[0].nac_id === 'nobody.declares.me',
  result.orphans.map((i) => i.nac_id).join(', '));

for (const bucket of FIXTURE_BUCKETS) {
  const items = result[bucket] || [];
  ok('bucket ' + bucket + ' fires on the fixture', items.length > 0,
    items.length + ' items');
  ok('every item of ' + bucket + ' carries a code',
    items.length > 0 && items.every((i) => typeof i.code === 'string' && i.code),
    JSON.stringify(items.map((i) => i.code)));
  ok('every item of ' + bucket + ' carries a severity',
    items.length > 0 && items.every((i) => i.severity === 'error' || i.severity === 'warn' || i.severity === 'info'),
    JSON.stringify(items.map((i) => i.severity)));
}

ok('the duplicate names both plugins that declared it',
  result.duplicates.length === 1
  && result.duplicates[0].nac_id === 'shared.collision'
  && result.duplicates[0].plugins.join(',') === 'alpha,beta');

ok('a duplicate across plugins is an error, and the result says so',
  result.has_errors === true && result.ok === false);

/* Indexing is guarded on purpose: against a runtime with the defect planted
   back in, some buckets are EMPTY, and a lock that crashes instead of failing
   is a worse witness than one that says which assertion broke. */
const firstCodes = FIXTURE_BUCKETS.map((b) => ((result[b] || [])[0] || {}).code || null);
ok('each bucket uses its own code, never another condition\'s',
  new Set(firstCodes).size === FIXTURE_BUCKETS.length && firstCodes.every(Boolean),
  FIXTURE_BUCKETS.map((b, i) => b + '=' + firstCodes[i]).join(' '));

/* ------------------------------------------------- 2.7.0: the probe pass
   TF-A16 / audit N-35. The signature validate_global(opts?: {probe?:
   boolean}) has been published since 2.5 and the function took no
   arguments: {probe:true} was accepted and IGNORED, so the level 3 check
   of section 8 was the level 2 check with a stricter threshold. These
   assertions are about the argument being read at all, and about the two
   buckets it turns on being the two conditions a comparison of lists
   cannot see.
   ---------------------------------------------------------------------- */

const plain = loadRuntimeInFixtureDom({ probe: false }).result;

ok('called with no opts, the report says it did not probe',
  plain.probed === false, String(plain.probed));

ok('called with no opts, the two probe buckets exist and are empty',
  Array.isArray(plain.ambiguous) && plain.ambiguous.length === 0
  && Array.isArray(plain.unreachable) && plain.unreachable.length === 0,
  JSON.stringify([plain.ambiguous, plain.unreachable]));

ok('a 2.5 caller reads the same verdict as before: the probe buckets do not move ok',
  plain.ok === false && plain.has_errors === true,
  'ok=' + plain.ok + ' has_errors=' + plain.has_errors);

ok('asked to probe, the report says so',
  result.probed === true, String(result.probed));

ok('the ambiguity is the id painted twice, and it says how many times',
  result.ambiguous.length === 1
  && result.ambiguous[0].nac_id === 'alpha.twin'
  && result.ambiguous[0].count === 2,
  JSON.stringify(result.ambiguous));

ok('an ambiguous id is an error, because it does not resolve to one element',
  result.ambiguous.every((i) => i.severity === 'error'));

ok('the unreachable one is the declared id behind aria-hidden, with the reason',
  result.unreachable.length === 1
  && result.unreachable[0].nac_id === 'alpha.buried'
  && result.unreachable[0].reason === 'aria_hidden',
  JSON.stringify(result.unreachable));

ok('unreachable is a warning: a view that is closed is not a defect',
  result.unreachable.every((i) => i.severity === 'warn'));

ok('a declared id that is mounted and reachable is in neither probe bucket',
  !result.ambiguous.some((i) => i.nac_id === 'alpha.ok')
  && !result.unreachable.some((i) => i.nac_id === 'alpha.ok'));

ok('an id nothing declares is not probed: it is already an orphan',
  !result.unreachable.some((i) => i.nac_id === 'nobody.declares.me')
  && !result.ambiguous.some((i) => i.nac_id === 'nobody.declares.me'));

/* Probing reads the DOM and the computed style and must touch neither.
   Two runs over the same document, compared field by field minus the
   clock, is the cheapest honest proof of that. */
{
  const a = loadRuntimeInFixtureDom({ probe: true }).result;
  const b = loadRuntimeInFixtureDom({ probe: true }).result;
  const strip = (r) => JSON.stringify({ ...r, timestamp: 0 });
  ok('probing twice produces the same report: it mutates nothing',
    strip(a) === strip(b));
}

/* -------------------------------------------------------------- RED CASES */

/* 1. The N-33 defect itself: the collector stops reading elements[]. */
{
  const run = planted((src) => src.replace(
    "    const elems = (m && m.elements) || [];",
    "    const elems = [];"));
  const broken = run.result || {};
  if (run.unavailable) {
    redOk('the N-33 defect could not be planted', false, run.unavailable);
  }
  /* 5 ids down to 1: only the legacy-shaped manifest survives, which is
     exactly the asymmetry N-33 was -- the documented shape invisible, the
     legacy one fine. */
  redOk('a collector blind to elements[] is refused: only the legacy id survives',
    broken.total_ids === 1 && result.total_ids === 8,
    'total_ids = ' + broken.total_ids + ' (whole runtime: ' + result.total_ids + ')');
  redOk('a collector blind to elements[] is refused: declared ids turn into orphans',
    (broken.orphans || []).some((i) => i.nac_id === 'alpha.ok'));
  redOk('a collector blind to elements[] is refused: duplicates can no longer fire',
    (broken.duplicates || []).length === 0 && broken.has_errors === false);
}

/* 2. A bucket losing its code -- the N-14 state, one bucket at a time. */
for (const [code, bucket] of [
  ['nac_id_duplicate_across_plugins', 'duplicates'],
  ['nac_id_orphan_in_dom', 'orphans'],
  ['nac_id_declared_not_mounted', 'unmounted'],
  ['nac_id_missing_plugin_prefix', 'convention_violations'],
]) {
  const run = planted((src) => src.replace("code:     '" + code + "',", ''));
  const broken = run.result || {};
  redOk('an uncoded ' + bucket + ' item is refused',
    !run.unavailable
      && (broken[bucket] || []).length > 0
      && broken[bucket].every((i) => !i.code),
    run.unavailable || JSON.stringify((broken[bucket] || []).map((i) => i.code)));
}

/* 3. A code reused for a different condition -- promise 4 of section 12. */
{
  const run = planted((src) => src.replace(
    "code:     'nac_id_orphan_in_dom',",
    "code:     'nac_id_duplicate_across_plugins',"));
  const broken = run.result || {};
  const codes = FIXTURE_BUCKETS.map((b) => ((broken[b] || [])[0] || {}).code || null);
  redOk('a code reused by two buckets is refused',
    !run.unavailable && new Set(codes).size < FIXTURE_BUCKETS.length,
    run.unavailable || codes.join(', '));
}

/* 4. The mutation harness itself must fail loudly on a stale pattern. */
{
  let threw = false;
  try {
    loadRuntimeInFixtureDom({ mutate: (src) => src.replace('a pattern that is not in the runtime', 'x') });
  } catch (e) { threw = /matched nothing/.test(String(e.message)); }
  redOk('a mutation that matches nothing is refused instead of passing green', threw);
}

/* 5. The N-35 defect itself, planted back: the argument stops being read. */
{
  const run = planted((src) => src.replace(
    "    const probe = !!(opts && opts.probe);",
    "    const probe = false;"));
  const broken = run.result || {};
  redOk('a validator that ignores opts.probe is refused',
    !run.unavailable && broken.probed === false
      && (broken.ambiguous || []).length === 0
      && (broken.unreachable || []).length === 0,
    run.unavailable || 'probed=' + broken.probed);
}

/* 6. The ambiguity finding, removed: the fixture still paints the id twice. */
{
  const run = planted((src) => src.replace(
    "            code:     'nac_id_ambiguous_in_dom',", "            code: null,"));
  const broken = run.result || {};
  redOk('an ambiguous item with no code is refused',
    !run.unavailable && (broken.ambiguous || []).length > 0
      && broken.ambiguous.every((i) => !i.code),
    run.unavailable || JSON.stringify((broken.ambiguous || []).map((i) => i.code)));
}

/* 7. The reachability predicate, blinded. */
{
  const run = planted((src) => src.replace(
    "      if (el.closest && el.closest('[aria-hidden=\"true\"]')) return 'aria_hidden';",
    "      if (false) return 'aria_hidden';"));
  const broken = run.result || {};
  redOk('a probe blind to aria-hidden is refused: the buried id disappears',
    !run.unavailable && (broken.unreachable || []).length === 0
      && result.unreachable.length === 1,
    run.unavailable || JSON.stringify(broken.unreachable));
}

/* 8. The whole predicate answering "reachable" to everything. */
{
  const run = planted((src) => src.replace(
    "  function _probeUnreachable(el) {\n    if (!el) return null;",
    "  function _probeUnreachable(el) {\n    if (el) return null;"));
  const broken = run.result || {};
  redOk('a predicate that always answers reachable is refused',
    !run.unavailable && (broken.unreachable || []).length === 0,
    run.unavailable || JSON.stringify(broken.unreachable));
}

/* 9. The hard-error gate: ambiguity must count as an error on its own.
      Two defects at once on purpose -- duplicates silenced AND ambiguity
      dropped from the gate -- because with duplicates firing the fixture
      cannot tell the two sources of has_errors apart. */
{
  const runA = planted((src) => src.replace(
    "        out.duplicates.push({", "        [].push({"));
  const brokenA = runA.result || {};
  redOk('with duplicates silenced, an ambiguous id still raises has_errors',
    !runA.unavailable && (brokenA.duplicates || []).length === 0
      && (brokenA.ambiguous || []).length === 1
      && brokenA.has_errors === true && brokenA.ok === false,
    runA.unavailable || 'has_errors=' + brokenA.has_errors + ' ok=' + brokenA.ok);

  const runB = planted((src) => src
    .replace("        out.duplicates.push({", "        [].push({")
    .replace("out.has_errors = out.duplicates.length > 0 || out.ambiguous.length > 0;",
             "out.has_errors = out.duplicates.length > 0;"));
  const brokenB = runB.result || {};
  redOk('an ambiguous id dropped from the gate is refused',
    !runB.unavailable && (brokenB.ambiguous || []).length === 1
      && brokenB.has_errors === false,
    runB.unavailable || 'has_errors=' + brokenB.has_errors);
}

console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed');
