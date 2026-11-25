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
import { staticLint, manifestInventory } from '../dist/cli-lint.mjs';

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
    [...src.matchAll(/code:\s*'([a-z0-9_]+)'/g)].map((m) => m[1])
  )].sort();
  /* FOURTEEN since 2.8.0. Four rules existed; four were added on
     2026-11-24 for findings the lint was silent about; six came with
     the v2.8 vocabulary -- two that split a spelling with a canonical
     form away from a word that does not exist (which the old
     dom_role_unknown conflated, giving the reader no way to tell
     "migrate this" from "this is wrong"), and four for the static half
     of the role registry of SPEC.md 1.4.

     Sorted, so the assertion does not depend on emission order, and
     exhaustive, so a rule added without being documented fails here.
     That is the point: the red this case exists for is the comment
     that named `duplicate_nac_id` long enough for a reader to rely
     on it. */
  const expected = [
    'dom_role_legacy_spelling',
    'dom_role_unknown',
    'drag_type_unsatisfiable',
    'label_i18n_incomplete',
    'manifest_dom_role_mismatch',
    'manifest_role_legacy_spelling',
    'manifest_role_unknown',
    'opens_dangling',
    'role_registration_orphan',
    'role_registration_undeclared',
    'role_registry_empty',
    'role_registry_unreadable',
    'tab_id_manifest_role_drift',
    'tab_role_drift',
  ];
  check('the lint emits exactly the fourteen documented finding codes',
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
    /* The BULLET LIST of produced findings inside buildCliLint(), not
       any mention of the string anywhere in the file: the comment that
       records this defect has to be free to name duplicate_nac_id
       while explaining that it never existed. The first version of
       this check forbade the substring and went red on its own
       explanation; the second read the whole file and broke when the
       list moved from a line-comment block into a block comment.
       Scoped to the function now, and tolerant of either style. */
    const fnStart = gen.indexOf('function buildCliLint() {');
    const fnEnd = gen.indexOf(String.fromCharCode(10) + '}', fnStart);
    check('runtime/build.mjs still has a buildCliLint() to read',
      fnStart >= 0 && fnEnd > fnStart, 'fnStart=' + fnStart + ' fnEnd=' + fnEnd);
    const fnBody = gen.slice(fnStart, fnEnd < 0 ? gen.length : fnEnd);
    const documented = [...new Set(
      [...fnBody.matchAll(/^[ \t]*(?:\/\/[ \t]*)?-[ \t]*([a-z0-9_]+)[ \t]*\(/gm)].map((m) => m[1])
    )].sort();
    check('the generator documents exactly the finding codes the lint emits',
      JSON.stringify(documented) === JSON.stringify(expected),
      'documented ' + JSON.stringify(documented) + ' vs emitted ' + JSON.stringify(expected));
  } else {
    console.log('SKIP the generator comment assertions -- runtime/build.mjs is not in the package, only in the repository');
  }
}

/* ------------------------------------------------------------------
   5. The eight rules, measured against one page that trips each of
      them exactly once -- and against the cases each must stay quiet
      about. The fixture is the same shape as the 2026-11-24
      measurement that opened the CLI block of the defect list: back
      then it declared six defects and the lint reported three
      findings, two of which were false positives.
   ------------------------------------------------------------------ */
{
  const offending = staticLint(path.join(FIXTURES, 'offending'));
  const codes = offending.map((f) => f.code);
  const sevOf = (code) => (offending.find((f) => f.code === code) || {}).severity;

  for (const code of [
    'tab_role_drift',
    'manifest_role_unknown',
    'manifest_dom_role_mismatch',
    'tab_id_manifest_role_drift',
    'dom_role_unknown',
    'opens_dangling',
    'label_i18n_incomplete',
    'drag_type_unsatisfiable',
  ]) {
    check('the offending fixture is reported for ' + code,
      codes.indexOf(code) >= 0, JSON.stringify(codes));
  }

  /* TF-B02 is worth stating separately: the fixture registers through
     NAC.register(slug, manifest), the two-argument form the build
     declares supported. The old extractor required `(` to be followed
     by `{`, so that call produced ZERO findings and all four manifest
     rules approved what they never read. Three of the codes above can
     ONLY come from that manifest, so if the extractor goes blind again
     they go quiet rather than wrong -- which is the failure mode that
     needs pinning, because silence looks like success. */
  check('the two-argument NAC.register form is extracted at all',
    codes.indexOf('manifest_role_unknown') >= 0
    && codes.indexOf('manifest_dom_role_mismatch') >= 0
    && codes.indexOf('tab_id_manifest_role_drift') >= 0,
    JSON.stringify(codes));

  /* And the nested object before elements[]: the old lazy pattern cut
     the manifest at the first `}` followed by `)`, so elements after a
     nested object were invisible. fx.save is the LAST element. */
  check('a nested object before elements[] does not truncate the manifest',
    offending.some((f) => f.code === 'label_i18n_incomplete' && /fx\.save/.test(f.message)),
    JSON.stringify(offending.map((f) => f.code)));

  /* The severities, asserted as data. runtime/test/smoke.mjs requires
     no [ERROR] over demos/, so a rule that silently graduates to error
     breaks the battery somewhere else entirely -- coupling worth
     pinning where the decision was made. Measured over demos/ on
     2026-11-24: 9 findings, 0 of them errors. */
  check('dom_role_unknown is a warning, not an error',
    sevOf('dom_role_unknown') === 'warn', String(sevOf('dom_role_unknown')));
  check('label_i18n_incomplete is a warning',
    sevOf('label_i18n_incomplete') === 'warn', String(sevOf('label_i18n_incomplete')));
  check('drag_type_unsatisfiable is a warning',
    sevOf('drag_type_unsatisfiable') === 'warn', String(sevOf('drag_type_unsatisfiable')));
  check('opens_dangling is an error',
    sevOf('opens_dangling') === 'error', String(sevOf('opens_dangling')));

  /* The quiet cases, one per rule that could cry wolf. */
  check('a data-nac-opens that resolves is not reported',
    !offending.some((f) => f.code === 'opens_dangling' && /fx\.panel\.real/.test(f.message)),
    JSON.stringify(offending.filter((f) => f.code === 'opens_dangling').map((f) => f.message)));
  check('an UNTYPED draggable is not reported: the runtime treats it as compatible',
    !offending.some((f) => f.code === 'drag_type_unsatisfiable' && /fx\.loose/.test(f.message)));
  check('exactly one drag type is reported, the unsatisfiable one',
    offending.filter((f) => f.code === 'drag_type_unsatisfiable').length === 1,
    JSON.stringify(offending.filter((f) => f.code === 'drag_type_unsatisfiable').map((f) => f.message)));

  /* And the conforming fixture stays at zero with all eight rules
     live, which is what makes the eight assertions above mean
     something: a lint that reported everything would also pass them. */
  check('the conforming fixture is still silent with all eight rules live',
    conforming.length === 0, JSON.stringify(conforming.map((f) => f.code)));
}

/* ------------------------------------------------------------------
   6. The three shortcuts of _dragTypesCompatible, which define what
      rule 8 must NOT report. Each gets its own fixture because
      getting any of them wrong makes the rule chirp on correct pages,
      and a rule that chirps gets switched off.
   ------------------------------------------------------------------ */
{
  const cases = [
    ['a drop target with NO accept attribute accepts everything',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target"></ul>', 0],
    ['a drop target accepting * accepts everything',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept="*"></ul>', 0],
    ['a * inside the comma list accepts everything',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept="row,*"></ul>', 0],
    ['an empty accept attribute accepts everything',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept=""></ul>', 0],
    ['matching is case-insensitive and trimmed, as the runtime does it',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="Card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept=" row , card "></ul>', 0],
    /* The literal first shortcut of _dragTypesCompatible:
       `if (!stype) return true`. An EMPTY drag-type attribute is an
       untyped source, so it is compatible with everything -- distinct
       from the attribute being absent, and the only case that pins
       the .filter(Boolean) in the rule. */
    ['an EMPTY drag-type attribute is an untyped source, compatible with everything',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type=""></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept="row"></ul>', 0],
    ['a type no target accepts IS reported',
      '<li data-nac-id="a" data-nac-role="draggable" data-nac-drag-type="card"></li>'
      + '<ul data-nac-id="b" data-nac-role="drop-target" data-nac-drag-accept="row"></ul>', 1],
  ];
  for (const [label, markup, expected] of cases) {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-drag-'));
    fs.writeFileSync(path.join(tmp, 'p.html'), markup);
    const out = staticLint(tmp).filter((f) => f.code === 'drag_type_unsatisfiable');
    fs.rmSync(tmp, { recursive: true, force: true });
    check(label, out.length === expected,
      'expected ' + expected + ', got ' + out.length + ': '
        + JSON.stringify(out.map((f) => f.message)));
  }
}

/* ------------------------------------------------------------------
   7. The inventory behind `nac plugins` (TF-B09). Same extractor as
      the lint, so the two commands cannot disagree about what a file
      declares -- which is why it is one function and not two.
   ------------------------------------------------------------------ */
{
  const inv = manifestInventory(path.join(FIXTURES, 'offending'));
  check('the inventory finds the plugin the two-argument form registers',
    inv.some((e) => e.plugin === 'fx'), JSON.stringify(inv));
  check('the inventory reports every element of that manifest',
    inv.length === 5, inv.length + ': ' + JSON.stringify(inv.map((e) => e.id)));
  check('every inventory entry carries the file it came from',
    inv.every((e) => typeof e.file === 'string' && e.file.length > 0),
    JSON.stringify(inv.map((e) => e.file)));
  check('the inventory reports the role as declared, canonical or not',
    inv.some((e) => e.id === 'fx.bad' && e.role === 'inventado-en-manifiesto'),
    JSON.stringify(inv.filter((e) => e.id === 'fx.bad')));

  /* The agreement, asserted rather than assumed: every id the lint
     blames on a manifest is an id the inventory also reports. */
  const invIds = new Set(inv.map((e) => e.id));
  const blamed = staticLint(path.join(FIXTURES, 'offending'))
    .filter((f) => f.code.indexOf('manifest') === 0 || f.code === 'tab_id_manifest_role_drift')
    .map((f) => (/id="([^"]+)"/.exec(f.message) || [])[1])
    .filter(Boolean);
  check('every id the manifest rules blame is an id the inventory reports',
    blamed.every((id) => invIds.has(id)),
    'blamed ' + JSON.stringify(blamed) + ' vs inventory ' + JSON.stringify([...invIds]));
}

console.log('');
if (failures === 0) console.log('LINT-RULES PASS');
else console.error('LINT-RULES FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
