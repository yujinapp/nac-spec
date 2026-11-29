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
  /* The ONE producer of the runtime literals (2026-11-28, PND-174).
     The gate imports it; without it in the sandbox the gate throws
     on load and every case below is red for the wrong reason. */
  'scripts/runtime-literals.mjs',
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
  /* The eighth registry (PND-152, v2.9.0): THE MARKUP THIS PROJECT
     SERVES. Two pages, and each one is load-bearing for a different
     half. The v28 demo page declares its own word with
     register_role, so it proves the gate recognises the door SPEC
     1.4 opens instead of refusing a correct page; the ad demo is
     ordinary markup with nothing local, so it is where an
     undeclared word gets planted below. Without any markup in the
     sandbox the scan would read zero files and refuse -- for the
     right reason, in the wrong case. */
  'demos/v28-register-role/index.html',
  'demos/v28-register-role/nac3.roles.json',
  'ads-demo/atlas-pro/index.html',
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

function patch(dir, file, from, to, opts) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  if (src.indexOf(from) < 0) {
    throw new Error('the mutation anchor is gone from ' + file + ': ' + from.slice(0, 70));
  }
  /* An AMBIGUOUS anchor is refused unless the case DECLARES it. On
     2026-11-28 the overlap case's anchor stopped being unique -- both
     _KNOWN_ROLES_V22 and _CLICK_NO_EVENT_ROLES ended with the same
     five role names and a trailing comma -- so replace() took the
     first one, the mutation landed in the known-role Set instead of
     the no-event Set, and the case failed reporting that the GATE had
     passed. A mutation that lands somewhere else is a lock passing for
     the wrong reason, which is the one failure mode this file exists
     to prevent, and it pointed its reader at the wrong file.
     { first: true } is for the cases that mean "one of these": a
     markup attribute repeated down a page, where any occurrence is
     the defect being planted. */
  const hits = src.split(from).length - 1;
  if (hits > 1 && !(opts && opts.first)) {
    throw new Error('the mutation anchor is AMBIGUOUS in ' + file + ' (' + hits
      + ' occurrences): ' + from.slice(0, 70)
      + ' -- make it unique, or pass { first: true } if any occurrence is the defect');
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

/* The anchor has to be a line that exists in _CLICK_NO_EVENT_ROLES
   and NOT in _KNOWN_ROLES_V22, because the two lists repeat the same
   role names: a mutation that lands in the first one adds a duplicate
   to a Set, changes nothing, and the case passes while testing
   nothing. That happened the first time this file ran -- and again on
   2026-11-27 with v2.9.0, when the five document roles made the
   previous anchor (the `canvas` line, chosen for its trailing comma)
   appear in BOTH lists. The anchor is now the document line WITH its
   trailing comma, which only the no-event list has; if a later
   release makes this ambiguous too, the symptom is this case going
   green on a tree where the gate was never asked anything.

   It is worth saying what the real lesson is, since it has now cost
   two debugging sessions: a mutation test whose anchor is not unique
   is a test that reports on nothing, and the only thing that catches
   it is the case failing for the wrong reason. */
red('a role is in BOTH click maps',
  /* Anchored on the comment line, not on the role list: the same
      five names appear in _KNOWN_ROLES_V22 and in
      _CLICK_NO_EVENT_ROLES, and from v2.10 BOTH carry a trailing
      comma -- so the bare list stopped being unique and patch()
      landed in the known-role Set, where adding a role produces no
      overlap and the gate passed a tree this case has to refuse. */
  (d) => patch(d, 'js/nac.js',
    "    /* v2.9.0: the five document roles. Read-only, every one. */",
    "    'slider',\n    /* v2.9.0: the five document roles. Read-only, every one. */"),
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

/* -- 8. the markup this project serves (PND-152) ------------------- */
red('the served markup paints a word no registry declares',
  /* One of the seven: any occurrence is the defect being planted. */
  (d) => patch(d, 'ads-demo/atlas-pro/index.html', 'data-nac-role="region"',
    'data-nac-role="lead-form"', { first: true }),
  ['FAIL', 'lead-form', 'ads-demo/atlas-pro/index.html', 'the registry the other eight skip']);

red('THE DEFECT OF 2026-11-27: a document role is painted and the table stops declaring it',
  (d) => {
    /* The five document roles leave the spec table, exactly as the
       tree stood before v2.9.0, while the markup keeps painting one.
       Several registries report it; this asserts the markup one does,
       by name and with the page. */
    patch(d, 'ads-demo/atlas-pro/index.html', 'data-nac-role="region"',
      'data-nac-role="heading"', { first: true });
    patch(d, 'SPEC.md',
      '| `heading` | A section title.', '| `heading-x` | A section title.');
    /* Anchored THROUGH the comment that follows it inside
       _KNOWN_ROLES_V22: from v2.10 the same five names also close the
       document group of _CLICK_NO_EVENT_ROLES, so the bare list is no
       longer unique and this mutation has to say which literal it
       means. */
    patch(d, 'js/nac.js',
      `'heading', 'list-item', 'code', 'code-inline', 'note',\n\n    /* ---- v2.10.0`,
      `'heading-x', 'list-item', 'code', 'code-inline', 'note',\n\n    /* ---- v2.10.0`);
  },
  ['FAIL', 'heading', 'ads-demo/atlas-pro/index.html']);

red('the served markup is emptied, so the scan measures nothing',
  (d) => {
    rmSync(join(d, 'ads-demo/atlas-pro/index.html'));
    rmSync(join(d, 'demos/v28-register-role/index.html'));
  },
  ['FAIL', 'read no files at all', 'never opened']);

/* -- 9. the prose list of section 6.4 (PND-152) -------------------- */
red('the prose list of 6.4 drops a role the runtime declares without an event',
  (d) => patch(d, 'SPEC.md', '`progress` and\n`image`.', '`progress`.'),
  ['FAIL', 'only in the runtime', 'image']);

red('the prose list of 6.4 names a role the runtime does not have there',
  (d) => patch(d, 'SPEC.md', '`progress` and\n`image`.',
    '`progress`, `image` and `tab`.'),
  ['FAIL', 'only in the prose', 'tab']);

red('the spelled count of 6.4 goes stale',
  (d) => patch(d, 'SPEC.md', '**The fifty-three roles with no completion event',
    '**The forty-one roles with no completion event'),
  ['FAIL', 'spells the wrong count', 'forty-one', 'fifty-three']);

red('the paragraph of 6.4 disappears',
  (d) => patch(d, 'SPEC.md', '**The fifty-three roles with no completion event of their own.**',
    '**Some roles have no completion event.**'),
  ['FAIL', 'no longer states the roles with no completion event']);

/* -- report -------------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed -- the gate was seen refusing ' + (passed - 1) +
            ' real divergences, and passing the untouched tree.');
