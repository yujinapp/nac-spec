#!/usr/bin/env node
/* =====================================================================
   test-attribute-registries.mjs -- behaviour tests for
   scripts/check-attribute-registries.mjs. (PND-175, 2026-11-28)

   WHY. The gate under test is the answer to a vocabulary that had no
   gate at all. On 2026-11-28 its three registries were confronted for
   the first time and none of them agreed: the runtime read 44
   attributes, the published contract declared 49 -- including
   `data-nac-confirmation-message`, announced in the v1.9.0 changelog
   and read by nothing in any version since -- and the normative text
   named 11, one of which (`data-nac-hint`) has never existed in the
   runtime at all.

   A lock for a rule nobody has seen refusing is a second way of
   writing the rule down. So every case below plants ONE real
   divergence in a throwaway copy of this tree and asserts the gate
   refuses it AND names what it refused. The control case asserts the
   untouched copy is green, which is what makes the rest mean
   anything.

   Usage:  node scripts/test-attribute-registries.mjs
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
const GATE = 'scripts/check-attribute-registries.mjs';

let passed = 0;
const failures = [];

console.log('attribute registries gate -- behaviour\n');

if (!existsSync(join(ROOT, GATE))) {
  console.log('FAILED   ' + GATE + ' does not exist: nothing in this tree');
  console.log('         confronts the attribute vocabulary, so every behaviour');
  console.log('         below is unmet.');
  process.exit(1);
}

const FILES = [
  GATE,
  'scripts/runtime-attributes.mjs',
  'scripts/runtime-literals.mjs',
  'SPEC.md',
  'js/nac.js',
  'js/nac-v2-extensions.js',
  'js/nac-mcp-interop.js',
  'js/nac-chat-client.js',
  'api/latest/contract.json',
];

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'nac3-attrs-'));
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

/* A mutation anchor that is not unique is refused. An ambiguous
   anchor lands the planted defect somewhere else and the case then
   reports that the gate passed -- which points its reader at the
   wrong file. */
function patch(dir, file, from, to) {
  const p = join(dir, file);
  const src = readFileSync(p, 'utf8');
  const hits = src.split(from).length - 1;
  if (hits === 0) throw new Error('the mutation anchor is gone from ' + file
    + ': ' + from.slice(0, 70));
  if (hits > 1) throw new Error('the mutation anchor is AMBIGUOUS in ' + file
    + ' (' + hits + ' occurrences): ' + from.slice(0, 70));
  writeFileSync(p, src.replace(from, to), 'utf8');
}

function patchJson(dir, file, fn) {
  const p = join(dir, file);
  const o = JSON.parse(readFileSync(p, 'utf8'));
  fn(o);
  writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8');
}

function red(label, mutate, names) {
  const dir = sandbox();
  try {
    mutate(dir);
    const { code, out } = run(dir);
    if (code === 0) {
      failures.push(label + ': the gate PASSED. A lock that does not refuse is not a lock.');
      console.log('FAILED   ' + label + ' -- gate passed');
      return;
    }
    const missing = names.filter((n) => out.indexOf(n) < 0);
    if (missing.length) {
      failures.push(label + ': refused without naming ' + missing.join(' / '));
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

function green(label, mutate) {
  const dir = sandbox();
  try {
    if (mutate) mutate(dir);
    const { code, out } = run(dir);
    if (code !== 0) {
      failures.push(label + ': the gate REFUSED a tree it should accept. ' + out.trim().slice(0, 300));
      console.log('FAILED   ' + label + ' -- gate refused');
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

/* ---- the control ------------------------------------------------ */

green('control: an untouched copy of this tree is GREEN');

/* ---- direction A: the code consumes what the document omits ----- */

red('the runtime READS an attribute the tables do not declare',
  (d) => patch(d, 'js/nac.js',
    "  function _nac_attrValue(",
    "  function _nac_ghost(el) { return el.getAttribute('data-nac-ghost'); }\n"
    + "  function _nac_attrValue("),
  ['data-nac-ghost', 'declared NOWHERE', '2.5.1']);

red('the runtime RESOLVES A SELECTOR on an attribute the tables do not declare',
  (d) => patch(d, 'js/nac.js',
    "  function _nac_attrValue(",
    "  function _nac_ghost(r) { return r.querySelectorAll('[data-nac-ghost-sel]'); }\n"
    + "  function _nac_attrValue("),
  ['data-nac-ghost-sel', 'declared NOWHERE']);

/* ---- direction B: the document promises what nothing reads ------
   This is the data-nac-hint shape, and the reason it is its own
   case: an author can follow the normative text exactly and get
   nothing, which is worse than silence. */

red('2.5.1 declares an attribute the runtime never reads',
  (d) => patch(d, 'SPEC.md',
    '| `data-nac-value` |',
    '| `data-nac-phantom` | A promise with no consumer. |\n| `data-nac-value` |'),
  ['data-nac-phantom', 'read by nothing', 'data-nac-hint shape']);

/* ---- the written half, both directions -------------------------- */

red('the runtime WRITES an attribute 2.5.2 does not declare',
  (d) => patch(d, 'js/nac.js',
    "  function _nac_attrValue(",
    "  function _nac_ghost(el) { el.setAttribute('data-nac-ghost-w', '1'); }\n"
    + "  function _nac_attrValue("),
  ['data-nac-ghost-w', 'WRITTEN by the runtime']);

red('2.5.2 reserves a name the runtime does not write',
  (d) => patch(d, 'SPEC.md',
    '| `data-nac-zoom` | The zoom a map marker was placed at. |',
    '| `data-nac-reserved-ghost` | Nothing writes this. |\n'
    + '| `data-nac-zoom` | The zoom a map marker was placed at. |'),
  ['data-nac-reserved-ghost', 'written by nothing']);

/* ---- the partition ---------------------------------------------- */

red('the same attribute is declared in both tables',
  (d) => patch(d, 'SPEC.md',
    '| `data-nac-zoom` | The zoom a map marker was placed at. |',
    '| `data-nac-value` | Duplicated across the partition. |\n'
    + '| `data-nac-zoom` | The zoom a map marker was placed at. |'),
  ['data-nac-value', 'partition']);

/* ---- a name that is neither read nor written -------------------- */

red('the runtime names an attribute only inside a message',
  (d) => patch(d, 'js/nac.js',
    "  function _nac_attrValue(",
    "  function _nac_ghost() { return 'expected data-nac-ghost-msg here'; }\n"
    + "  function _nac_attrValue("),
  ['data-nac-ghost-msg', 'neither reads nor writes']);

/* ---- the published contract, which is the half a machine reads -- */

red('the contract publishes an attribute the tables do not declare',
  (d) => patchJson(d, 'api/latest/contract.json',
    (o) => { o.attributes.push('data-nac-published-ghost'); }),
  ['data-nac-published-ghost', 'declared in neither table']);

red('the contract omits an attribute the tables declare',
  (d) => patchJson(d, 'api/latest/contract.json',
    (o) => { o.attributes = o.attributes.filter((a) => a !== 'data-nac-value'); }),
  ['data-nac-value', 'NOT published']);

red('the contract publishes the same attribute twice',
  (d) => patchJson(d, 'api/latest/contract.json',
    (o) => { o.attributes.push('data-nac-value'); }),
  ['data-nac-value', 'published more than once']);

red('the contract publishes no attributes at all',
  (d) => patchJson(d, 'api/latest/contract.json', (o) => { o.attributes = []; }),
  ['publishes no attributes']);

/* ---- the gate's own reading of the document --------------------- */

red('the 2.5.1 heading disappears, so the gate cannot read the table',
  (d) => patch(d, 'SPEC.md',
    '### 2.5.1 Attributes the runtime reads',
    '### 2.5.1x Attributes the runtime reads'),
  ['cannot find the heading', '2.5.1']);

red('the 2.5.1 heading appears twice, so the anchor is ambiguous',
  (d) => patch(d, 'SPEC.md',
    '### 2.5.2 Attributes the runtime writes',
    '### 2.5.1 Attributes the runtime reads\n\n'
    + '### 2.5.2 Attributes the runtime writes'),
  ['appears 2 times', 'ambiguous']);

red('the rows of 2.5.1 are emptied, so the gate measures nothing',
  (d) => {
    const p = join(d, 'SPEC.md');
    const src = readFileSync(p, 'utf8');
    const at = src.indexOf('### 2.5.1 Attributes the runtime reads');
    const end = src.indexOf('### 2.5.2', at);
    if (at < 0 || end < 0) throw new Error('cannot find the 2.5.1 table to empty');
    writeFileSync(p, src.slice(0, at) + '### 2.5.1 Attributes the runtime reads\n\n'
      + src.slice(end), 'utf8');
  },
  ['attribute rows', 'floor']);

/* ---- and the blindness that is gone ----------------------------- */

green('a comment naming an attribute does NOT enter the vocabulary',
  (d) => patch(d, 'js/nac.js',
    "  function _nac_attrValue(",
    "  /* data-nac-commented-ghost was considered and never read. */\n"
    + "  function _nac_attrValue("));

green('an attribute named in a comment inside a Set literal is still ignored',
  (d) => patch(d, 'js/nac.js',
    '  const _KNOWN_ROLES_V22 = new Set([',
    "  const _KNOWN_ROLES_V22 = new Set([\n"
    + "    /* see 'data-nac-another-ghost' for the rejected spelling */"));

/* ---- report ----------------------------------------------------- */
console.log('');
if (failures.length) {
  console.log(passed + ' passed, ' + failures.length + ' failed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(passed + ' passed, 0 failed');
console.log('The gate refuses drift in both directions on all three registries,'
  + ' and does not mistake a comment for a declaration.');
