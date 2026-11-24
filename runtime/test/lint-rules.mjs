/**
 * lint-rules.mjs -- the behaviour suite of the static lint that
 * `nac validate <dir>` runs.
 *
 * WHY IT EXISTS. The static lint shipped with no suite of its own. The
 * only thing exercising it was one line of smoke.mjs -- "point it at
 * ../demos and expect no [ERROR]" -- which (a) reached outside the
 * package for a directory `files` does not publish, and (b) could only
 * ever catch a lint that got NOISIER, never one that went blind or one
 * that cried wolf.
 *
 * Measured 2026-11-24, both failure modes were live at once:
 *
 *   - CRYING WOLF: the role set was a hand-typed copy of 18 of the 20
 *     canonical roles of SPEC.md section 1, missing `draggable` and
 *     `drop-target` (added to the table in 1.6.2). A page using them
 *     exactly as the specification says got two [ERROR] findings. Of
 *     every defect on the list that was the only one that tells an
 *     adopter who did everything right that they are wrong.
 *   - LYING ABOUT ITSELF: the generator's comment listed a finding
 *     code the lint has never emitted (`duplicate_nac_id`) and omitted
 *     one it does (`tab_id_manifest_role_drift`), so a reader believed
 *     the package shipped a duplicate-id check that was never written.
 *
 * The role assertion below re-parses the normative table out of the
 * SPEC.md that SHIPS WITH THE PACKAGE, with its own parser, on
 * purpose: importing the same extractor the build uses would compare a
 * fingerprint against itself and pass over any defect inside it.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { staticLint } from '../dist/cli-lint.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const PKG_DIR   = path.resolve(__dirname, '..');
const FIXTURES  = path.join(__dirname, 'fixtures', 'lint');

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

/* ------------------------------------------------------------------
   1. A conforming page produces nothing.
   ------------------------------------------------------------------ */
const conforming = staticLint(path.join(FIXTURES, 'conforming'));
check('a page using all 20 canonical roles produces zero findings',
  conforming.length === 0,
  JSON.stringify(conforming.map((f) => f.code + ':' + f.message)));

/* ------------------------------------------------------------------
   2. The lint knows every role the shipped SPEC.md declares.

   Parsed here independently: section 1, table rows only. The header
   row has no backticks and the separator row has no letters, so
   neither matches.
   ------------------------------------------------------------------ */
const specPath = path.join(PKG_DIR, 'SPEC.md');
check('the package ships the SPEC.md this assertion reads',
  fs.existsSync(specPath), specPath);

if (fs.existsSync(specPath)) {
  const spec = fs.readFileSync(specPath, 'utf8');
  const start = spec.indexOf('\n## 1. Roles');
  const end   = spec.indexOf('\n## ', start + 1);
  const body  = spec.slice(start, end < 0 ? spec.length : end);
  const declared = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^\|\s*`([a-z][a-z0-9-]*)`\s*\|/);
    if (m && declared.indexOf(m[1]) < 0) declared.push(m[1]);
  }
  check('SPEC.md section 1 still declares at least 20 canonical roles',
    declared.length >= 20, 'found ' + declared.length + ': ' + declared.join(','));

  /* Ask the lint itself, one role at a time, through its public
     behaviour: a manifest entry carrying the role must NOT be
     reported as unknown. That is stronger than reading its Set --
     it is the thing an adopter actually experiences. */
  const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-roles-'));
  const unknown = [];
  for (const role of declared) {
    const id = 'probe.' + role.replace(/-/g, '_');
    fs.writeFileSync(path.join(tmp, 'probe.html'),
      '<div data-nac-id="' + id + '" data-nac-role="' + role + '"></div>'
      + '<script>NAC.register({ plugin_slug: "probe", elements: ['
      + '{ id: "' + id + '", role: "' + role + '" }'
      + '] });</script>');
    const out = staticLint(tmp);
    if (out.some((f) => f.code === 'manifest_role_unknown')) unknown.push(role);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  check('every role SPEC.md declares is accepted by the lint',
    unknown.length === 0,
    'reported as unknown: ' + unknown.join(','));
}

/* ------------------------------------------------------------------
   3. The lint still cries when it should. A role nobody declared,
      inside a manifest, is reported -- otherwise assertion 2 above
      could be satisfied by a lint that accepts everything.
   ------------------------------------------------------------------ */
{
  const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-neg-'));
  fs.writeFileSync(path.join(tmp, 'bad.html'),
    '<div data-nac-id="bad.one" data-nac-role="totalmente-inventado"></div>'
    + '<script>NAC.register({ plugin_slug: "bad", elements: ['
    + '{ id: "bad.one", role: "totalmente-inventado" }'
    + '] });</script>');
  const out = staticLint(tmp);
  fs.rmSync(tmp, { recursive: true, force: true });
  check('control: an undeclared role in a manifest IS still reported',
    out.some((f) => f.code === 'manifest_role_unknown'),
    JSON.stringify(out.map((f) => f.code)));
}

/* ------------------------------------------------------------------
   4. The finding codes the lint emits are the ones it documents.
      This is the red of the comment defect: `duplicate_nac_id` was
      named for long enough that a reader could rely on it.
   ------------------------------------------------------------------ */
{
  const src = fs.readFileSync(path.join(PKG_DIR, 'dist', 'cli-lint.mjs'), 'utf8');
  const emitted = [...new Set(
    [...src.matchAll(/code:\s*'([a-z_]+)'/g)].map((m) => m[1])
  )].sort();
  const expected = [
    'manifest_dom_role_mismatch',
    'manifest_role_unknown',
    'tab_id_manifest_role_drift',
    'tab_role_drift',
  ];
  check('the lint emits exactly the four documented finding codes',
    JSON.stringify(emitted) === JSON.stringify(expected),
    'emitted ' + JSON.stringify(emitted));
  check('duplicate_nac_id is not claimed anywhere in the shipped lint',
    !src.includes('duplicate_nac_id'));

  /* And the place the claim actually lived: the GENERATOR's comment.
     The first version of this assertion read the emitted module only,
     where the string had never been -- so it passed over the very
     defect it was written for. The generator ships only in the
     repository, so the assertion is conditional on finding it, and
     says so when it cannot. */
  const genPath = path.join(PKG_DIR, 'build.mjs');
  if (fs.existsSync(genPath)) {
    const gen = fs.readFileSync(genPath, 'utf8');
    /* The BULLET LIST of produced findings, not any mention of the
       string: the comment that records this defect has to be free to
       name duplicate_nac_id while explaining that it never existed.
       The first version of this check forbade the substring and went
       red on its own explanation. */
    const documented = [...new Set(
      [...gen.matchAll(/^\s*\/\/\s*-\s*([a-z_]+)\s*\(/gm)].map((m) => m[1])
    )].sort();
    check('the generator documents exactly the finding codes the lint emits',
      JSON.stringify(documented) === JSON.stringify(expected),
      'documented ' + JSON.stringify(documented) + ' vs emitted ' + JSON.stringify(expected));
  } else {
    console.log('SKIP the generator comment assertions -- runtime/build.mjs is not in the package, only in the repository');
  }
}

console.log('');
if (failures === 0) console.log('LINT-RULES PASS');
else console.error('LINT-RULES FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
