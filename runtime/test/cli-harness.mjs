/**
 * cli-harness.mjs -- the suite of the THIRD mode of `nac validate`.
 *
 * WHY IT EXISTS. The CLI had two modes and a gap between them the size
 * of this feature: pointed at a URL it reports a conformance level,
 * pointed at a directory it answered
 *
 *     Conformance level: NOT DECIDABLE IN THIS MODE
 *
 * reasoning that a static lint reads files while every requirement of
 * section 8 is about what the runtime registered and what the page
 * does. The reasoning is right and the conclusion is too strong:
 * between reading bytes and driving Chromium there is the rung this
 * project already built eighteen times -- the runtime mounted in Node
 * over a synthesised document. A requirement like "the page registers
 * at least one manifest" never needed a browser.
 *
 * WHAT THIS SUITE GUARDS, and the order matters:
 *
 *   1. that the mode decides what it can: the five deciders that do
 *      not need a browser, over a page that satisfies them;
 *   2. that it DECLARES the rest -- six requirements, each with a
 *      reason, and the reason has to name the mechanism rather than
 *      shrug. A mode that decided eleven of eleven would be lying
 *      about at least one, and the assertion below pins the number;
 *   3. the NEGATIVE CONTROLS, which are what make (1) mean anything:
 *      a page with no manifest must be REFUSED level 1 naming
 *      L1-bb23d963, and a page advertising an id nothing paints must
 *      be refused naming L1-1f78457d. Without these a mode that
 *      always answered "nothing is decidable" would pass its own
 *      suite;
 *   4. that it uses the SAME decider table and the SAME observer as
 *      the browser mode. Two rungs with two opinions about what the
 *      contract says would be worse than one rung;
 *   5. that the OTHER TWO MODES did not change: the static directory
 *      mode still executes nothing, and still answers what it
 *      answered.
 *
 * The RED cases at the bottom plant one real mutation each in the
 * mode's own bytes, in memory. A lock nobody watched fail is a second
 * way of writing the rule down.
 *
 * ASCII only.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const PKG_DIR = path.resolve(__dirname, '..');
const DIST = path.join(PKG_DIR, 'dist');
const FIX = path.join(__dirname, 'fixtures', 'harness');

let passed = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); return; }
  failures.push(name + (detail ? '  -- ' + detail : ''));
  console.error('FAIL  ' + name + (detail ? '  -- ' + detail : ''));
}

/* Driven as a PROCESS as well as a library: the mode is a CLI flag,
   and an exit code is not visible from importing a function. */
function runCli(args) {
  try {
    return { code: 0, out: execSync('node ' + JSON.stringify(path.join(DIST, 'cli.js')) + ' ' + args,
      { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (e) {
    return { code: e.status === undefined ? 1 : e.status, out: (e.stdout || '') + (e.stderr || '') };
  }
}

const harness = await import(url.pathToFileURL(path.join(DIST, 'cli-harness.mjs')).href);
const urlMode = await import(url.pathToFileURL(path.join(DIST, 'cli-url.mjs')).href);

/* ==================================================================
   0. The contract is what classifies the requirements, not this file.
   ================================================================== */
const levels = urlMode.loadLevels();
const allReqs = levels.levels.flatMap((lv) => lv.requirements.map((r) => ({ level: lv.level, ...r })));
check('the published contract still declares eleven requirements',
  allReqs.length === 11, String(allReqs.length));
check('and it classifies each one: human, static or behavioural',
  allReqs.every((r) => ['human', 'static', 'behavioural'].indexOf(r.check) >= 0),
  JSON.stringify([...new Set(allReqs.map((r) => r.check))]));

/* ==================================================================
   1 + 2. What the mode decides, and what it declares.
   ================================================================== */
const good = await harness.harnessDecide(path.join(FIX, 'conforming'), {});
check('the mode mounts the page and answers', good.ok === true, good.error);
check('it reports a verdict for every one of the eleven requirements',
  good.requirements && good.requirements.length === 11,
  good.requirements && String(good.requirements.length));

const decided = good.requirements.filter((q) => q.verdict !== 'unverified');
const declared = good.requirements.filter((q) => q.verdict === 'unverified');
check('it DECIDES five of them over a page that satisfies what it can check',
  decided.length === 5, decided.map((q) => q.requirement_id + ':' + q.verdict).join(' '));
/* FOUR of the five pass and the fifth is a decided FAILURE, and that
   is the honest shape of this fixture rather than a defect of it: the
   page carries no HMAC-signed manifest, so L3-cc540e31 is decidably
   false. A fixture built to make every decided requirement pass would
   have had to claim level 3, and the first version of this assertion
   expected five passes for exactly that un-thought-through reason. */
check('the four it decides at levels 1 and 2 pass on this fixture',
  decided.filter((q) => q.level <= 2).every((q) => q.verdict === 'pass'),
  decided.filter((q) => q.level <= 2 && q.verdict !== 'pass').map((q) => q.requirement_id).join(' '));
check('and the fifth is a DECIDED failure: no manifest here is HMAC-signed',
  decided.some((q) => q.requirement_id === 'L3-cc540e31' && q.verdict === 'fail'),
  JSON.stringify(decided.map((q) => q.requirement_id + ':' + q.verdict)));
check('it DECLARES the other six, never assumes them',
  declared.length === 6, declared.map((q) => q.requirement_id).join(' '));
check('and every declaration carries a reason naming the mechanism',
  declared.every((q) => typeof q.detail === 'string' && q.detail.length > 40),
  JSON.stringify(declared.map((q) => (q.detail || '').slice(0, 40))));

/* The three families of reason, each asserted by its own shape: a
   human judgement, a behavioural check, and the one this mode
   declares for a reason of its own. */
const byId = {};
for (const q of good.requirements) byId[q.requirement_id] = q;
check('a human judgement says no TOOL can decide it',
  /not decidable by a tool/.test(byId['L1-dd0bd4a0'].detail),
  byId['L1-dd0bd4a0'].detail);
check('a behavioural requirement says the page has to be DRIVEN',
  /drive/.test(byId['L1-7bd8a7a0'].detail), byId['L1-7bd8a7a0'].detail);
check('and the probe requirement says a synthesised document would be measuring the stub',
  /stub/.test(byId['L3-4bdc1b16'].detail) && /probe/.test(byId['L3-4bdc1b16'].detail),
  byId['L3-4bdc1b16'].detail);
check('the probe requirement is declared even though the contract calls it static',
  byId['L3-4bdc1b16'].check === 'static' && byId['L3-4bdc1b16'].verdict === 'unverified',
  byId['L3-4bdc1b16'].check + '/' + byId['L3-4bdc1b16'].verdict);

/* The level: this fixture must NOT reach one, and the honest reason is
   that three of the four level-1 requirements are not decidable here.
   A fixture that "reached level 1" would mean the mode overreached. */
check('no conformance level is asserted from Node, and that is correct',
  good.level.level === null, JSON.stringify(good.level));
const l1 = good.by_level.filter((x) => x.level === 1)[0];
check('level 1 is not refused either: nothing decidable fails',
  l1.failed.length === 0, JSON.stringify(l1));
check('and the report says which of its four it could not decide',
  l1.not_decidable.length === 3, JSON.stringify(l1.not_decidable));

/* The page was RUN, which is what separates this mode from the lint:
   the fixture builds its manifest with a helper function, so a reader
   of the literal would have found nothing. */
check('the page own scripts ran in the sandbox',
  good.scripts.some((x) => x.ran), JSON.stringify(good.scripts));
check('and the runtime was not mounted twice',
  good.scripts.some((x) => /already mounted/.test(x.skipped || '')),
  JSON.stringify(good.scripts));
check('the manifest built by a HELPER was seen, which a literal reader would have missed',
  byId['L1-bb23d963'].verdict === 'pass' && /1 manifest/.test(byId['L1-bb23d963'].detail),
  byId['L1-bb23d963'].detail);

/* The identity check has TWO belts and until 2026-11-27 only one of
   them was measured. The first is the resolved path: the page loads the
   same file this mode already mounted. The second is the NAME, and it is
   the only one that catches a page loading a DIFFERENT file called
   nac.js -- a vendored copy, a bundle, a stub. That second belt matched
   the separator with a character class holding the POSIX one alone, so
   on Windows it never fired: the impostor RAN inside the sandbox and
   threw away the registration the page had just made, and the report
   would have described the clobbered instance without saying so.

   It was invisible to the RED case at the bottom of this file, which
   disabled the first clause of an OR while the second kept the
   behaviour -- so the proof was green on Windows, red on Linux, and
   proved the dedupe on neither. Found by the deploy of the 2.8.0,
   whose runner is Linux. These three assertions are what that costs. */
const vendored = await harness.harnessDecide(path.join(FIX, 'vendored-runtime-name'), {});
const vendoredSkips = (vendored.scripts || []).filter((x) => /already mounted/.test(x.skipped || ''));
check('a file merely NAMED nac.js is skipped as well, which only the name can catch',
  vendored.ok === true && vendoredSkips.length === 2,
  JSON.stringify((vendored.scripts || []).map((x) => x.src + ' -> ' + (x.skipped || (x.ran ? 'ran' : '?')))));
check('and the one the name caught is the local copy, not the runtime this mode mounted',
  vendoredSkips.some((x) => x.src === 'nac.js'),
  JSON.stringify(vendoredSkips.map((x) => x.src)));
check('so what the page registered SURVIVED instead of being thrown away',
  vendored.ok === true
    && vendored.requirements.some((q) => q.requirement_id === 'L1-bb23d963' && q.verdict === 'pass'),
  vendored.ok ? JSON.stringify(vendored.by_level[0]) : vendored.error);

/* ==================================================================
   3. The negative controls.
   ================================================================== */
const none = await harness.harnessDecide(path.join(FIX, 'no-manifest'), {});
check('a page with NO manifest is decided, not shrugged at',
  none.ok && none.requirements.some((q) => q.requirement_id === 'L1-bb23d963' && q.verdict === 'fail'),
  none.ok ? JSON.stringify(none.by_level[0]) : none.error);
check('and level 1 is refused naming that requirement',
  none.by_level[0].failed.indexOf('L1-bb23d963') >= 0,
  JSON.stringify(none.by_level[0]));

const ghost = await harness.harnessDecide(path.join(FIX, 'dangling'), {});
check('an advertised id nothing paints is REPORTED as unresolved',
  ghost.ok && ghost.unresolved_advertised.indexOf('ghost.delete') >= 0,
  JSON.stringify(ghost.unresolved_advertised));
check('and it makes the click requirement decidably FALSE, not undecidable',
  ghost.requirements.some((q) => q.requirement_id === 'L1-1f78457d' && q.verdict === 'fail'),
  JSON.stringify(ghost.requirements.filter((q) => q.requirement_id === 'L1-1f78457d')));
check('while the same requirement stays undecidable when everything resolves',
  byId['L1-1f78457d'].verdict === 'unverified', byId['L1-1f78457d'].verdict);

/* ==================================================================
   4. One decider table, two observers.
   ================================================================== */
check('the harness mode uses the decider table the browser mode exports',
  typeof urlMode.DECIDERS === 'object'
    && urlMode.IMPLEMENTED_DECIDERS.length >= 6,
  JSON.stringify(urlMode.IMPLEMENTED_DECIDERS));
check('and the observer too, not a copy of it',
  typeof urlMode.pageObservation === 'function',
  typeof urlMode.pageObservation);
{
  /* The strongest form of that claim: every decider the mode used is a
     name the shared table publishes. */
  const used = good.requirements.map((q) => q.decided_by).filter(Boolean)
    .map((d) => String(d).replace(/^resolution \(the negative half of (.*)\)$/, '$1'));
  check('every decider the mode credited is one the shared table declares',
    used.every((d) => urlMode.IMPLEMENTED_DECIDERS.indexOf(d) >= 0),
    JSON.stringify(used));
}

/* ==================================================================
   5. The other two modes did not move.
   ================================================================== */
{
  const plain = runCli('validate ' + JSON.stringify(path.join(FIX, 'conforming')));
  check('the static directory mode still answers what it answered',
    /NOT DECIDABLE IN THIS MODE/.test(plain.out), plain.out.slice(-200));
  check('and it still reports the files it read',
    /Files read: [1-9]/.test(plain.out), plain.out.slice(0, 200));

  const h = runCli('validate ' + JSON.stringify(path.join(FIX, 'conforming')) + ' --harness');
  check('the harness mode never prints the sentence it exists to replace',
    !/NOT DECIDABLE IN THIS MODE/.test(h.out), h.out.slice(-300));
  check('and it exits 0 when nothing decidable fails at level 1',
    h.code === 0, 'exit=' + h.code);

  const hb = runCli('validate ' + JSON.stringify(path.join(FIX, 'no-manifest')) + ' --harness');
  check('a page that is not even level 1 exits non-zero',
    hb.code === 1, 'exit=' + hb.code);
  check('and says which requirement refused it',
    /L1-bb23d963/.test(hb.out), hb.out.slice(-300));

  const hr = runCli('validate ' + JSON.stringify(path.join(FIX, 'conforming'))
    + ' --harness --requirements');
  const lines = hr.out.split('\n').filter((l) => /^\[(DECIDED|NOT-DECIDABLE)/.test(l));
  check('--requirements prints exactly eleven verdict lines',
    lines.length === 11, String(lines.length));
  check('and every one of the eleven requirement ids appears',
    allReqs.every((r) => hr.out.indexOf(r.id) >= 0),
    JSON.stringify(allReqs.filter((r) => hr.out.indexOf(r.id) < 0).map((r) => r.id)));

  const hj = runCli('validate ' + JSON.stringify(path.join(FIX, 'conforming')) + ' --harness --json');
  let parsed = null;
  try { parsed = JSON.parse(hj.out); } catch (_) { parsed = null; }
  check('--harness --json emits parseable JSON with the breakdown',
    parsed && parsed.mode === 'harness' && Array.isArray(parsed.requirements)
      && parsed.requirements.length === 11,
    parsed ? parsed.mode : hj.out.slice(0, 200));
  check('and it carries the page it mounted and the runtime it mounted',
    parsed && typeof parsed.page === 'string' && typeof parsed.runtime_version === 'string',
    parsed ? JSON.stringify({ p: parsed.page, v: parsed.runtime_version }) : 'unparsed');

  /* A URL with --harness is refused rather than silently ignored: the
     browser mode decides MORE, not less. */
  const hu = runCli('validate https://example.org --harness');
  check('--harness pointed at a URL is refused, pointing at the better mode',
    hu.code === 2 && /--drive/.test(hu.out), 'exit=' + hu.code + ' ' + hu.out.slice(0, 160));

  /* And the help names the mode, because a mode nobody can find is a
     mode that does not exist. */
  const help = runCli('--help');
  check('the help names --harness and --requirements',
    /--harness/.test(help.out) && /--requirements/.test(help.out), help.out.slice(0, 400));
  /* PND-167: the mode runs the page inside a Node vm, and the file that
     implements it has said so in capitals since the day it was written.
     What was missing was the warning in the two places an adopter reads
     -- and "sandbox with no network" on its own reads as containment,
     which a vm does not provide. */
  check('and it warns that a vm is not a security boundary',
    /not a security boundary/i.test(help.out) && /do not trust/i.test(help.out),
    help.out.slice(0, 600));
  const readme = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'README.md'),
    'utf8');
  check('and the published README carries the same warning',
    /not a[\s\S]{0,40}security boundary/i.test(readme) && /HTML you trust/i.test(readme),
    readme.slice(0, 200));
  check('and warns that the mode EXECUTES the page',
    /RUN THE PAGE SCRIPTS/i.test(help.out) || /executes the page/i.test(help.out),
    help.out.slice(0, 1200));
}

/* ==================================================================
   6. RED. One real mutation each, in the mode's own bytes, in memory.
   ================================================================== */
const SRC = path.join(DIST, 'cli-harness.mjs');
const ORIGINAL = fs.readFileSync(SRC, 'utf8');

async function red(label, mutate, probe) {
  const mutated = mutate(ORIGINAL);
  if (mutated === ORIGINAL) {
    check('RED ' + label, false, 'the mutation matched nothing: the case stopped testing anything');
    return;
  }
  /* Written to a sibling file, never over the artefact: a suite that
     edits dist/ in place and crashes leaves the package broken. */
  const tmp = path.join(DIST, '.cli-harness-mutant.mjs');
  fs.writeFileSync(tmp, mutated);
  let outcome;
  try {
    const mod = await import(url.pathToFileURL(tmp).href + '?v=' + Date.now());
    outcome = await probe(mod);
  } catch (e) {
    outcome = { red: true, why: 'threw: ' + String(e.message).slice(0, 80) };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  check('RED ' + label, outcome && outcome.red === true,
    outcome ? outcome.why : 'the mutation changed nothing observable');
}

await red('the mode stops declaring the undecidable and claims them all',
  (s) => s.replace('const NOT_DECIDABLE_HERE = {', 'const NOT_DECIDABLE_HERE = {};\nconst _dead = {'),
  async (mod) => {
    const r = await mod.harnessDecide(path.join(FIX, 'conforming'), {});
    const d = r.requirements.filter((q) => q.verdict !== 'unverified').length;
    return { red: d !== 5, why: 'it still decided exactly 5 (' + d + ')' };
  });

await red('the page scripts stop running, so the manifest is never seen',
  (s) => s.replace("      vm.runInContext(code, sandbox, { filename: label });",
                   "      void code;"),
  async (mod) => {
    const r = await mod.harnessDecide(path.join(FIX, 'conforming'), {});
    return { red: !r.ok || r.requirements.some((q) => q.requirement_id === 'L1-bb23d963'
      && q.verdict !== 'pass'), why: 'the manifest was still registered' };
  });

await red('an unresolved advertised id stops being a decided failure',
  (s) => s.replace("      } else if (r.decider === 'click_resolves_and_lands' && unresolved.length) {",
                   "      } else if (false) {"),
  async (mod) => {
    const r = await mod.harnessDecide(path.join(FIX, 'dangling'), {});
    return { red: !r.requirements.some((q) => q.requirement_id === 'L1-1f78457d' && q.verdict === 'fail'),
             why: 'it was still decided FAIL' };
  });

/* The mutation disables the WHOLE condition, both belts, and does it
   with a pattern that does not restate the name regex -- the earlier
   version prefixed "false &&" to the first clause only, which under
   JavaScript precedence reads (false && A) || B, so the second belt
   kept skipping the script and the case was green while proving
   nothing. On Linux the same mutation WAS red, for the opposite
   reason: there the second belt matched, so the first was never
   load-bearing. One mutation, two platforms, two wrong answers. */
await red('the runtime is mounted twice, throwing away what the page registered',
  (s) => {
    /* Both belts at once, by slicing instead of by a pattern that would
       have to restate the name regex and would rot with it. */
    const a = s.indexOf('      if (path.resolve(abs) === path.resolve(runtimeSource)');
    const t = s.indexOf('.test(abs)) {', a);
    if (a < 0 || t < 0) return s;
    return s.slice(0, a) + '      if (false) {' + s.slice(t + 13);
  },
  async (mod) => {
    const r = await mod.harnessDecide(path.join(FIX, 'conforming'), {});
    const skipped = (r.scripts || []).some((x) => /already mounted/.test(x.skipped || ''));
    return { red: !skipped, why: 'the runtime script was still skipped' };
  });

await red('the markup is not parsed, so nothing resolves',
  (s) => s.replace('  const tree = parsed.root.kids.map(toFactory).filter(Boolean);',
                   '  const tree = [];'),
  async (mod) => {
    const r = await mod.harnessDecide(path.join(FIX, 'conforming'), {});
    /* With no tree the advertised ids resolve to nothing, so the click
       requirement becomes a decided failure -- which is the mode
       working, and proves the parse is load-bearing. */
    return { red: !r.ok || r.painted === 0
      || r.requirements.some((q) => q.requirement_id === 'L1-1f78457d' && q.verdict === 'fail'),
      why: 'the page still resolved ' + r.painted + ' id(s)' };
  });

/* ------------------------------------------------------------------ */
console.log('');
if (failures.length) {
  console.error('CLI-HARNESS FAIL -- ' + failures.length + ' of ' + (passed + failures.length));
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('CLI-HARNESS PASS -- ' + passed + ' checks');
