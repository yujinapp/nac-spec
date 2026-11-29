/* runtime-literals.mjs -- the ONE producer that reads a named literal
   out of the runtime source. (PND-174, 2026-11-28)

   WHY IT EXISTS, measured rather than argued. Until this file there
   were THREE parsers of the same hand-maintained literals in
   js/nac.js, and they did not agree:

     1. scripts/check-role-registries.mjs -- stripped comments.
     2. scripts/build-contract-api.mjs    -- did NOT.
     3. runtime/test/roles-click.mjs      -- did NOT.

   The disagreement was not theoretical. Every explanatory comment
   inside _KNOWN_ROLES_V22 names roles in single quotes, so (2)
   published 95 members for a Set of 78: api/latest/contract.json
   shipped `option` and `menu-item` three times each and 13 more
   twice, derived into the signed contract chain. And (3) reported
   three FAILs on a correct tree the day the 2.10.0 comment said
   "'menu-item' is in the family map above" -- a suite lying about
   the runtime because of a word in prose.

   The gate that should have caught the published duplicates only
   asserted that every published role was DECLARED. A duplicate is
   declared. It passed, printing "95 roles", and nothing compared 95
   with the 78 of the normative table.

   SO THE RULE: one extractor, imported. A second copy of this logic
   is the defect, not a convenience.

   WHAT EACH EXTRACTOR REFUSES, and why refusing beats returning:
     * the literal is absent or renamed  -> throw. A silently empty
       list published as the contract is worse than no contract.
     * the literal is declared twice     -> throw. An ambiguous
       anchor is how a mutation lands in the wrong place and a test
       reports that the gate passed.
     * fewer members than the floor      -> throw. A SHORT list is
       the exact shape of the defect these consumers exist to catch,
       arriving as a pass.
     * a member repeated once comments
       are removed                       -> throw, naming it. In a
       `new Set([...])` a repeat is never semantic: it is an edit
       that went in twice, and the consumer that publishes it turns
       the edit into data a machine believes.                      */

const DECL = { const: 'const', var: 'var', any: '(?:const|var)' };

/* Comments out, newlines and column positions kept, so a throw can
   still name a line and an anchor offset stays meaningful. */
export function stripComments(body) {
  return body
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/^(\s*)\/\/[^\n]*$/gm, '$1');
}

function anchor(src, name, file, open, declarator) {
  const rx = new RegExp('(?:^|[\\s;])' + (DECL[declarator] || DECL.any)
    + '\\s+' + name + '\\s*=\\s*' + open, 'g');
  const hits = [...src.matchAll(rx)];
  if (!hits.length) throw new Error('cannot find ' + name + ' in ' + file);
  if (hits.length > 1) {
    throw new Error(name + ' is declared ' + hits.length + ' times in ' + file
      + ' -- an ambiguous anchor cannot be read reliably');
  }
  return hits[0].index + hits[0][0].length;
}

function literalBody(src, name, file, open, close, declarator) {
  const from = anchor(src, name, file, open, declarator);
  const to = src.indexOf(close, from);
  if (to < 0) {
    throw new Error('cannot find the end (' + JSON.stringify(close) + ') of '
      + name + ' in ' + file);
  }
  return stripComments(src.slice(from, to));
}

function noRepeats(list, name, file) {
  const seen = new Set();
  const dup = [];
  for (const x of list) { if (seen.has(x)) dup.push(x); else seen.add(x); }
  if (dup.length) {
    throw new Error(name + ' in ' + file + ' repeats ' + [...new Set(dup)].join(', ')
      + ' once comments are removed -- a repeated member of a Set literal is an'
      + ' edit that went in twice, and a consumer that publishes it makes it data');
  }
}

/* `const NAME = new Set([ 'a', 'b', ... ]);` -> ['a','b',...] */
export function setLiteral(src, name, file, opts = {}) {
  const floor = opts.floor === undefined ? 5 : opts.floor;
  const body = literalBody(src, name, file, 'new\\s+Set\\(\\[', '])', opts.declarator);
  const out = [...body.matchAll(/'([a-z][a-z0-9:-]*)'/g)].map((m) => m[1]);
  if (out.length < floor) {
    throw new Error(name + ' in ' + file + ' yielded only ' + out.length
      + ' entries (floor ' + floor + ')');
  }
  noRepeats(out, name, file);
  return out;
}

/* `const NAME = { 'k': <v>, ... };` -> { k: v }, via the caller's rx,
   which must capture the key in $1 and the value in $2. */
export function objectKeys(src, name, file, rx, opts = {}) {
  const floor = opts.floor === undefined ? 1 : opts.floor;
  const body = literalBody(src, name, file, '\\{',
    opts.close || '\n  };', opts.declarator);
  const pairs = [...body.matchAll(rx)].map((m) => [m[1], m[2]]);
  if (pairs.length < floor) {
    throw new Error(name + ' in ' + file + ' yielded only ' + pairs.length
      + ' entries (floor ' + floor + ')');
  }
  noRepeats(pairs.map((p) => p[0]), name, file);
  return Object.fromEntries(pairs);
}

/* `var NAME = { 'from': 'to', ... };` -> { from: 'to' } */
export function mapLiteral(src, name, file, opts = {}) {
  return objectKeys(src, name, file,
    /'([a-z][a-z0-9:-]*)'\s*:\s*'([a-z][a-z0-9-]*)'/g,
    { floor: opts.floor === undefined ? 5 : opts.floor,
      declarator: opts.declarator || 'any',
      close: opts.close });
}
