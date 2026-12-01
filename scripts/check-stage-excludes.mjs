#!/usr/bin/env node
/* =====================================================================
   check-stage-excludes.mjs -- what git refuses to track is what the
   site must not publish, and this confronts the two lists that say so.
   (PND-185 + PND-186, 2026-12-01)

   WHY THIS EXISTS, measured and not argued. On 2026-12-01 the deploy
   of run 46558088366 went RED and the mirror verifier named exactly
   one path:

     FAIL  the server does NOT hold the tree that was just uploaded.
       1 path(s) differ:
         <fc.T......  .tmp/npm-gate-witness-index

   That file is a scratch git index written by
   scripts/test-npm-publication-gate.mjs, and `.tmp/` is in
   .gitignore. The staging rsync of deploy.yml did not exclude it, so
   it went up with the site. Verified from outside, as a visitor:

     curl -o /dev/null -w "%{http_code}" \
       https://yujin.app/nac-spec/.tmp/npm-gate-witness-index
     200

   The defect was never that file. It was that .gitignore and the
   staging exclude list are TWO HAND-MAINTAINED LISTS OF THE SAME
   FACT -- "this is not part of the artifact" -- and nothing had ever
   put them side by side. Measured that day: .gitignore named 23
   patterns and the stage excluded 5 of them. Among the ones left out
   were .env, *.pem, *.key and .nac3-keys/, which are in .gitignore
   precisely because they are secrets.

   HONESTY ABOUT WHAT WAS AND WAS NOT MEASURED. The scratch leak is
   MEASURED: the chain itself creates .tmp/ during a run and the URL
   above answered 200. The secret-file leak is BELIEVED, not
   measured: a CI checkout comes out of git, so those files do not
   exist on the runner, and the contract signing key lives outside
   this repository by design (PND-034 option A). The exposure it
   closes is a deploy run from a machine where one of those files
   landed in the tree.

   WHAT THIS CHECKS, both directions, same shape as every other
   frontier of this chain:
     1. every .gitignore pattern is excluded from the stage, or is
        covered by a broader exclude declared below WITH its reason,
        or is declared as published on purpose WITH its reason;
     2. every stage exclude either corresponds to a .gitignore
        pattern or is declared below with its reason -- so the next
        hand-added exclude has to say why it is there;
     3. no declaration below is stale (naming a pattern or an exclude
        that no longer exists);
     4. no step of the workflow pipes a command into another without
        `set -o pipefail`. That is PND-186 and it is the same subject:
        deploy.yml ended the upload with `2>&1 | tail -40`, the step
        shell is `bash -e` which does NOT imply pipefail, so the
        pipeline status was tail's and the upload step could not go
        red. Receipt: sh -c 'set -e; false | tail -1; echo $?' -> 0.

   Its red is scripts/test-stage-excludes.mjs.

   Usage:  node scripts/check-stage-excludes.mjs [--survey]
   Exit:   0 the two lists agree, 1 they do not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* ---- THE DECLARATIONS. One place, and the gate reads them. -------- */

/**
 * A .gitignore pattern that no exclude names literally, because a
 * broader exclude already covers it. The value is the covering
 * exclude plus the reason; an empty reason fails.
 */
export const COVERED_BY = {
  'runtime/node_modules/': {
    exclude: 'node_modules/',
    why: 'an rsync pattern with no leading slash matches a directory of that name at ANY depth, so the unanchored node_modules/ exclude already covers the one inside runtime/',
  },
  'packages/nac-canvas-studio/dist/': {
    exclude: '/packages/',
    why: 'the whole packages/ tree is out of the site -- those are adoption apps you run locally, so the studio bundle inside it cannot be reached',
  },
};

/**
 * A .gitignore pattern that IS published on purpose. Empty today, and
 * the point of the slot is that filling it costs a written reason
 * instead of a silent omission.
 */
export const PUBLISHED_ON_PURPOSE = {};

/**
 * A stage exclude that does NOT come from .gitignore. Every one of
 * these is a tracked file or directory that the site deliberately
 * does not serve, so the reason is the whole content of the decision.
 */
export const NOT_IGNORED_BUT_EXCLUDED = {
  '.git/':
    'the repository itself. Publishing it publishes every version of every file plus the authorship of each commit, which is strictly more than the tree being served.',
  '.github/':
    'the workflow. It names each secret by name and describes the delivery path, host included; none of that is part of the specification.',
  '.gitignore':
    'a build input with nothing to serve, and from 2026-12-01 one half of the frontier THIS gate confronts.',
  '_deploy_stage/':
    'the staging directory itself. Without this the stage nests a copy of the stage, and the copy is whatever the previous run left behind.',
  'IMPLEMENTATION_GUIDE.md':
    'a root-level process document. The hand-maintained residue CLAUDE.md declares: few, at the root, and they have never grown.',
  'NPM_PUBLISH_RUNBOOK.md':
    'a root-level runbook with the publication recipe, including what to do when the registry refuses the token. Operational, not normative.',
  'PERFORMANCE_TEST_PLAN.md':
    'a root-level process document, same class as the guide above.',
  'PROJECT.md':
    'the programming norms of this repository, for whoever writes code here -- not for whoever reads the specification. Owner decision D-01 keeps it as the norms manual and not the map.',
  'PROMO_WEEK_*.md':
    'commercial drafts. They carry a reading the site does not make and a schedule nobody promised.',
  'PENDING_*.md':
    'working notes on what is still broken. Naming this projects own weak spots on the site helps nobody but an attacker.',
  'CLAUDE.md':
    'the session entry point for an AI coding tool. It quotes the owner, it cites the open discrepancies, and it is the one frontier check-prose-numbers.mjs measures -- a process document in every sense.',
  '/e2e/':
    'the end-to-end battery. It runs a real browser against this tree and ships fixtures that deliberately plant malformed markup; serving those fixtures would put an injection payload on the site under a guessable URL.',
  '/packages/':
    'adoption apps you run locally (npm run studio). The published receipt for the same surface is demos/, which vendors nothing.',
  '/.forge/':
    'the local state of the Forge tool: diagnostics, caches and a transcript of sessions. Nothing of this project.',
  '/evidence/':
    'run receipts -- screenshots and logs of each demo. 123 of these were being published until owner decision D-24 (PND-068); they are evidence FOR the repository, not pages OF the site.',
  '_deploy_docs.filter':
    'generated during the deploy by check-docs-publication.mjs --emit-filter and consumed by the staging rsync in the same job. Also in .gitignore, so this entry is belt and braces.',
};

/** The commands whose pipeline status a step must not throw away. */
export const PIPED_INTO = /\|\s*(tail|head|grep|sed|awk|tee|wc|cut|sort|uniq|xargs|jq)\b/;

/* ---- the measurement ------------------------------------------------ */

/** The non-comment, non-blank, non-negated patterns of a .gitignore. */
export function patternsOfGitignore(text) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('!'));
}

/** The steps of the workflow as { name, body }. */
export function stepsOf(yml) {
  const lines = yml.split(/\r?\n/);
  const steps = [];
  let cur = null;
  for (const l of lines) {
    const head = /^\s*- name:\s*(.+?)\s*$/.exec(l);
    if (head) {
      if (cur) steps.push(cur);
      cur = { name: head[1], lines: [] };
      continue;
    }
    if (cur) cur.lines.push(l);
  }
  if (cur) steps.push(cur);
  return steps.map((s) => ({ name: s.name, body: s.lines.join('\n') }));
}

/** The --exclude values of the step that builds the deploy stage. */
export function excludesOfStage(yml) {
  const stage = stepsOf(yml).find((s) => /rsync -a\b[\s\S]*_deploy_stage\//.test(s.body));
  if (!stage) return null;
  return [...stage.body.matchAll(/--exclude='([^']+)'/g)].map((m) => m[1]);
}

/** A pattern is satisfied by an exclude naming it, with or without the anchor. */
const sameRule = (pattern, exclude) =>
  exclude === pattern || exclude === '/' + pattern || exclude.replace(/^\//, '') === pattern;

export function audit({ gitignore, yml }) {
  const problems = [];
  const notes = [];
  const fail = (what, detail) => problems.push({ what, detail });
  const ok = (what, detail) => notes.push({ what, detail });
  const reasonIsEmpty = (why) => !why || why.trim().length < 40;

  const patterns = patternsOfGitignore(gitignore);
  const excludes = excludesOfStage(yml);

  if (!patterns.length) {
    fail('.gitignore declares no pattern',
      'this gate confronts it against the staging exclude list and refuses to guess an empty one');
    return { problems, notes, patterns, excludes };
  }
  if (excludes === null) {
    fail('deploy.yml has no step that builds the deploy stage',
      'this gate looks for an `rsync -a` whose destination is _deploy_stage/. If the staging moved, point this gate at it.');
    return { problems, notes, patterns, excludes };
  }

  /* 1. every ignored pattern is out of the stage. */
  for (const p of patterns) {
    if (excludes.some((e) => sameRule(p, e))) { ok('ignored and excluded', p); continue; }
    const covered = COVERED_BY[p];
    if (covered) {
      if (!excludes.some((e) => e === covered.exclude)) {
        fail('a pattern declared as covered by an exclude that is not there',
          p + ' claims to be covered by ' + covered.exclude + ', and the stage does not exclude that either');
      } else if (reasonIsEmpty(covered.why)) {
        fail('a coverage claim whose reason says nothing',
          p + ' -> ' + covered.exclude + ': "' + (covered.why || '') + '"');
      } else {
        ok('ignored, covered by a broader exclude', p + ' <- ' + covered.exclude);
      }
      continue;
    }
    const onPurpose = PUBLISHED_ON_PURPOSE[p];
    if (onPurpose && !reasonIsEmpty(onPurpose)) { ok('ignored and published on purpose', p); continue; }
    if (onPurpose) {
      fail('a pattern published on purpose with no real reason', p + ': "' + onPurpose + '"');
      continue;
    }
    fail('git refuses to track it and the site publishes it',
      '.gitignore names ' + p + ' and the deploy stage does not exclude it. Measured 2026-12-01 on .tmp/: '
      + 'https://yujin.app/nac-spec/.tmp/npm-gate-witness-index answered 200. Add the exclude to deploy.yml, '
      + 'or declare it in COVERED_BY / PUBLISHED_ON_PURPOSE with the reason.');
  }

  /* 2. every exclude comes from .gitignore or is declared here. */
  for (const e of excludes) {
    if (patterns.some((p) => sameRule(p, e))) continue;
    if (Object.values(COVERED_BY).some((c) => c.exclude === e)) continue;
    const why = NOT_IGNORED_BUT_EXCLUDED[e];
    if (!why) {
      fail('a stage exclude nobody declared',
        'the stage excludes ' + e + ', .gitignore does not name it, and NOT_IGNORED_BUT_EXCLUDED does not either. '
        + 'An exclude that keeps a TRACKED file off the site is a decision and it needs its reason in writing.');
    } else if (reasonIsEmpty(why)) {
      fail('a stage exclude whose reason says nothing', e + ': "' + why + '"');
    } else {
      ok('excluded by decision', e);
    }
  }

  /* 3. nothing declared here is stale. */
  for (const p of Object.keys(COVERED_BY)) {
    if (!patterns.includes(p)) {
      fail('a stale coverage declaration', p + ' is declared in COVERED_BY and .gitignore no longer names it');
    } else if (excludes.some((e) => sameRule(p, e))) {
      fail('a coverage declaration that carries no weight',
        p + ' is declared in COVERED_BY as covered by ' + COVERED_BY[p].exclude
        + ', and the stage already excludes it BY NAME. A declaration the gate never consults is a '
        + 'reason nobody is reading: drop the entry, or drop the literal exclude.');
    }
  }
  for (const p of Object.keys(PUBLISHED_ON_PURPOSE)) {
    if (!patterns.includes(p)) {
      fail('a stale on-purpose declaration', p + ' is declared in PUBLISHED_ON_PURPOSE and .gitignore no longer names it');
    }
  }
  for (const e of Object.keys(NOT_IGNORED_BUT_EXCLUDED)) {
    if (!excludes.includes(e)) {
      fail('a stale exclude declaration', e + ' is declared in NOT_IGNORED_BUT_EXCLUDED and the stage no longer excludes it');
    }
  }

  /* 4. no step throws away the status of a pipeline (PND-186).

     The body is read with its COMMENT lines stripped, and that is not
     cosmetic: the first version of this check passed over a step whose
     pipefail line had been deleted, because the comment ABOVE the line
     explains why pipefail is there and the word was still in the
     file. A gate that accepts prose as the code it is checking is the
     gate that does not exist. */
  for (const s of stepsOf(yml)) {
    const code = s.body.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
    if (!/\brun:/.test(code)) continue;
    if (!PIPED_INTO.test(code)) continue;
    if (/set -o pipefail/.test(code)) { ok('pipeline status kept', s.name); continue; }
    fail('a step pipes a command into another and throws away its status',
      'step "' + s.name + '" has a pipe and no `set -o pipefail`. The step shell is `bash -e`, and -e does NOT '
      + 'imply pipefail: the pipeline status is the LAST command in the pipeline. Receipt: '
      + 'sh -c (set -e; false | tail -1; echo $?) -> 0. That is PND-186: the rsync that uploads the site '
      + 'could not go red.');
  }

  return { problems, notes, patterns, excludes };
}

function main() {
  const survey = process.argv.includes('--survey');
  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
  const res = audit({ gitignore, yml });

  if (survey) {
    for (const n of res.notes) process.stdout.write('  ok    ' + n.what + ': ' + n.detail + '\n');
  }
  if (res.problems.length) {
    process.stderr.write('stage excludes: REFUSED -- ' + res.problems.length + ' finding(s)\n');
    for (const p of res.problems) process.stderr.write('  FAIL  ' + p.what + '\n        ' + p.detail + '\n');
    process.exit(1);
  }
  process.stdout.write('stage excludes OK: ' + res.patterns.length + ' ignored pattern(s) vs '
    + res.excludes.length + ' stage exclude(s), ' + res.notes.length + ' checks, '
    + Object.keys(COVERED_BY).length + ' covered by a broader rule, '
    + Object.keys(PUBLISHED_ON_PURPOSE).length + ' published on purpose\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
