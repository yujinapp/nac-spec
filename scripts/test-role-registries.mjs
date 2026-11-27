#!/usr/bin/env node
/* =====================================================================
   test-role-registries.mjs -- behaviour tests for
   scripts/check-role-registries.mjs.

   WHY. The gate under test is the answer to a defect that lasted four
   minor versions: the normative role table and the static lint's copy
   of it disagreed by two words and nothing complained. A lock for a
   rule that has never been seen refusing is just a second way of
   writing the rule down. So every case below plants ONE real
   divergence in a throwaway copy of this tree and asserts the gate
   refuses it AND names what it refused.

   The sandbox is a copy of the real files the gate reads, so each case
   is about a MUTATION of this tree rather than a hand-written fixture
   that rots the next time a role is added. The control case asserts
   the untouched copy is green, which is what makes the rest mean
   anything.

   Usage:  node scripts/test-role-registries.mjs
   Exit:   0 every case behaved, 1 any case did not
   ASCII-only.
   ===================================================================== */

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync,
         existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = 'scripts/check-role-registries.mjs';

let passed = 0;
const failures = [];

console.log('role registries gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: nothing in this tree confronts the six');
  console.log('         places the role vocabulary lives, so every behaviour below is unmet.');
  process.exit(1);
}

const FILES = [
  GATE,
  'scripts/spec-levels.mjs',
  'SPEC.md',
  'js/nac.js',
  'runtime/dist/cli-lint.mjs',
  'runtime/dist/cli-levels.json',
  'api/latest/contract.json',
  /* The sixth registry (2026-11-27, PND-135): the two tables the
     brownfield path derives a role from. Without this file in the
     sandbox the gate throws instead of answering, and every case
     below would be red for the wrong reason. */
  'js/nac-v2-extensions.js',
  /* The seventh registry (2026-11-27, PND-142): the roles a SCRIPT
     plants at run time. Two demo plugins are in the sandbox because
     the check reads sources, not registries -- one that plants a
     canonical role, and one that plants a role the page declares
     for itself with register_role (SPEC 1.4). Without them the
     scan would read zero files and refuse for the right reason in
     the wrong case. */
  'demos/v26-leaflet-plugin/leaflet-nac-plugin.js',
  'demos/v28-register-role/gantt-nac-plugin.js',
];

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-roles-'));
  for (const f of FILES) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    copyFileSync(join(ROOT, f), join(dir, f));
  }
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [join(dir, GATE)], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function patch(dir, file, from, to) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) < 0) {
    throw new Error('the mutation anchor is gone from ' + file + ': ' + from.slice(0, 70));
  }
  writeFileSync(p, src.replace(from, to), 'utf8');
}

/* A case is: mutate, expect a refusal, expect the message to NAME the
   thing. `names` is what the output has to contain -- a gate that
   refuses without saying why costs its reader the whole diagnosis. */
function red(label, mutate, names) {
  const dir = sandbox();
  try {
    mutate(dir);
    const { code, out } = run(dir);
    if (code === 0) {
      failures.push(label + ': the gate PASSED a tree where ' + label.toLowerCase() +
                    '. A lock that does not refuse is not a lock.');
      console.log('FAILED   ' + label + ' -- gate passed');
      return;
    }
    const missing = names.filter((n) => out.indexOf(n) < 0);
    if (missing.length) {
      failures.push(label + ': refused, and did not name ' + missing.join(' / '));
      console.log('FAILED   ' + label + ' -- refused without naming ' + missing.join(' / '));
      return;
    }
    passed++;
    console.log('ok       ' + label);
  } catch (e) {
    failures.push(label + ': ' + e.message);
    console.log('FAILED   ' + label + ' -- ' + e.message);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* -- 0. the control ------------------------------------------------ */
{
  const dir = sandbox();
  const { code, out } = run(dir);
  if (code !== 0) {
    failures.push('control: an untouched copy of this tree is RED (' + out.trim().split('\n').pop() + ')');
    console.log('FAILED   control -- untouched copy is red');
  } else {
    passed++;
    console.log('ok       control: an untouched copy of this tree is green');
  }
  rmSync(dir, { recursive: true, force: true });
}

/* -- 1. the historical defect, planted back ------------------------ */
red('the spec table declares a role the runtime refuses',
  (d) => patch(d, 'js/nac.js', "    'draggable', 'drop-target',", "    'drop-target',"),
  ['FAIL', 'draggable', '_KNOWN_ROLES_V22']);

red('the runtime accepts a role the spec table does not declare',
  (d) => patch(d, 'js/nac.js', "    'map', 'map-layer', 'map-marker',",
                               "    'map', 'map-layer', 'map-marker', 'gantt-bar',"),
  ['FAIL', 'gantt-bar', 'declared NOWHERE in the spec table']);

/* -- 1b. the seventh registry: roles planted at run time ----------
   The measured defect, planted back. The Leaflet demo plugin wrote
   data-nac-role="list_item" for four weeks: a word in no registry,
   with an underscore the role grammar forbids, invisible to the
   static lint because it only exists once the script has run. */
red('a demo plugin plants an undeclared role at run time',
  (d) => patch(d, 'demos/v26-leaflet-plugin/leaflet-nac-plugin.js',
    "existing.setAttribute('data-nac-role', 'row');",
    "existing.setAttribute('data-nac-role', 'list_item');"),
  ['FAIL', 'list_item', 'leaflet-nac-plugin.js', 'underscore']);

/* And the half that proves the allowance is not a blanket one: a
   page MAY plant a word the protocol does not have, but only the
   one it declared with register_role. Take the declaration away and
   the same line has to be refused. */
red('a page plants a word register_role never declared',
  (d) => patch(d, 'demos/v28-register-role/gantt-nac-plugin.js',
    "bar.setAttribute('data-nac-role', 'gantt-bar');",
    "bar.setAttribute('data-nac-role', 'gantt-bar-2');"),
  ['FAIL', 'gantt-bar-2', 'gantt-nac-plugin.js', 'register_role']);

/* -- 2. the derivation going stale --------------------------------- */
red('the emitted lint carries a stale role list',
  (d) => {
    const p = join(d, 'runtime/dist/cli-lint.mjs');
    const src = readFileSync(p, 'utf8');
    const m = src.match(/const CANONICAL_ROLES = new Set\((\[[\s\S]*?\])\);/);
    const roles = JSON.parse(m[1]).filter((r) => r !== 'map-marker');
    writeFileSync(p, src.replace(m[0], 'const CANONICAL_ROLES = new Set(' + JSON.stringify(roles) + ');'), 'utf8');
  },
  ['FAIL', 'map-marker', 'node runtime/build.mjs']);

red('the derived click_observable_roles went stale',
  (d) => {
    const p = join(d, 'runtime/dist/cli-levels.json');
    const j = JSON.parse(readFileSync(p, 'utf8'));
    delete j.click_observable_roles['map-marker'];
    writeFileSync(p, JSON.stringify(j, null, 2), 'utf8');
  },
  ['FAIL', 'click_observable_roles', 'map-marker']);

/* -- 3. the partition, which is the whole point of the gate -------- */
red('a canonical role is in NEITHER click map',
  (d) => patch(d, 'js/nac.js', "    'map', 'chart', 'chart-point', 'calendar',",
                               "    'chart', 'chart-point', 'calendar',"),
  ['FAIL', 'NEITHER click map', 'five seconds']);

/* The anchor carries its TRAILING COMMA on purpose. The same role
   names appear in both _KNOWN_ROLES_V22 and _CLICK_NO_EVENT_ROLES,
   and only the second list ends that line with a comma -- without it
   the mutation lands in the first list, where adding a duplicate to a
   Set changes nothing, and the case passes while testing nothing.
   That is exactly what happened the first time this file ran. */
red('a role is in BOTH click maps',
  (d) => patch(d, 'js/nac.js',
    "'list', 'row', 'menu', 'label', 'value', 'paragraph', 'canvas',",
    "'list', 'row', 'menu', 'label', 'value', 'paragraph', 'canvas', 'slider',"),
  ['FAIL', 'overlap', 'slider']);

red('a click map introduces a role the spec table does not have',
  (d) => patch(d, 'js/nac.js', "    'slider':           ['nac:slider:value_changed'],",
                               "    'slider':           ['nac:slider:value_changed'],\n    'gantt-bar':        ['nac:gantt:bar_moved'],"),
  ['FAIL', 'gantt-bar', 'not a place to introduce vocabulary']);

/* -- 4. the alias table -------------------------------------------- */
red('the document and the runtime resolve an alias differently',
  (d) => patch(d, 'js/nac.js', "    'panel':          'region'", "    'panel':          'section'"),
  ['FAIL', 'panel', 'section']);

red('the runtime resolves an alias the document never declared',
  (d) => patch(d, 'js/nac.js', "    'dropzone':       'drop-target'",
                               "    'dropzone':       'drop-target',\n    'knob':           'slider'"),
  ['FAIL', 'knob', 'undocumented']);

red('an alias points at a role that does not exist',
  (d) => patch(d, 'SPEC.md', '| `panel` | `region` |', '| `panel` | `widget` |'),
  ['FAIL', 'panel', 'does not exist']);

red('a word is both a canonical role and an alias',
  (d) => patch(d, 'SPEC.md', '| `panel` | `region` |', '| `slider` | `region` |'),
  ['FAIL', 'slider', 'unreachable']);

/* -- 4b. the sixth registry: the brownfield derivation (PND-135) ---

   Each case below plants back one half of the defect this registry
   was added for. The words are the real ones: until 2026-11-27 the
   derivation behind NAC.autoRegister returned `link`, `toggle`,
   `select` and `interactive`, and wrote them onto the adopter's
   elements. */
red('the brownfield derivation maps an anchor to "link" again',
  (d) => patch(d, 'js/nac-v2-extensions.js',
    "    'a':                'action',", "    'a':                'link',"),
  ['FAIL', 'link', 'PND-135']);

red('the brownfield derivation maps a checkbox to "toggle" again',
  (d) => patch(d, 'js/nac-v2-extensions.js',
    "    'input:checkbox':   'option',", "    'input:checkbox':   'toggle',"),
  ['FAIL', 'toggle']);

red('a table value is an ALIAS instead of the canonical role',
  (d) => patch(d, 'js/nac-v2-extensions.js',
    "    'group':       'region',", "    'group':       'panel',"),
  ['FAIL', 'panel', 'alias']);

red('a table value is a word nobody declares',
  (d) => patch(d, 'js/nac-v2-extensions.js',
    "    'tree':        'tree',", "    'tree':        'arbolito',"),
  ['FAIL', 'arbolito', 'does not declare']);

red('the role goes back into the ARIA attribute instead of data-nac-role',
  (d) => patch(d, 'js/nac-v2-extensions.js',
    "if (!el.getAttribute('data-nac-role')) el.setAttribute('data-nac-role', role);",
    "if (!el.getAttribute('role')) el.setAttribute('role', role);"),
  ['FAIL', 'ARIA', 'different vocabularies']);

red('the derivation table is emptied, so the gate cannot read it',
  (d) => {
    const p = join(d, 'js/nac-v2-extensions.js');
    const src = readFileSync(p, 'utf8');
    const i = src.indexOf('var _TAG_TO_NAC = {');
    if (i < 0) throw new Error('the mutation anchor is gone: var _TAG_TO_NAC');
    const j = src.indexOf('\n  };', i);
    writeFileSync(p, src.slice(0, i) + 'var _TAG_TO_NAC = {\n    \'button\': \'button\''
      + src.slice(j), 'utf8');
  },
  ['yielded only']);

/* -- 5. the gate going blind -------------------------------------- */
red('the role table loses its shape and the gate cannot read it',
  (d) => patch(d, 'SPEC.md', '## 1. Roles', '## 1. The vocabulary'),
  ['cannot find SPEC.md section 1']);

red('the alias section is removed entirely',
  (d) => patch(d, 'SPEC.md', '## 1.5 Declared aliases', '## 1.5 Aliases, informally'),
  ['cannot find SPEC.md section 1.5']);

red('the contract publishes a role flagged as undeclared',
  (d) => {
    const p = join(d, 'api/latest/contract.json');
    const j = JSON.parse(readFileSync(p, 'utf8'));
    j.roles.push({ role: 'gantt-bar', declared_in_spec_table: false });
    writeFileSync(p, JSON.stringify(j, null, 2), 'utf8');
  },
  ['FAIL', 'gantt-bar', 'a machine believes it']);

/* -- report -------------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed -- the gate was seen refusing ' + (passed - 1) +
            ' real divergences, and passing the untouched tree.');
