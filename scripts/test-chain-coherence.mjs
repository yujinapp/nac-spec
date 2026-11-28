#!/usr/bin/env node
/* =====================================================================
   test-chain-coherence.mjs -- the red of
   scripts/check-chain-coherence.mjs.

   A gate nobody has seen fail is not a gate. This one rebuilds, in
   memory, each of the FOUR disagreements that were really in the tree
   on 2026-11-24 and refuses to pass unless the gate names each one:

     1. a gate that runs in CI before the deploy and not in the
        pre-push `check:release` -- there were six of these, so
        `check:release` came back green over a tree CI would refuse;
     2. a gate that runs in `check:release` and nowhere in the deploy
        chain -- there were two, so CI deployed a tree the local gate
        would have refused;
     3. the runtime's own battery, which ran in NEITHER;
     4. a step that runs after the upload without declaring why it has
        to -- the escape hatch, left undeclared.

   And it pins the three things the gate must NOT complain about,
   because a gate that cries wolf gets switched off: the two genuinely
   post-deploy steps that are declared with a reason, the SAME script
   appearing pre-deploy as --selftest and post-deploy against the live
   server, and a step named twice in one chain for a real reason.

   The last case is the gate's own honesty: a workflow it cannot split
   must throw rather than report on the half it managed to read. That
   is the defect the mount gate had -- it bounded a tag at the first
   `>` and printed PASSED over the pages it never read.

   Usage:  node scripts/test-chain-coherence.mjs
   Exit:   0 the gate sees every disagreement and stays quiet elsewhere
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { disagreements, stepsOfWorkflow } from './check-chain-coherence.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}

/* A workflow shaped like the real one: a few gates, the upload, then
   the two live checks. Only the parts this gate reads. */
function workflow(preSteps, postSteps) {
  const step = (cmd) => '      - name: step\n        run: ' + cmd + '\n';
  return 'jobs:\n  deploy:\n    steps:\n'
    + preSteps.map(step).join('')
    + '      - name: Stage files for upload\n        run: rsync -a ./ _deploy_stage/\n'
    + postSteps.map(step).join('');
}
function pkgWith(chain) {
  return { scripts: { 'check:release': chain.join(' && ') } };
}

const DECLARED_POST = [
  'node scripts/smoke-live-landing.mjs --base https://yujin.app/nac-spec/ --retries 3',
  'node scripts/verify-contract-api.mjs --expect-head-from-repo',
  /* The publisher (PND-067 criterion 1, D-32). Every entry of
     POST_DEPLOY_ONLY has to appear in a fixture that is supposed to
     AGREE: rule 4 of the gate refuses a declaration that outlives what
     it was about, and from inside a fixture a real declaration looks
     exactly like a stale one. That rule is the reason this line exists,
     and it is also what caught its absence. */
  'node scripts/npm-publish-if-new.mjs',
  /* The mirror verifier (PND-158). Same rule 4, and it caught this one
     the same way: declaring it in POST_DEPLOY_ONLY without adding it
     here turned the two AGREEING fixtures red with "declared
     post-deploy-only but runs nowhere". */
  'node scripts/verify-deploy-mirror.mjs --src _deploy_stage/ --dst user@host:/path/',
];
/* The shape that agrees: same scripts both sides, the battery in both,
   the --selftest half locally, the live half after the upload. */
const AGREEING_PRE = [
  'node scripts/build-integrity.mjs',
  'node scripts/check-mount-path.mjs',
  'npm --prefix runtime test',
];
const AGREEING_REL = [
  'node scripts/build-integrity.mjs',
  'node scripts/check-mount-path.mjs',
  'node scripts/smoke-live-landing.mjs --selftest',
  'npm --prefix runtime test',
];

console.log('chain coherence red -- the four disagreements of 2026-11-24');

/* ---- 1. a gate only CI runs ---------------------------------------- */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL),
    workflow(AGREEING_PRE.concat(['node scripts/test-contract-api.mjs']), DECLARED_POST));
  ok('defect 1: a gate that runs only in CI is reported',
    problems.some((p) => p.includes('not in check:release')
      && p.includes('test-contract-api.mjs')),
    JSON.stringify(problems));
}

/* ---- 2. a gate only the local chain runs --------------------------- */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL.concat(['node scripts/test-spec-translations.mjs'])),
    workflow(AGREEING_PRE, DECLARED_POST));
  ok('defect 2: a gate that runs only in check:release is reported',
    problems.some((p) => p.includes('nowhere in the deploy chain')
      && p.includes('test-spec-translations.mjs')),
    JSON.stringify(problems));
}

/* ---- 3. the runtime battery in neither chain ----------------------- */
{
  const relNoBattery = AGREEING_REL.filter((s) => !s.includes('runtime test'));
  const preNoBattery = AGREEING_PRE.filter((s) => !s.includes('runtime test'));
  const { problems } = disagreements(
    pkgWith(relNoBattery), workflow(preNoBattery, DECLARED_POST));
  ok('defect 3: the runtime battery running in neither chain is reported',
    problems.some((p) => p.includes('runtime battery') && p.includes('neither')),
    JSON.stringify(problems));
}

/* ...and in only one of them, which is the half-fix. */
{
  const preNoBattery = AGREEING_PRE.filter((s) => !s.includes('runtime test'));
  const { problems } = disagreements(
    pkgWith(AGREEING_REL), workflow(preNoBattery, DECLARED_POST));
  ok('defect 3b: the battery in check:release but not in the deploy chain is reported',
    problems.some((p) => p.includes('runtime battery')
      && p.includes('not in the deploy chain')),
    JSON.stringify(problems));
}

/* ---- 4. an undeclared post-deploy step ----------------------------- */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL),
    workflow(AGREEING_PRE, DECLARED_POST.concat(['node scripts/build-sitemap.mjs'])));
  ok('defect 4: a post-deploy step with no declared reason is reported',
    problems.some((p) => p.includes('no declared reason')
      && p.includes('build-sitemap.mjs')),
    JSON.stringify(problems));
}

console.log('and the things it must stay quiet about');

/* The agreeing shape produces nothing at all. */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL), workflow(AGREEING_PRE, DECLARED_POST));
  ok('an agreeing pair of chains produces no finding',
    problems.length === 0, JSON.stringify(problems));
}

/* The same script pre-deploy as --selftest and post-deploy for real. */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL), workflow(AGREEING_PRE, DECLARED_POST));
  ok('smoke-live-landing counted once pre-deploy (--selftest) and once after',
    !problems.some((p) => p.includes('smoke-live-landing')),
    JSON.stringify(problems));
}

/* A step named twice on one side is not a disagreement with the other. */
{
  const { problems } = disagreements(
    pkgWith(AGREEING_REL),
    workflow(AGREEING_PRE.concat(['node scripts/build-integrity.mjs']), DECLARED_POST));
  ok('a gate listed twice in one chain is not reported as a drift',
    problems.length === 0, JSON.stringify(problems));
}

console.log('and the gate refuses what it cannot read');

/* A workflow with no upload step: the gate cannot tell a pre-deploy
   gate from a post-deploy inspection, so it must throw rather than
   report on half the file. */
{
  let threw = false;
  try {
    stepsOfWorkflow('jobs:\n  deploy:\n    steps:\n      - run: node scripts/build-integrity.mjs\n');
  } catch (e) {
    threw = /Stage files for upload/.test(e.message);
  }
  ok('a workflow with no upload step is refused, not half-read', threw);
}

/* And the positive control that matters most: the REAL tree agrees.
   Without this the suite could pass against fixtures while the thing
   it guards is broken. */
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
  const { problems } = disagreements(pkg, yml);
  ok('positive control: the two chains of this repository agree right now',
    problems.length === 0, JSON.stringify(problems));
}

console.log(failures === 0
  ? '\nchain coherence red: PASSED -- the gate sees every drift and nothing else'
  : '\nchain coherence red: FAILED -- ' + failures + ' assertion(s)');
process.exit(failures === 0 ? 0 : 1);
