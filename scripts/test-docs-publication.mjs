#!/usr/bin/env node
/* =====================================================================
   test-docs-publication.mjs -- behaviour tests for
   scripts/check-docs-publication.mjs.

   WHY. The rule that gate carries is an owner decision taken on
   2026-11-25 (D-24: only the nine documents the site itself points a
   reader at stay public under docs/), and before it the opposite was
   true in production: 60 process documents and 123 pilot captures were
   uploaded on every deploy. A lock for a rule that has never been seen
   refusing is just a second way of writing the rule down, so every
   case here plants ONE real violation in a throwaway tree and asserts
   the gate refuses it AND names what it refused.

   The sandbox is built from the gate's own exported lists rather than
   from a copy of them: a hand-copied list here would rot the first time
   a document is published or de-published.

   Usage:  node scripts/test-docs-publication.mjs
   Exit:   0 every case behaved, 1 any case did not
   ===================================================================== */

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-docs-publication.mjs';
const EXPECTED_CASES = 18;

let passed = 0;
const failures = [];

if (!existsSync(join(ROOT, GATE))) {
  console.log('docs publication gate -- behaviour\n');
  console.log('FAILED   ' + GATE + ' does not exist');
  console.log('         nothing in this tree decides what of docs/ is published, so all '
    + EXPECTED_CASES + ' behaviours are unmet.');
  console.log('');
  console.log('0 passed, ' + EXPECTED_CASES + ' failed');
  process.exit(1);
}

const gate = await import(pathToFileURL(join(ROOT, GATE)).href);
const FAMILIES = gate.PUBLIC_DOC_FAMILIES;
const KNOWN = gate.KNOWN_LINKS_TO_UNPUBLISHED;

/* The deploy workflow, reduced to exactly what the gate reads of it:
   the emit step, the staging step, the filter merge, the directory
   exclusions. Anything the gate does not read is not mirrored, so a
   case about the workflow is about the workflow and not about YAML. */
function workflow() {
  return [
    'name: Deploy nac-spec',
    'jobs:',
    '  deploy:',
    '    steps:',
    '      - name: What docs/ publishes is what the site declares',
    '        run: |',
    '          node scripts/check-docs-publication.mjs',
    '          node scripts/check-docs-publication.mjs --emit-filter > _deploy_docs.filter',
    '',
    '      - name: Stage files for upload',
    '        run: |',
    '          rsync -a \\',
    "            --exclude='.git/' \\",
    "            --exclude='CLAUDE.md' \\",
    "            --exclude='/docs/internal/' \\",
    "            --exclude='/evidence/' \\",
    "            --filter='. _deploy_docs.filter' \\",
    '            ./ _deploy_stage/',
    '',
  ].join('\n');
}

function put(dir, rel, body) {
  mkdirSync(join(dir, dirname(rel)), { recursive: true });
  writeFileSync(join(dir, rel), body, 'utf8');
}

/* A scratch tree the gate accepts: the nine families present, a
   withheld document nobody links, and every dangling link the gate
   declares as known, from the page that really carries it. */
function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-docspub-'));
  cpSync(join(ROOT, GATE), join(dir, GATE), { recursive: false, force: true,
    ...(mkdirSync(join(dir, 'scripts'), { recursive: true }), {}) });
  put(dir, '.github/workflows/deploy.yml', workflow());
  cpSync(join(ROOT, '.htaccess'), join(dir, '.htaccess'));

  for (const fam of FAMILIES) {
    put(dir, 'docs/' + fam + '.md', '# ' + fam + '\n');
    put(dir, 'docs/' + fam + '.html', '<!doctype html><title>' + fam + '</title>\n');
  }
  /* a withheld document nobody points at: the normal case */
  put(dir, 'docs/ELIGIBILITY.md', '# eligibility\n');

  /* the known dangling links, each from a page that is itself public */
  const byLocale = new Map();
  for (const target of KNOWN) {
    put(dir, target, '# ' + target + '\n');
    const loc = /^i18n\/([^/]+)\//.exec(target);
    const key = loc ? loc[1] : null;
    if (!byLocale.has(key)) byLocale.set(key, []);
    byLocale.get(key).push(target);
  }
  for (const [loc, targets] of byLocale) {
    const page = loc ? 'i18n/' + loc + '/docs/ACCESSIBILITY.md' : 'docs/ACCESSIBILITY.md';
    const links = targets.map((t) => {
      const leaf = t.split('/').pop();
      return '- [' + leaf + '](' + leaf + ')';
    }).join('\n');
    put(dir, page, '# accessibility\n' + links + '\n');
  }
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [join(dir, GATE)], { encoding: 'utf8', cwd: dir });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patchGate(dir, from, to) {
  const p = join(dir, GATE);
  const src = readFileSync(p, 'utf8');
  if (!src.includes(from)) {
    throw new Error('this suite cannot patch the gate any more: "' + from + '" is gone');
  }
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function testCase(label, expect, mutate, expectText) {
  const dir = mutate === 'ROOT' ? ROOT : sandbox();
  try {
    if (typeof mutate === 'function') mutate(dir);
    const { code, out } = run(dir);
    const isGreen = code === 0;
    let ok = expect === 'green' ? isGreen : !isGreen;
    let why = ok ? '' : (isGreen ? 'the gate accepted it' : 'the gate refused it');
    if (ok && expectText && !out.includes(expectText)) {
      ok = false;
      why = (expect === 'red' ? 'refused' : 'accepted') + ', but never said "' + expectText + '"';
    }
    console.log((ok ? (expect === 'green' ? 'GREEN-OK ' : 'RED-OK   ') : 'FAILED   ') + label
      + (ok ? '' : '  [' + why + ']'));
    if (ok) passed++;
    else {
      failures.push(label + ': ' + why);
      console.log(out.split('\n').slice(0, 12).map((l) => '         ' + l).join('\n'));
    }
  } finally {
    if (dir !== ROOT) rmSync(dir, { recursive: true, force: true });
  }
}

console.log('docs publication gate -- behaviour\n');

/* --- the tree as it stands, and the sandbox that mirrors it -------- */
testCase('the repository as it stands passes', 'green', 'ROOT',
  'what docs/ publishes is what the site declares');
testCase('the scratch tree passes (the baseline the cases mutate)', 'green', () => {});

/* --- what the decision is FOR -------------------------------------- */
testCase('a new internal document in docs/ is withheld, no rule needed', 'green',
  (d) => put(d, 'docs/HANDOFF_TOMORROW.md', '# a working document born today\n'),
  'withheld');
testCase('a new internal document that a PUBLISHED page links refuses', 'red',
  (d) => {
    put(d, 'docs/SECRET_PLAN.md', '# the plan\n');
    put(d, 'docs/CASE_STUDIES_DISCOVERY.md', '# case studies\n[plan](SECRET_PLAN.md)\n');
  },
  'links a document that is NOT published');
testCase('the same thing in the translated mirror refuses', 'red',
  (d) => {
    put(d, 'i18n/es/docs/SECRET_PLAN.md', '# el plan\n');
    put(d, 'i18n/es/docs/CASE_STUDIES_DISCOVERY.md', '# casos\n[plan](SECRET_PLAN.md)\n');
  },
  'links a document that is NOT published');
testCase('publishing a process document refuses (what the hand-written excludes covered)', 'red',
  (d) => patchGate(d, "  'TRANSLATION_PASS',", "  'TRANSLATION_PASS',\n  'DECISIONS',"),
  'is now PUBLIC');
/* The fixture address is ASSEMBLED, never written down: this suite is
   itself uploaded, and spelling one out here would be the very thing
   check 7 refuses -- which is how the first run of this case failed. */
const FIXTURE_ADDRESS = ['someone.else', 'gmail', '.com'].join('').replace('.else', '.else@');
testCase('an uploaded file carrying a personal address refuses', 'red',
  (d) => put(d, 'docs/NAC_TEST_MANUAL.md', '# manual\nmail it to ' + FIXTURE_ADDRESS + '\n'),
  'carries a personal address');

/* --- the list has to keep describing the tree ---------------------- */
testCase('a declared family with no document refuses', 'red',
  (d) => rmSync(join(d, 'docs', FAMILIES[0] + '.md')) ||
         rmSync(join(d, 'docs', FAMILIES[0] + '.html')),
  'declared public but no such document');
/* The other direction of check 4: a declaration that outlived its
   link. Until 2026-11-27 this case removed the links from
   ACCESSIBILITY.md and relied on KNOWN_LINKS_TO_UNPUBLISHED having
   an entry for the human-OK checklist. PND-126 emptied that list --
   the eight checklist links were repaired by PUBLISHING the document
   and the ninth by turning it into a name -- so the case had to stop
   depending on the production list carrying anything. It plants its
   own stale entry now, which is what it was always testing. */
testCase('a declaration nothing links any more refuses', 'red',
  (d) => patchGate(d, 'export const KNOWN_LINKS_TO_UNPUBLISHED = [',
    "export const KNOWN_LINKS_TO_UNPUBLISHED = [\n  'docs/DECISIONS.md',"),
  'nothing links it any more');

/* --- the filter the gate emits ------------------------------------- */
testCase('an emitted filter with no catch-all refuses', 'red',
  (d) => patchGate(d, "lines.push('- /docs/**');", "lines.push('- /docs/nothing');"),
  'no catch-all');
testCase('an emitted filter allowing something undeclared refuses', 'red',
  (d) => patchGate(d, "lines.push('- /docs/**');",
    "lines.push('+ /docs/ANYTHING.md');\n  lines.push('- /docs/**');"),
  'not a declared public document');

/* --- producer/consumer symmetry with the deploy ------------------- */
testCase('a deploy that never emits the filter refuses', 'red',
  (d) => put(d, '.github/workflows/deploy.yml',
    workflow().replace(/.*--emit-filter.*\n/, '')),
  'never emits the filter');
testCase('a staging step that does not merge the filter refuses', 'red',
  (d) => put(d, '.github/workflows/deploy.yml',
    workflow().replace(/.*_deploy_docs\.filter' \\\n/, '')),
  'does not merge');
/* The slice of the staging step is its BOUNDARY and not a character
   count. On 2026-12-01 it was `stageAt + 8000` and PND-185 added sixteen
   excludes plus their comment: the filter line and the /evidence/ exclude
   fell past the window and this gate accused the deploy of two things
   that were both false. This case pads the step with 4000 characters of
   its own comment -- legal YAML, no behaviour changed -- and asserts the
   gate still SEES the whole step. A green here is the assertion; with the
   window back, this is the case that goes red. */
const STAGE_HEAD = '      - name: Stage files for upload\n        run: |';
/** The staging step with 4000 characters of its own comment in front of
    the run block. Legal YAML, no behaviour changed: the only thing it
    moves is how far into the file the filter line sits. */
function paddedWorkflow() {
  const padded = workflow().replace(STAGE_HEAD,
    '      - name: Stage files for upload\n        # '
    + 'padding that pushes the filter line past a fixed window. '.repeat(70)
    + '\n        run: |');
  if (padded === workflow()) {
    throw new Error('this suite cannot pad the staging step any more: the sandbox workflow changed shape');
  }
  return padded;
}
testCase('a staging step longer than any fixed window is still read whole', 'green',
  (d) => put(d, '.github/workflows/deploy.yml', paddedWorkflow()));
testCase('and with the fixed window put back, that same step is misread', 'red',
  (d) => {
    put(d, '.github/workflows/deploy.yml', paddedWorkflow());
    patchGate(d, 'yml.slice(stageAt, stageEnd < 0 ? undefined : stageEnd)',
      'yml.slice(stageAt, stageAt + 500)');
  },
  'does not merge');
testCase('a staging step that excludes a docs file by hand refuses', 'red',
  (d) => put(d, '.github/workflows/deploy.yml',
    workflow().replace("--exclude='/evidence/'", "--exclude='/docs/DECISIONS.md'\\\n            --exclude='/evidence/'")),
  'by hand');
testCase('a staging step that stops excluding the pilot captures refuses', 'red',
  (d) => put(d, '.github/workflows/deploy.yml',
    workflow().replace(/.*--exclude='\/evidence\/'.*\n/, '')),
  'does not exclude /evidence/');

/* --- rule 17: what was published is redirected, not deleted -------- */
testCase('losing the .htaccess redirect refuses', 'red',
  (d) => writeFileSync(join(d, '.htaccess'),
    readFileSync(join(d, '.htaccess'), 'utf8').replace(/RewriteRule[^\n]*\n/, ''), 'utf8'),
  'no redirect for a de-published docs URL');

console.log('');
if (passed !== EXPECTED_CASES || failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed'
    + (passed + failures.length !== EXPECTED_CASES
      ? ' -- and this suite claims ' + EXPECTED_CASES + ' cases, so it did not run what it advertises'
      : ''));
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed');
