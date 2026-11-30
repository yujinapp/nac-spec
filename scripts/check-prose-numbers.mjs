#!/usr/bin/env node
/* =====================================================================
   check-prose-numbers.mjs -- the LIVE numbers of CLAUDE.md, confronted
   against the thing that produces each one. (PND-172)

   WHY THIS EXISTS, measured and not argued. Every frontier of this
   repository works by confronting two declarations of the same fact:
   nine registries for the role vocabulary, both directions for the
   event vocabulary, 23 slots for the version, two lists for the
   battery. CLAUDE.md -- the document every session reads BEFORE its
   first action -- was confronted against nothing. Measured on
   2026-11-28, it carried two numbers the tree contradicts:

     "la 6.4 nombra los 131 eventos"      the gate measures 132
     "son publicos solo los nueve docs"   the producer declares 10

   And the second one had gone stale ONE DAY after being written. The
   first was never true: section 6.4 named 132 the day it was born
   (git show v2.8.0:SPEC.md over 6.4 gives the same 132 names as HEAD)
   and scripts/check-event-vocabulary.mjs has been byte-identical
   since, so the prose was off by one from the start. A third was
   found by this gate's first run: the chain had grown to 64 steps
   while the prose still said 62.

   The asymmetry that explains all three: the "46 roles without a
   completion event" in that SAME sentence IS correct and IS gated --
   because that number is written inside SPEC.md, which
   check-role-registries.mjs reads. The numbers that drifted are
   exactly the ones living only in prose nothing confronts.

   WHAT IS A LIVE NUMBER AND WHAT IS NOT -- this is the judgment this
   gate encodes, and getting it wrong in either direction is a defect:

     LIVE      a claim in the present tense about what the tree IS
               today: how many roles the specification declares, how
               many events 6.4 names, how many steps the battery has.
               A live number has a producer, so it can be confronted,
               so it MUST be.
     FROZEN    a dated measurement: "medido el 2026-11-25: de 1154 a
               901 archivos", "45 677 elementos en 526 paginas", "esa
               vez tardo 21 minutos". These are facts about a day and
               they are CORRECT as written. Confronting one against
               today's tree would turn a true sentence red (working
               agreement rule 14: a measurement that does not
               reproduce is retired WITH its reason, not quietly
               re-pointed at today).

   So the table below is a declaration, not a scan: a number is in
   here because somebody decided it is live. Adding a claim is cheap;
   leaving one out means it can drift, which is what PND-172 is.

   WHAT THIS GATE REFUSES:
     1. a claim whose number disagrees with its producer. The refusal
        names the producer command so the reader can re-measure.
     2. a claim whose anchor is NO LONGER IN THE DOCUMENT. That is the
        stale-exception rule the rest of the chain applies to its own
        tables: an entry here that matches nothing is a confrontation
        that silently stopped happening, which is worse than never
        having had it.
     3. an anchor that matches MORE than once -- the gate would be
        confronting an arbitrary one of them.

   SINCE 2026-11-30 THE SCOPE IS TWO DOCUMENTS (PND-183).
   docs/DISCREPANCIES.md carries the discrepancies waiting for an
   owner decision, and its header declares how many there are and how
   many are closed. That second number was NOT countable: the status
   line of an entry was written in four shapes -- eight of the
   twenty-four put the marker inside the bold, which a grep for the
   marker at the start of a line does not see -- so the only way to
   know how many were decided was to read all 24, which is exactly
   what nobody does before quoting the number. The header had already
   gone stale twice. So this gate now ALSO refuses an entry whose
   status line does not start with ABIERTA or CERRADA: the number
   stays countable because the shape is gated, not because somebody
   remembered.

   WHAT IT DOES NOT COVER, said out loud: docs/STATUS.md carries
   dozens of numbers and each one already travels with the command
   that produced it, by that document's own convention; and
   docs/DECISIONS.md is a historical record where a number inside a
   quoted decision is part of the record. Neither is in scope here.

   Its red is scripts/test-prose-numbers.mjs.

   Usage:  node scripts/check-prose-numbers.mjs [--survey]
   Exit:   0 every live number agrees with its producer, 1 one does not
   ===================================================================== */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { extractRoles, extractRoleAliases } from './spec-levels.mjs';
import { PUBLIC_DOC_FAMILIES } from './check-docs-publication.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** Spanish number words this gate can read, for claims written out. */
export const WORDS = {
  uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
  ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13,
  catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20,
};

export function wordToNumber(w) {
  const key = String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return Object.prototype.hasOwnProperty.call(WORDS, key) ? WORDS[key] : null;
}

/* ---- the producers ------------------------------------------------ */

/** What SPEC.md 6.4 names, asked of its own gate rather than parsed
    a second time here. A second parser of the same table is the
    producer/consumer asymmetry this whole chain exists to remove. */
export function eventsNamedBy64() {
  const out = execFileSync('node', [path.join(ROOT, 'scripts/check-event-vocabulary.mjs')],
    { cwd: ROOT }).toString('utf8');
  const m = /named by SPEC\.md 6\.4\s+(\d+)/.exec(out);
  if (!m) {
    throw new Error('check-event-vocabulary.mjs no longer prints "named by SPEC.md 6.4 <n>": '
      + 'this gate asks IT for the number instead of parsing 6.4 twice, so a change in its '
      + 'output has to be followed here.');
  }
  return Number(m[1]);
}

/** Steps of the battery, from the only place that defines it. */
export function chainSteps() {
  const pkg = JSON.parse(read('package.json'));
  return pkg.scripts['check:release'].split(' && ').length;
}

/** Scripts the battery NAMES, which is not the same number as its
    steps and cannot be derived from it: `npm --prefix runtime test`
    is a step and not a script. CLAUDE.md narrates how the chain grew
    as a series of script counts, and that series was confronted
    against nothing -- it closed at 69 while the tree already had 70,
    and had gone one behind twice (PND-182). The dated stretches of
    the series stay as written (they are measurements of their day);
    what this confronts is its ENDPOINT, which is a claim about
    today. */
export function chainScripts() {
  const pkg = JSON.parse(read('package.json'));
  return pkg.scripts['check:release'].split(' && ')
    .filter((s) => /\b(scripts|e2e)\//.test(s)).length;
}

/* ---- the second document: docs/DISCREPANCIES.md ------------------- */

export const DISCREPANCIES_DOC = 'docs/DISCREPANCIES.md';

/** One record per entry, with the first word of its status line.
    Pure over the text so the red can plant prose. */
export function discrepancyEntries(text) {
  const entries = [];
  let cur = null;
  for (const line of text.split('\n')) {
    const h = /^### (D-\d+)\b/.exec(line);
    if (h) { cur = { id: h[1], status: null, statusLines: 0 }; entries.push(cur); continue; }
    if (!cur) continue;
    const s = /^\*\*Estado:\*\*\s*(\S+)/.exec(line);
    /* Trailing punctuation is not part of the state: an entry whose
       status reads 'ABIERTA.' is machine-readable, one that reads 'no
       traida todavia' is not, and the refusal has to name the word it
       actually found. */
    if (s) { cur.statusLines += 1; if (cur.status === null) cur.status = s[1].replace(/[.,;:]+$/, ''); }
  }
  return entries;
}

export const DISCREPANCY_STATES = ['ABIERTA', 'CERRADA'];

/** The shape that makes the header's numbers countable. An entry
    with no status line, with two, or with a first word that is
    neither of the two states is refused BY NAME -- the id is in the
    refusal so the reader does not have to find it. */
export function auditDiscrepancyStatus(text) {
  const problems = [];
  const entries = discrepancyEntries(text);
  if (entries.length === 0) {
    problems.push({
      what: 'a document this gate could not read',
      detail: DISCREPANCIES_DOC + ' has no "### D-nn" entry: either the document changed'
        + ' shape -- re-point this reader -- or it was emptied. A reader that finds nothing'
        + ' would report every number as agreeing over an empty file.',
    });
    return { problems, entries };
  }
  for (const e of entries) {
    if (e.statusLines === 0) {
      problems.push({
        what: 'an entry with no machine-readable status',
        detail: e.id + ' carries no status line at the start of a line, so "how many'
          + ' are decided" cannot be counted with a command and the header number can go'
          + ' stale unnoticed. Give it one, starting with ' + DISCREPANCY_STATES.join(' or ') + '.',
      });
    } else if (e.statusLines > 1) {
      problems.push({
        what: 'an entry with two status lines',
        detail: e.id + ' carries ' + e.statusLines + ' status lines, so a count over'
          + ' the document disagrees with a count over its entries.',
      });
    } else if (!DISCREPANCY_STATES.includes(e.status)) {
      problems.push({
        what: 'a status line that does not start with a state',
        detail: e.id + ' starts its status with ' + JSON.stringify(e.status) + '. The two'
          + ' states are ' + DISCREPANCY_STATES.join(' and ') + ', and the word has to be'
          + ' FIRST and on the same line as the marker: the four shapes this document used'
          + ' to carry are what made its total uncountable (PND-183).',
      });
    }
  }
  return { problems, entries };
}

export function discrepancyCount(state) {
  const entries = discrepancyEntries(read(DISCREPANCIES_DOC));
  if (state === null) return entries.length;
  return entries.filter((e) => e.status === state).length;
}

/** Roles with NO completion event: the canonical set minus the click
    families, taken from the DERIVED artefact the chain already pins
    against the runtime map (registry 5 of check-role-registries). */
export function rolesWithoutCompletionEvent() {
  const levels = JSON.parse(read('runtime/dist/cli-levels.json'));
  const clickable = Object.keys(levels.click_observable_roles || {}).length;
  return extractRoles(read('SPEC.md')).length - clickable;
}

export function treeVersion() {
  const m = /version:\s*'([0-9][^']*)',\s*\n\s*spec_version:/.exec(read('js/nac.js'));
  if (!m) throw new Error('js/nac.js no longer declares version: -- that constant IS the version');
  return m[1];
}

export function treeSpecVersion() {
  const m = /\n\s*spec_version:\s*'([0-9][^']*)'/.exec(read('js/nac.js'));
  if (!m) throw new Error('js/nac.js no longer declares spec_version:');
  return m[1];
}

/* ---- the declaration: the LIVE numbers of CLAUDE.md -------------- */

/**
 * Each claim: what it is, where to find it (one capture group holding
 * the number or its Spanish word), what produces the truth, and the
 * command a reader runs to see it for themselves.
 */
export const CLAIMS = [
  {
    label: 'canonical roles declared by SPEC.md section 1',
    /* "Hoy la seccion 1 declara **70 roles**" */
    locate: /la secci.n 1 declara\s+\*\*(\d+) roles\*\*/,
    produce: () => extractRoles(read('SPEC.md')).length,
    command: 'node scripts/check-role-registries.mjs',
  },
  {
    label: 'declared aliases of SPEC.md 1.5',
    locate: /la 1\.5 declara\s+\*\*(\d+) alias\*\*/,
    produce: () => Object.keys(extractRoleAliases(read('SPEC.md'))).length,
    command: 'node scripts/check-role-registries.mjs',
  },
  {
    label: 'events named by SPEC.md 6.4',
    locate: /la 6\.4 nombra\s+los\s+\*\*(\d+) eventos\*\*/,
    produce: eventsNamedBy64,
    command: 'node scripts/check-event-vocabulary.mjs',
  },
  {
    label: 'canonical roles with no completion event',
    locate: /\*\*(\d+) roles sin evento de finalizaci.n\*\*/,
    produce: rolesWithoutCompletionEvent,
    command: 'node scripts/check-role-registries.mjs',
  },
  {
    label: 'steps of the battery',
    locate: /`check:release` tiene\s+\*\*(\d+) pasos\*\*/,
    produce: chainSteps,
    command: 'node -e "console.log(require(\'./package.json\').scripts[\'check:release\'].split(\' && \').length)"',
  },
  {
    label: 'scripts the battery names (the endpoint of the chain series)',
    locate: /la cadena nombra \*\*(\d+) scripts\*\*/,
    produce: chainScripts,
    command: 'node -e "console.log(require(\'./package.json\').scripts[\'check:release\']'
      + '.split(\' && \').filter(s=>/(scripts|e2e)\\//.test(s)).length)"',
  },
  {
    label: 'public document families under docs/',
    /* Written out in words: "son publicos **solo los nueve documentos**" */
    locate: /son p.blicos \*\*s.lo\s+los ([a-z]+) documentos que el sitio/,
    produce: () => PUBLIC_DOC_FAMILIES.length,
    command: 'node scripts/check-docs-publication.mjs',
    asWord: true,
  },
  {
    label: 'the version the tree declares',
    locate: /\(en el .rbol `([0-9][0-9.]*)`/,
    produce: treeVersion,
    command: 'node scripts/check-version-coherence.mjs',
    text: true,
  },
  {
    label: 'the specification version the tree declares',
    locate: /especificaci.n `([0-9][0-9.]*)`;/,
    produce: treeSpecVersion,
    command: 'node scripts/check-version-coherence.mjs',
    text: true,
  },
];

/* ---- the declaration: the LIVE numbers of DISCREPANCIES.md ------- */

/** The header of that document declares its three counts with the
    command that produces each one. They are live by construction:
    adding an entry moves them. */
export const DISCREPANCY_CLAIMS = [
  {
    label: 'entries of docs/DISCREPANCIES.md',
    locate: /-> \*\*(\d+) entradas\*\*/,
    produce: () => discrepancyCount(null),
    command: "grep -c '^### D-' docs/DISCREPANCIES.md",
  },
  {
    label: 'closed discrepancies',
    locate: /-> \*\*(\d+) cerradas\*\*/,
    produce: () => discrepancyCount('CERRADA'),
    command: "grep -c 'Estado.* CERRADA' docs/DISCREPANCIES.md",
  },
  {
    label: 'open discrepancies',
    locate: /-> \*\*(\d+) abiertas\*\*/,
    produce: () => discrepancyCount('ABIERTA'),
    command: "grep -c 'Estado.* ABIERTA' docs/DISCREPANCIES.md",
  },
];

/* ---- the audit ---------------------------------------------------- */

/** Pure over the document text so its red can plant prose. */
export function audit(doc, claims) {
  const problems = [];
  const notes = [];
  for (const c of claims) {
    const all = doc.match(new RegExp(c.locate.source, c.locate.flags.includes('g')
      ? c.locate.flags : c.locate.flags + 'g'));
    if (!all || all.length === 0) {
      problems.push({
        what: 'a confrontation that silently stopped happening',
        detail: 'the claim "' + c.label + '" is no longer in the document: nothing matches '
          + String(c.locate) + '. Either the sentence was reworded -- re-point this entry -- or'
          + ' the claim is gone and the entry has to go with it. An entry matching nothing is a'
          + ' number nobody confronts, which is the defect this gate was written for.',
      });
      continue;
    }
    if (all.length > 1) {
      problems.push({
        what: 'an ambiguous anchor',
        detail: 'the claim "' + c.label + '" matches ' + all.length + ' times, so this gate would'
          + ' be confronting an arbitrary one of them. Make the anchor name its sentence.',
      });
      continue;
    }
    const m = c.locate.exec(doc);
    const raw = m[1];
    const claimed = c.text ? raw : (c.asWord ? wordToNumber(raw) : Number(raw));
    let truth;
    try {
      truth = c.produce();
    } catch (e) {
      problems.push({
        what: 'a producer this gate could not ask',
        detail: c.label + ': ' + (e && e.message ? e.message : String(e)),
      });
      continue;
    }
    if (c.asWord && claimed === null) {
      problems.push({
        what: 'a number written in a word this gate cannot read',
        detail: c.label + ': the document says "' + raw + '" and the producer says ' + truth
          + '. Add the word to WORDS, or write the digits.',
      });
      continue;
    }
    if (String(claimed) !== String(truth)) {
      problems.push({
        what: 'a live number the tree contradicts',
        detail: c.label + ': the document says ' + JSON.stringify(raw) + ', the producer says '
          + JSON.stringify(String(truth)) + '. Re-measure with: ' + c.command,
      });
      continue;
    }
    notes.push({ what: c.label, detail: String(truth) + ' (agrees)' });
  }
  return { problems, notes };
}

function main() {
  const survey = process.argv.includes('--survey');
  const claudeDoc = read('CLAUDE.md');
  const discDoc = read(DISCREPANCIES_DOC);

  const a = audit(claudeDoc, CLAIMS);
  const b = audit(discDoc, DISCREPANCY_CLAIMS);
  const shape = auditDiscrepancyStatus(discDoc);

  const notes = a.notes.concat(b.notes);
  const problems = a.problems
    .map((p) => Object.assign({ where: 'CLAUDE.md' }, p))
    .concat(b.problems.map((p) => Object.assign({ where: DISCREPANCIES_DOC }, p)))
    .concat(shape.problems.map((p) => Object.assign({ where: DISCREPANCIES_DOC }, p)));

  if (survey) {
    for (const n of notes) process.stdout.write('  ok    ' + n.what + ': ' + n.detail + '\n');
    process.stdout.write('  ok    status lines of ' + DISCREPANCIES_DOC + ': '
      + shape.entries.length + ' entries, all machine-readable\n');
  }
  if (problems.length) {
    process.stderr.write('prose numbers: REFUSED -- ' + problems.length + ' finding(s)\n');
    for (const p of problems) {
      process.stderr.write('  FAIL  [' + p.where + '] ' + p.what + '\n        ' + p.detail + '\n');
    }
    process.exit(1);
  }
  process.stdout.write('prose numbers OK: ' + notes.length
    + ' live numbers of CLAUDE.md and ' + DISCREPANCIES_DOC
    + ' agree with their producers, and the ' + shape.entries.length
    + ' entries of ' + DISCREPANCIES_DOC + ' carry a machine-readable status\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
