#!/usr/bin/env node
/* check-event-vocabulary.mjs -- every event the runtime emits is named
   in SPEC.md 6.4, and every event 6.4 names is emitted. (v2.8.0, C19)

   WHY. If the roles are the nouns of this protocol, the events are the
   verb in the past tense: what a consumer reads to learn what
   happened. Measured on 2026-11-25, the reference runtime emitted 121
   distinct event names and the normative text named 16 -- so 105
   signals existed that no consumer could discover by reading the
   specification. Only by reading the implementation, which is the one
   thing a protocol exists to make unnecessary.

   HOW IT COUNTS, and the mistake it refuses to make. There are two
   name shapes in this protocol: nac:<family>:<name> for anything about
   an element, and nac:<name> for the handful that are about the
   runtime or the page. Counting one shape on one side and both on the
   other is how the gap gets reported as 64 instead of 70 -- an error
   this project made in writing before this gate existed. Both sides
   are scanned with the SAME pattern, which is the only way the
   subtraction means anything.

   BOTH DIRECTIONS, and why the second one matters as much. An event
   the runtime emits and 6.4 does not name is an undocumented signal.
   An event 6.4 names and the runtime does not emit is WORSE: a
   consumer writes a listener, it never fires, and nothing anywhere
   says the name was retired. The second direction is what a gate
   written only to close today's gap would have forgotten.

   THE THREE DECLARED EXCEPTIONS. nac:plugin:invoked / :read / :event
   are composed at emit time ('nac:plugin:' + kind) rather than
   written as literals, so no scan of string constants can see them.
   They are listed below WITH that reason, because a mechanical gate
   over a dynamic name has exactly two honest options: a declared
   exception with its reason, or a lie.

   Exit 0 = the two sides agree. Exit 1 = they do not, with the names. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* ---- the names the runtime COMPOSES instead of writing ----------
   Three emitters build an event name at the call site: the section 15
   dispatch ('nac:plugin:' + kind) and the two authority emitters
   ('nac:authority:' + kind, 'nac:action:' + kind). No scan of string
   constants can see what they produce.

   A hand-written list of the results would be a sixth place for this
   vocabulary to rot, so the kinds are DERIVED from the call sites of
   each emitter. That keeps the gate mechanical in the one place where
   it would have been tempting to write down an answer: a new kind
   passed to one of these three emitters shows up here on the next
   run, and if SPEC.md 6.4 does not name it, this gate goes red.

   Measured while writing this, and worth keeping: the comment above
   the authority emitters named `nac:action:rejected` and no call site
   produces it. The comment was the only place that name existed. */
const COMPOSED = [
  /* The section 15 dispatch: `const type = 'nac:plugin:' + kind`. The
     kinds are the ones its own body branches on, read out of a window
     around that line rather than out of the whole file -- `kind` is a
     common variable name and a file-wide scan would import kinds from
     somewhere else and report them as undocumented events. */
  { prefix: 'nac:plugin:',
    anchor: "const type = 'nac:plugin:' + kind",
    window: 1200,
    derive: /kind === '([a-z_]+)'/g,
    why: "composed as 'nac:plugin:' + kind in the section 15 dispatch" },
  { prefix: 'nac:authority:', derive: /_v25_emitAuth\('([a-z_]+)'/g,
    why: "composed as 'nac:authority:' + kind by _v25_emitAuth" },
  { prefix: 'nac:action:', derive: /_v25_emitAction\('([a-z_]+)'/g,
    why: "composed as 'nac:action:' + kind by _v25_emitAction" },
];

function composedNames(src) {
  const out = new Map();
  for (const c of COMPOSED) {
    let hay = src;
    if (c.anchor) {
      const at = src.indexOf(c.anchor);
      if (at < 0) {
        throw new Error('cannot find the ' + c.prefix + ' composition site (' + c.anchor + ') -- it was renamed or removed, and either way this gate must not report agreement while blind to a whole family');
      }
      hay = src.slice(Math.max(0, at - c.window), at + c.window);
    }
    const kinds = new Set();
    for (const m of hay.matchAll(c.derive)) {
      for (let i = 1; i < m.length; i++) if (m[i]) kinds.add(m[i]);
    }
    if (!kinds.size) {
      throw new Error('no call site found for the ' + c.prefix + ' composition -- the emitter was renamed or stopped being used, and this gate must not report agreement while blind to a whole family');
    }
    for (const k of kinds) out.set(c.prefix + k, c.why);
  }
  return out;
}

/* Prefixes that are the LEFT HALF of a composition, never an event.
   Without this list the scan reports 'nac:plugin' as an event the
   document fails to name: a false positive, and a false positive is
   how a gate gets switched off. */
const COMPOSITION_PREFIXES = new Set([
  'nac:plugin', 'nac:action', 'nac:authority', 'nac:options',
]);

const EVENT_RX = /'(nac:[a-z0-9_]+(?::[a-z0-9_]+)*)'/g;

const DYNAMIC = composedNames(read('js/nac.js'));

function emitted() {
  const out = new Set();
  for (const f of ['js/nac.js', 'js/nac-v2-extensions.js']) {
    const src = read(f);
    for (const m of src.matchAll(EVENT_RX)) {
      if (!COMPOSITION_PREFIXES.has(m[1])) out.add(m[1]);
    }
  }
  for (const k of DYNAMIC.keys()) out.add(k);
  return out;
}

/* The document side: the first column of the 6.4 tables. Anchored to
   the section, and it throws on a short read -- an empty list here
   would turn this gate into a rubber stamp. */
function declared() {
  const src = read('SPEC.md');
  const start = src.indexOf('### 6.4 The complete event vocabulary');
  if (start < 0) {
    throw new Error('cannot find SPEC.md 6.4 -- that section IS the event vocabulary, and a gate that cannot find it must not report agreement');
  }
  const end = src.indexOf('\n## 7. Provenance', start);
  const body = src.slice(start, end < 0 ? src.length : end);
  const out = new Set();
  for (const line of body.split('\n')) {
    const m = line.match(/^\|\s*`(nac:[a-z0-9_:]+)`\s*\|/);
    if (m) out.add(m[1]);
  }
  if (out.size < 100) {
    throw new Error('SPEC.md 6.4 yielded only ' + out.size + ' event names and the section declares over 100 -- refusing to report agreement against a table that did not parse');
  }
  return out;
}

const emit = emitted();
const decl = declared();

const undocumented = [...emit].filter((e) => !decl.has(e)).sort();
const retired = [...decl].filter((e) => !emit.has(e)).sort();

console.log('');
console.log('Event vocabulary -- the runtime against SPEC.md 6.4');
console.log('');
console.log('  emitted by the runtime   ' + emit.size);
console.log('  named by SPEC.md 6.4     ' + decl.size);
console.log('  composed at emit time    ' + DYNAMIC.size + ' (derived from their call sites)');
console.log('');

let bad = false;
if (undocumented.length) {
  bad = true;
  console.log('  FAIL  ' + undocumented.length + ' event(s) the runtime emits and SPEC.md 6.4 does not name:');
  for (const e of undocumented) console.log('          ' + e);
  console.log('        A signal no consumer can discover without reading the implementation.');
  console.log('        Add a row to the matching family table in SPEC.md 6.4 with what it means.');
  console.log('');
}
if (retired.length) {
  bad = true;
  console.log('  FAIL  ' + retired.length + ' event(s) SPEC.md 6.4 names and the runtime does not emit:');
  for (const e of retired) console.log('          ' + e);
  console.log('        This direction is the worse one: a consumer writes the listener, it never');
  console.log('        fires, and nothing says the name was retired. Remove the row, or restore');
  console.log('        the emission, or add its emitter to COMPOSED above.');
  console.log('');
}

if (bad) {
  console.log('Event vocabulary gate FAILED.');
  process.exit(1);
}
console.log('Event vocabulary gate PASSED: ' + emit.size + ' events, named in both places, both directions.');
