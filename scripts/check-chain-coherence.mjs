#!/usr/bin/env node
/* =====================================================================
   check-chain-coherence.mjs -- refuse a tree where the two definitions
   of "the battery" disagree.

   WHY THIS EXISTS. This project has no test environment: production is
   the only destination (owner decision), so the chain in
   .github/workflows/deploy.yml IS the characterisation battery, and
   `npm run check:release` is what you run before you push. Those are
   two hand-maintained lists of the same thing, and measured
   2026-11-24 they had drifted in both directions at once:

     - six gates ran ONLY in CI -- test-integrity-gate,
       test-validate-global, test-contract-api, test-contract-api-http,
       test-translations-gate, test-stylesheet-links -- so
       `check:release` came back green over a tree CI would refuse;
     - two ran ONLY locally -- build-spec-translations,
       test-spec-translations -- so CI deployed a tree the local gate
       would have refused;
     - the runtime's own battery (then 453 assertions, now 564) was in
       NEITHER, running only inside `prepublishOnly` or by hand;
     - and so was check-tree-links, the gate that found 67 dead
       internal references.

   Every one of those is the same failure: two places writing down the
   same fact, which is audit N-17's lesson with a different subject.
   The remedy here cannot be "keep one list" -- CI needs steps that
   only mean something against a deployed server, and a local run has
   no server to ask -- so instead the disagreement is made VISIBLE and
   has to be declared in writing.

   WHAT THIS CHECKS.
     1. every pre-deploy step in deploy.yml is also in check:release
     2. every step in check:release is also pre-deploy in deploy.yml
     3. a step that legitimately sits on one side only is named below
        with the reason, and the reason is not empty
     4. no declared exception is stale (naming something that no
        longer runs anywhere)

   Its red is scripts/test-chain-coherence.mjs.

   Usage:  node scripts/check-chain-coherence.mjs [--survey]
   Exit:   0 the two chains agree, 1 they do not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SURVEY = process.argv.includes('--survey');

/* Steps that run in CI AFTER the upload, and therefore cannot be part
   of a pre-push local gate: they interrogate the live server. The
   value is the reason, and the gate READS it -- an empty one fails. */
export const POST_DEPLOY_ONLY = {
  'scripts/smoke-live-landing.mjs':
    'asserts what the SERVER returns for the tree just uploaded; before the upload the same script runs as --selftest, and that half IS in check:release',
  'scripts/verify-contract-api.mjs':
    'fetches the published contract chain from the host and witnesses its head against this repository; there is no host to ask before the upload',
  'scripts/verify-deploy-mirror.mjs':
    'compares what the SERVER holds against the tree that was just uploaded, over the same SSH connection the upload used (PND-158). There is no server mirroring anything before the upload; the half that CAN be measured beforehand is scripts/test-deploy-mirror.mjs, with local directories and no SSH, and that half IS in check:release',
  'scripts/npm-publish-if-new.mjs':
    'PUBLISHES the package (PND-067 criterion 1, D-32): it is the second door of the delivery contract and it runs after the first, so a failed deploy publishes nothing. It cannot be part of a pre-push gate for the obvious reason -- a local run would publish from a laptop, which is the very thing this job replaced',
};

/* Steps that run locally only, with the reason. Keep this empty if you
   can: an entry here is a gate CI does not enforce. */
export const LOCAL_ONLY = {
};

/* Chain steps that are not `node <script>`, and how to recognise them
   on each side. */
export const COMPOUND_STEPS = {
  'runtime battery': {
    match: /npm --prefix runtime test|cd runtime && npm (ci && npm )?test/,
    why: 'the publishable runtime own battery, 564 assertions across 22 suites',
  },
};

export function stepsOfReleaseScript(pkgJson) {
  const script = (pkgJson.scripts && pkgJson.scripts['check:release']) || '';
  return {
    scripts: [...script.matchAll(/node\s+((?:scripts|e2e)\/[A-Za-z0-9._-]+\.mjs)/g)].map((m) => m[1]),
    compound: Object.entries(COMPOUND_STEPS)
      .filter(([, c]) => c.match.test(script))
      .map(([name]) => name),
    raw: script,
  };
}

export function stepsOfWorkflow(yml) {
  /* The upload is the dividing line: everything before it gates the
     deploy, everything after it inspects the result. */
  const marker = yml.indexOf('Stage files for upload');
  if (marker < 0) {
    throw new Error('cannot find the "Stage files for upload" step in deploy.yml -- this gate splits the chain on it and refuses to guess');
  }
  const before = yml.slice(0, marker);
  const after = yml.slice(marker);
  const grab = (s) => [...s.matchAll(/node\s+((?:scripts|e2e)\/[A-Za-z0-9._-]+\.mjs)/g)].map((m) => m[1]);
  return {
    pre: grab(before),
    post: grab(after),
    preCompound: Object.entries(COMPOUND_STEPS)
      .filter(([, c]) => c.match.test(before))
      .map(([name]) => name),
  };
}

function uniq(a) { return [...new Set(a)]; }

export function disagreements(pkg, yml) {
  const rel = stepsOfReleaseScript(pkg);
  const wf = stepsOfWorkflow(yml);

  const relSet = new Set(rel.scripts);
  const preSet = new Set(wf.pre);
  const postSet = new Set(wf.post);

  const problems = [];

  /* 1. in CI before the deploy, not in the pre-push gate */
  for (const s of uniq(wf.pre)) {
    if (!relSet.has(s) && !(s in LOCAL_ONLY)) {
      problems.push('runs in CI before the deploy but not in check:release: ' + s);
    }
  }
  /* 2. in the pre-push gate, nowhere in the deploy chain */
  for (const s of uniq(rel.scripts)) {
    if (!preSet.has(s)) {
      if (s in POST_DEPLOY_ONLY && postSet.has(s)) continue;  /* the --selftest half */
      problems.push('runs in check:release but nowhere in the deploy chain: ' + s);
    }
  }
  /* 3. a post-deploy step has to say why it is one */
  for (const s of uniq(wf.post)) {
    if (!(s in POST_DEPLOY_ONLY)) {
      problems.push('runs after the deploy with no declared reason: ' + s + ' (add it to POST_DEPLOY_ONLY)');
    } else if (String(POST_DEPLOY_ONLY[s]).trim().length < 20) {
      problems.push('declared post-deploy-only with no real reason: ' + s);
    }
  }
  /* 4. and a declaration cannot outlive what it was about */
  for (const s of Object.keys(POST_DEPLOY_ONLY)) {
    if (!postSet.has(s) && !preSet.has(s) && !relSet.has(s)) {
      problems.push('declared post-deploy-only but runs nowhere: ' + s);
    }
  }
  for (const s of Object.keys(LOCAL_ONLY)) {
    if (!relSet.has(s)) {
      problems.push('declared local-only but not in check:release: ' + s);
    }
    if (String(LOCAL_ONLY[s]).trim().length < 20) {
      problems.push('declared local-only with no real reason: ' + s);
    }
  }
  /* 5. the compound steps, on both sides or neither */
  for (const [name, c] of Object.entries(COMPOUND_STEPS)) {
    const inRel = rel.compound.includes(name);
    const inPre = wf.preCompound.includes(name);
    if (inRel !== inPre) {
      problems.push('"' + name + '" (' + c.why + ') runs in '
        + (inRel ? 'check:release but not in the deploy chain' : 'the deploy chain but not in check:release'));
    } else if (!inRel && !inPre) {
      problems.push('"' + name + '" (' + c.why + ') runs in neither chain');
    }
  }
  return { problems, rel, wf };
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
  const { problems, rel, wf } = disagreements(pkg, yml);

  console.log('chain coherence -- check:release names ' + uniq(rel.scripts).length
    + ' script(s); the deploy chain names ' + uniq(wf.pre).length
    + ' before the upload and ' + uniq(wf.post).length + ' after');

  if (problems.length === 0) {
    console.log('  the two definitions of the battery agree');
    return 0;
  }
  console.log('  ' + problems.length + ' disagreement(s):');
  for (const p of problems) console.log('    - ' + p);
  if (SURVEY) {
    console.log('\n--survey: reporting only, not failing');
    return 0;
  }
  console.log('\nChain coherence gate FAILED: the pre-push gate and the deploy chain are not the same battery.');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
export { main };
