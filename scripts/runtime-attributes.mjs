/* runtime-attributes.mjs -- the ONE producer that says which
   data-nac-* attributes the runtime touches, and HOW. (PND-175,
   2026-11-28)

   WHY IT EXISTS, measured rather than argued. On 2026-11-28 the
   three registries of the attribute vocabulary were confronted for
   the first time and no two of them agreed:

     * the runtime READS 43 distinct data-nac-* attributes from the
       adopter's markup;
     * api/latest/contract.json published 49 of them as data, from a
       whole-file regex over js/nac.js alone that was blind to
       comments and made no distinction between an attribute the
       author writes and one the runtime maintains;
     * SPEC.md -- the normative text -- named ELEVEN, and one of
       those eleven (`data-nac-hint`) has never existed in the
       runtime in any version. The attribute that does exist is
       `data-nac-a11y-hint`, which the normative text never named.

   So an adopter writing the documented attribute got nothing, and an
   adopter writing `data-nac-value` -- which click() reads to decide
   whether a nac:field:changed belongs to the element it clicked --
   depended on something the contract never promised.

   THE CLASSIFICATION, and why it is the whole point. "The runtime
   mentions this attribute" is not a useful fact. Three different
   facts are:

     READ    the runtime asks the DOM for it (getAttribute,
             hasAttribute, a MutationObserver attributeFilter) or
             resolves a selector with it. An attribute in this class
             is one the ADOPTER AUTHORS: it must be declared, or the
             adopter is guessing.
     WRITE   the runtime sets or removes it. On its own, this is
             bookkeeping the adopter must not fight.
     EMIT    the runtime prints it into markup it generates itself.
     MENTION anything else -- an attribute name inside a human
             message, for instance. Not a consumer, so it does not
             enter the vocabulary.

   An attribute can be READ and WRITE both: `data-nac-state` is
   authored with its initial value and maintained by the runtime
   afterwards. That is not a contradiction, it is a column.

   Comments are blanked before classifying, for the reason PND-174
   cost: every explanatory comment in this runtime names attributes
   in quotes, and a parser that counts them reports a vocabulary
   nobody wrote.                                                   */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripComments } from './runtime-literals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* The four files the published package builds its four entries from.
   Scoped on purpose: these are the runtime. A demo or a page that
   invents an attribute is not the protocol. */
export const RUNTIME_FILES = [
  'js/nac.js',
  'js/nac-v2-extensions.js',
  'js/nac-mcp-interop.js',
  'js/nac-chat-client.js',
];

const ATTR = /data-nac-[a-z0-9-]+/g;

/* How far back an attributeFilter / querySelectorAll array can start
   from the line carrying the name. Measured against js/nac.js: the
   longest such literal spans three lines. */
const WINDOW = 3;

export function classifyAttributes(files = RUNTIME_FILES) {
  const out = new Map();
  const touch = (attr, kind, where) => {
    if (!out.has(attr)) {
      out.set(attr, { attr, read: 0, write: 0, select: 0, emit: 0, mention: 0, where: [] });
    }
    const e = out.get(attr);
    e[kind] += 1;
    if (e.where.length < 4) e.where.push(where);
  };

  for (const rel of files) {
    const lines = stripComments(fs.readFileSync(path.join(ROOT, rel), 'utf8')).split('\n');
    lines.forEach((line, i) => {
      const near = lines.slice(Math.max(0, i - WINDOW), i + 1).join('\n');
      for (const m of line.matchAll(ATTR)) {
        const attr = m[0];
        const before = line.slice(0, m.index);
        const after = line.slice(m.index + attr.length);
        const where = rel.replace(/^js\//, '') + ':' + (i + 1);

        if (/(?:get|has)Attribute\(\s*['"]$/.test(before)) touch(attr, 'read', where);
        else if (/(?:set|remove)Attribute\(\s*['"]$/.test(before)) touch(attr, 'write', where);
        else if (/attributeName\s*===?\s*['"]$/.test(before)) touch(attr, 'read', where);
        else if (before.endsWith('[')) touch(attr, 'select', where);
        else if (/attributeFilter\s*:\s*\[[^\]]*$/.test(near)) touch(attr, 'read', where);
        else if (/^="/.test(after) && /['"]\s*<|<[a-z]+ /.test(before)) touch(attr, 'emit', where);
        else touch(attr, 'mention', where);
      }
    });
  }
  return out;
}

/* The vocabulary, partitioned the way SPEC.md 2.5 declares it.
   AUTHORED  = the runtime looks for it, so an author writes it.
   MAINTAINED = the runtime only ever puts it there. */
export function attributeVocabulary(files = RUNTIME_FILES) {
  const all = classifyAttributes(files);
  const authored = [];
  const maintained = [];
  const mentionOnly = [];
  for (const e of [...all.values()].sort((a, b) => a.attr.localeCompare(b.attr))) {
    if (e.read || e.select) authored.push(e);
    else if (e.write || e.emit) maintained.push(e);
    else mentionOnly.push(e);
  }
  return { all, authored, maintained, mentionOnly };
}

/* Every attribute the vocabulary covers, sorted -- the list the
   contract publishes and the gate confronts. */
export function declaredAttributeNames(files = RUNTIME_FILES) {
  const { authored, maintained } = attributeVocabulary(files);
  return [...authored, ...maintained].map((e) => e.attr).sort();
}
