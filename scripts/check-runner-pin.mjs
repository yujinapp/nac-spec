#!/usr/bin/env node
/* =====================================================================
   check-runner-pin.mjs -- the environment the chain is characterised
   against is a declaration like any other, and this confronts it.
   (PND-147, 2026-11-27)

   WHY THIS EXISTS, measured and not argued. On 2026-11-27 the deploy
   of the 2.8.0 publication (run 46036229631) died on its FIRST step,
   before a single gate ran:

     BEWARE: your OS is not officially supported by Playwright
     Cannot install dependencies for ubuntu26.04-x64 with Playwright 1.60.0!
     Error: ERROR: Playwright does not support chromium on ubuntu26.04-x64

   Nothing in the tree had changed. The `ubuntu-latest` label had
   rolled to Ubuntu 26.04 between the last green deploy (2026-11-14)
   and that push. The chain failed CLOSED -- the seven browser steps
   were skipped, the rsync never happened, the live site kept serving
   the previous tree -- which is the behaviour we want. What we do not
   want is what the residue of that incident actually was: the cause
   was INVISIBLE until a deploy fell over, and the project had no
   signal that its environment had moved.

   Every other frontier of this chain works by confronting two
   declarations of the same fact. The environment was the one frontier
   confronted against nothing. This is that confrontation:

     1. the deploy job runs on the PIN declared here, by name. A
        rolling label (`ubuntu-latest`, `macos-latest`) in a job that
        installs a browser is refused on sight -- that is the exact
        defect of 2026-11-27.
     2. any OTHER job may use a rolling label only if it is declared
        below WITH a reason, and the reason is read (an empty one
        fails). Same shape as the exception tables of
        check-chain-coherence.mjs.
     3. the pin carries a REVIEW DATE, and the workflow has to name
        that same date in prose, so a reader of the file sees it. Past
        the date this gate REFUSES and prints the recipe; in the sixty
        days before it, it warns loudly and passes.
     4. the Playwright range this pin was characterised against is
        declared here too. Bumping Playwright without re-running the
        seven browser steps on the pinned image is the move that can
        make the pin a lie, so a drift between the two refuses.

   HONESTY ABOUT THE DATE, because it is the one thing this gate could
   lie about. REVIEW_BY is a date THIS PROJECT chose. It is NOT a
   GitHub announcement and it is not the retirement date of the
   ubuntu-24.04 image -- nobody here knows that date, and inventing it
   would be worse than having no gate. What the date buys is that the
   question gets asked on a schedule instead of being asked by a
   broken deploy.

   Its red is scripts/test-runner-pin.mjs.

   Usage:  node scripts/check-runner-pin.mjs [--survey]
   Exit:   0 the environment agrees with its declaration, 1 it does not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* ---- THE DECLARATION. One place, and the gate reads it. ---------- */

/** The image the browser gates of this chain are characterised against. */
export const PIN = 'ubuntu-24.04';

/** When it was pinned, and by which incident. */
export const PINNED_ON = '2026-11-27';

/** The project's own checkpoint. Not a GitHub date -- see the header. */
export const REVIEW_BY = '2027-05-01';

/** Days before REVIEW_BY where this gate starts warning out loud. */
export const WARN_WINDOW_DAYS = 60;

/** The Playwright range the pin was characterised against. */
export const PLAYWRIGHT_CHARACTERISED = '^1.60.0';

/**
 * Jobs allowed to use a rolling label, with the reason. An entry here
 * is an environment nobody pinned, so the reason has to carry its own
 * weight.
 */
export const ROLLING_ALLOWED = {
  'windows-latest':
    'the Windows battery (PND-148) installs no browser and runs only the runtime suites: it exists to catch a defect that shows on ONE platform, so the image rolling under it is the signal, not the hazard. The moment it needs a browser it gets pinned like the deploy job.',
};

/** The recipe, in one place, because a refusal that does not say what to do gets switched off. */
export const RECIPE = [
  'bump playwright in package.json (today: ' + PLAYWRIGHT_CHARACTERISED + '; check the registry for the stable),',
  're-run the seven browser steps on the NEW image in a branch,',
  'and only then move the pin -- in a commit of its own, never mixed with a publication.',
];

/* ---- the measurement ------------------------------------------------ */

const problems = [];
const notes = [];
const warnings = [];
const fail = (what, detail) => problems.push({ what, detail });
const ok = (what, detail) => notes.push({ what, detail });
const warn = (what, detail) => warnings.push({ what, detail });

const DAY = 24 * 60 * 60 * 1000;

/** Jobs of a workflow as { name, runsOn, body }. Shallow on purpose: this
    file is the only workflow in the tree and a YAML parser is a
    dependency this repository does not have. */
export function jobsOf(yml) {
  const lines = yml.split(/\r?\n/);
  const start = lines.findIndex((l) => /^jobs:\s*$/.test(l));
  if (start < 0) return [];
  const jobs = [];
  let cur = null;
  for (let i = start + 1; i < lines.length; i += 1) {
    const l = lines[i];
    const head = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(l);
    if (head) {
      if (cur) jobs.push(cur);
      cur = { name: head[1], runsOn: null, body: [] };
      continue;
    }
    if (!cur) continue;
    cur.body.push(l);
    const ro = /^\s*runs-on:\s*(\S+)\s*$/.exec(l);
    if (ro && !cur.runsOn) cur.runsOn = ro[1].replace(/['"]/g, '');
  }
  if (cur) jobs.push(cur);
  return jobs;
}

export function daysUntil(dateStr, now) {
  const target = Date.parse(dateStr + 'T00:00:00Z');
  return Math.floor((target - now) / DAY);
}

export function audit({ yml, pkg, now }) {
  problems.length = 0;
  notes.length = 0;
  warnings.length = 0;

  const jobs = jobsOf(yml);
  if (!jobs.length) {
    fail('deploy.yml declares no job', 'this gate splits the workflow on "jobs:" and refuses to guess');
    return { problems, notes, warnings };
  }

  /* 1 + 2. every runs-on is either THE pin or a declared exception. */
  const deployJobs = jobs.filter((j) => j.body.join('\n').includes('playwright install'));
  if (!deployJobs.length) {
    fail('no job installs a browser',
      'this gate exists because the BROWSER steps are what the image breaks. If the install moved, point this gate at it.');
  }
  for (const j of deployJobs) {
    if (j.runsOn !== PIN) {
      fail('the job that installs a browser does not run on the pin',
        'job "' + j.name + '" declares runs-on: ' + (j.runsOn || '(none)') + ', the pin is ' + PIN
        + '. A rolling label here is the verbatim defect of ' + PINNED_ON + '.');
    } else {
      ok('browser job pinned', j.name + ' -> ' + PIN);
    }
  }
  for (const j of jobs) {
    if (!j.runsOn) {
      fail('a job declares no runner', 'job "' + j.name + '" has no runs-on');
      continue;
    }
    if (j.runsOn === PIN) continue;
    const rolling = /-latest$/.test(j.runsOn);
    if (!rolling) { ok('pinned runner', j.name + ' -> ' + j.runsOn); continue; }
    const reason = ROLLING_ALLOWED[j.runsOn];
    if (!reason || !reason.trim()) {
      fail('a rolling runner label with no declared reason',
        'job "' + j.name + '" runs on ' + j.runsOn + '. Pin it, or declare it in ROLLING_ALLOWED with the reason.');
    } else if (reason.trim().length < 40) {
      fail('a rolling runner label whose reason says nothing',
        j.runsOn + ': "' + reason + '" -- an exception needs a reason that carries its own weight.');
    } else {
      ok('rolling label, declared', j.name + ' -> ' + j.runsOn);
    }
  }
  /* A declared exception that nothing uses is as stale as any other. */
  for (const label of Object.keys(ROLLING_ALLOWED)) {
    if (!jobs.some((j) => j.runsOn === label)) {
      fail('a stale rolling-label exception',
        ROLLING_ALLOWED[label] ? label + ' is declared in ROLLING_ALLOWED and no job uses it' : label);
    }
  }

  /* 3. the review date, named in the workflow and not yet past. */
  if (!yml.includes(REVIEW_BY)) {
    fail('the workflow does not name the review date',
      'the pin comment has to carry ' + REVIEW_BY + ' so a reader of deploy.yml sees it without reading this gate');
  } else {
    ok('review date declared in both places', REVIEW_BY);
  }
  const left = daysUntil(REVIEW_BY, now);
  if (left < 0) {
    fail('the pin is past its review date',
      PIN + ' was pinned on ' + PINNED_ON + ' and the review date ' + REVIEW_BY + ' passed '
      + Math.abs(left) + ' day(s) ago. THE RECIPE: ' + RECIPE.join(' '));
  } else if (left <= WARN_WINDOW_DAYS) {
    warn('the pin review is due in ' + left + ' day(s)',
      'on ' + REVIEW_BY + ' this gate starts refusing. THE RECIPE: ' + RECIPE.join(' '));
  } else {
    ok('pin review not due', left + ' day(s) until ' + REVIEW_BY);
  }

  /* 4. Playwright has not moved out from under the characterisation. */
  const declared = (pkg.devDependencies && pkg.devDependencies.playwright)
    || (pkg.dependencies && pkg.dependencies.playwright) || null;
  if (!declared) {
    fail('package.json declares no playwright',
      'the pin is characterised against ' + PLAYWRIGHT_CHARACTERISED + ' and the tree no longer says which one it uses');
  } else if (declared !== PLAYWRIGHT_CHARACTERISED) {
    fail('playwright moved without the pin being re-characterised',
      'package.json says ' + declared + ', this pin was characterised against ' + PLAYWRIGHT_CHARACTERISED
      + '. Re-run the seven browser steps on ' + PIN + ' and then update PLAYWRIGHT_CHARACTERISED here.');
  } else {
    ok('playwright agrees with the characterisation', declared);
  }

  return { problems, notes, warnings };
}

function main() {
  const survey = process.argv.includes('--survey');
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const res = audit({ yml, pkg, now: Date.now() });

  if (survey) {
    for (const n of res.notes) process.stdout.write('  ok    ' + n.what + ': ' + n.detail + '\n');
  }
  for (const w of res.warnings) {
    process.stdout.write('WARN  ' + w.what + '\n      ' + w.detail + '\n');
  }
  if (res.problems.length) {
    process.stderr.write('runner pin: REFUSED -- ' + res.problems.length + ' finding(s)\n');
    for (const p of res.problems) process.stderr.write('  FAIL  ' + p.what + '\n        ' + p.detail + '\n');
    process.exit(1);
  }
  process.stdout.write('runner pin OK: ' + PIN + ' pinned ' + PINNED_ON + ', review ' + REVIEW_BY
    + ' (' + daysUntil(REVIEW_BY, Date.now()) + ' days), playwright ' + PLAYWRIGHT_CHARACTERISED
    + ', ' + res.notes.length + ' checks\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
