#!/usr/bin/env node
/* =====================================================================
   test-stage-excludes.mjs -- the red of scripts/check-stage-excludes.mjs.
   A gate nobody has seen fail is not a gate. (PND-185 + PND-186)

   Every case below plants a MUTATION in the two inputs the gate reads
   -- .gitignore and the deploy workflow -- and asserts the gate
   refuses NAMING the thing that was broken. Case 1 is the opposite
   assertion and the one that makes the rest mean something: the tree
   as it stands is green, so a refusal below is the mutation and not
   the tree.

   The two mutations that matter most are 2 and 4, because they are the
   verbatim defects of 2026-12-01:
     - case 2 removes the .tmp/ exclude, which is what published
       https://yujin.app/nac-spec/.tmp/npm-gate-witness-index (200);
     - case 4 removes `set -o pipefail` from the upload, which is what
       made the step that uploads the site unable to go red.

   Usage:  node scripts/test-stage-excludes.mjs
   Exit:   0 every case behaved, 1 one did not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { audit, COVERED_BY } from './check-stage-excludes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const GITIGNORE = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
const YML = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');

let pass = 0;
const failures = [];

function assert(what, cond, detail) {
  if (cond) { pass += 1; return; }
  failures.push({ what, detail: detail || '' });
}

/** Run the gate over mutated inputs and return its findings as text. */
function run({ gitignore = GITIGNORE, yml = YML } = {}) {
  const res = audit({ gitignore, yml });
  return {
    count: res.problems.length,
    text: res.problems.map((p) => p.what + ' :: ' + p.detail).join('\n'),
  };
}

/** Remove a literal from a string, asserting it was actually there. */
function without(text, literal, label) {
  assert('the mutation for ' + label + ' has something to remove', text.includes(literal),
    'the literal is not in the input, so the case below would assert nothing: ' + literal);
  return text.replace(literal, '');
}

/* ---- 1. the tree as it stands ------------------------------------- */

{
  const r = run();
  assert('the tree as it stands is green', r.count === 0,
    'the gate refuses the current tree, so every case below is meaningless:\n' + r.text);
}

/* ---- 2. the measured leak: .tmp/ out of the exclude list ---------- */

{
  const yml = without(YML, "            --exclude='.tmp/' \\\n", '.tmp/');
  const r = run({ yml });
  assert('refuses when .tmp/ is not excluded', r.count >= 1 && /\.tmp\//.test(r.text), r.text);
  assert('and says what git does about it',
    /git refuses to track it and the site publishes it/.test(r.text), r.text);
  assert('and carries the measurement instead of a category',
    /answered 200/.test(r.text), r.text);
}

/* ---- 3. a secret-shaped pattern out of the exclude list ----------- */

{
  const yml = without(YML, "            --exclude='*.pem' \\\n", '*.pem');
  const r = run({ yml });
  assert('refuses when *.pem is not excluded', r.count >= 1 && /\*\.pem/.test(r.text), r.text);
}

/* ---- 4. the upload can go red (PND-186) --------------------------- */

{
  const marker = '        run: |\n          set -o pipefail\n          rsync -avz --delete-after \\';
  const patched = YML.replace(marker, '        run: |\n          rsync -avz --delete-after \\');
  assert('the pipefail mutation changed the workflow', patched !== YML,
    'the upload step no longer matches the literal this case removes, so the case asserts nothing');
  const r = run({ yml: patched });
  assert('refuses when the upload throws away its pipeline status',
    r.count >= 1 && /Rsync to GoDaddy/.test(r.text), r.text);
  assert('and names the mechanism, not just the symptom',
    /does NOT imply pipefail/.test(r.text), r.text);
}

/* ---- 5. a declared exclude that disappears from the workflow ------ */

{
  const yml = without(YML, "            --exclude='/evidence/' \\\n", '/evidence/');
  const r = run({ yml });
  assert('refuses a stale NOT_IGNORED_BUT_EXCLUDED declaration',
    r.count >= 1 && /stale exclude declaration/.test(r.text) && /\/evidence\//.test(r.text), r.text);
}

/* ---- 6. an exclude nobody declared ------------------------------- */

{
  const yml = YML.replace("            --exclude='.git/' \\\n",
    "            --exclude='.git/' \\\n            --exclude='/SPEC.md' \\\n");
  assert('the undeclared-exclude mutation applied', yml !== YML);
  const r = run({ yml });
  assert('refuses an exclude with no reason in writing',
    r.count >= 1 && /a stage exclude nobody declared/.test(r.text) && /SPEC\.md/.test(r.text), r.text);
}

/* ---- 7. a new ignored pattern nobody excluded -------------------- */

{
  const gitignore = GITIGNORE + '\n.secrets-of-the-day/\n';
  const r = run({ gitignore });
  assert('refuses a pattern added to .gitignore and not to the stage',
    r.count >= 1 && /secrets-of-the-day/.test(r.text), r.text);
}

/* ---- 8. a coverage claim whose reason says nothing --------------- */

{
  const real = COVERED_BY['runtime/node_modules/'].why;
  COVERED_BY['runtime/node_modules/'].why = 'because';
  const r = run();
  COVERED_BY['runtime/node_modules/'].why = real;
  assert('refuses a coverage claim with an empty reason',
    r.count >= 1 && /reason says nothing/.test(r.text), r.text);
  const back = run();
  assert('and the tree is green again once the reason is restored', back.count === 0, back.text);
}

/* ---- 9. a coverage claim pointing at an exclude that is not there - */

{
  const yml = without(YML, "            --exclude='node_modules/' \\\n", 'node_modules/');
  const r = run({ yml });
  assert('refuses when the covering exclude itself is gone',
    r.count >= 2
    && /covered by an exclude that is not there/.test(r.text)
    && /runtime\/node_modules\//.test(r.text), r.text);
}

/* ---- 10. inputs the gate must refuse to guess -------------------- */

{
  const r = run({ gitignore: '# nothing but comments\n\n' });
  assert('refuses an empty .gitignore instead of passing vacuously',
    r.count === 1 && /declares no pattern/.test(r.text), r.text);
}

{
  const r = run({ yml: 'name: nothing\njobs:\n  a:\n    runs-on: x\n' });
  assert('refuses a workflow with no staging step instead of passing vacuously',
    r.count === 1 && /no step that builds the deploy stage/.test(r.text), r.text);
}

/* ---- 11. a declaration the gate would never consult -------------- */

{
  const yml = YML.replace("            --exclude='node_modules/' \\\n",
    "            --exclude='node_modules/' \\\n            --exclude='runtime/node_modules/' \\\n");
  assert('the redundant-exclude mutation applied', yml !== YML);
  const r = run({ yml });
  assert('refuses a coverage declaration that carries no weight',
    r.count >= 1 && /carries no weight/.test(r.text) && /runtime\/node_modules\//.test(r.text), r.text);
}

/* ---- 12. the anchor forms are the same rule ---------------------- */

{
  const yml = YML.replace("--exclude='/docs/internal/'", "--exclude='docs/internal/'");
  assert('the anchor mutation applied', yml !== YML);
  const r = run({ yml });
  assert('an unanchored exclude still satisfies the pattern it names',
    !/docs\/internal.*site publishes it/.test(r.text), r.text);
}

/* ---- report ------------------------------------------------------ */

if (failures.length) {
  process.stderr.write('stage excludes red: ' + failures.length + ' case(s) did NOT behave\n');
  for (const f of failures) {
    process.stderr.write('  FAIL  ' + f.what + '\n        ' + f.detail.split('\n').join('\n        ') + '\n');
  }
  process.exit(1);
}
process.stdout.write('stage excludes red OK: ' + pass + ' assertion(s), every mutation refused by name\n');
