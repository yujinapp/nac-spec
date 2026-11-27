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
/* Section 8 reads the module as a NAMESPACE on purpose: a named
   import of an export that does not exist yet is a link-time
   SyntaxError, which takes the whole suite down and reports nothing.
   Through the namespace a missing export is a readable FAIL, which is
   what a red test has to be before the fix exists. */
import * as lintMod from '../dist/cli-lint.mjs';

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
  /* SIXTEEN since 2026-11-27. Four rules existed; four were added on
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
    /* The fifteenth, 2026-11-27 (PND-134): not a rule about markup but
       about the LINT -- zero files read is reported as a refusal
       instead of as zero findings. It belongs on this list for the
       same reason as the others: a code the package emits and nobody
       documented is a code an adopter cannot act on. */
    'no_lintable_files',
    'opens_dangling',
    'role_registration_orphan',
    'role_registration_undeclared',
    'role_registry_empty',
    'role_registry_unreadable',
    /* The sixteenth, 2026-11-27 (PND-153): the lint follows a
       <script src> now, and this is what it says when it did NOT
       follow one and that could change the verdict on the page -- a
       remote URL, a root-absolute path, a path outside the linted
       root. A caveat the reader cannot see is worse than the
       finding it qualifies. */
    'script_not_read',
    'tab_id_manifest_role_drift',
    'tab_role_drift',
  ];
  check('the lint emits exactly the sixteen documented finding codes',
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

/* ------------------------------------------------------------------
   8. THE WALK, AND THE REFUSAL (PND-134, measured 2026-11-26 while
      evaluating an ERP with 983 Razor views).

      THE DEFECT. The walk accepted three extensions -- .html, .htm,
      .php -- in both of its call sites. An adopter whose markup lives
      in .cshtml (ASP.NET Razor), .jsx/.tsx (React, and this tree
      SHIPS a React demo) or .vue ran `nac validate <dir>`, the walk
      found nothing, and the lint printed "Total findings: 0". Not
      "no files I can read": zero findings, which is exactly what a
      conforming tree prints. A false green, and the most expensive
      class of defect this project has, because the adopter believes
      they are covered.

      WHY THE EXTENSION LIST IS NOT THE FIX, only half of it: the
      list will always be one framework behind. The other half is
      that the lint now SAYS how many files it read and REFUSES when
      it read none -- so the next framework produces a refusal naming
      what the walk knows, not a silent pass.
   ------------------------------------------------------------------ */
{
  const { LINT_EXTENSIONS, lintableFiles, lintTree } = lintMod;

  check('the lint exports the extension list it walks with',
    Array.isArray(LINT_EXTENSIONS) && LINT_EXTENSIONS.length > 0,
    JSON.stringify(LINT_EXTENSIONS));
  check('the lint exports the walk, so a caller can ask what it would read',
    typeof lintableFiles === 'function', typeof lintableFiles);
  check('the lint exports lintTree, which reports the files it read',
    typeof lintTree === 'function', typeof lintTree);

  /* The four extensions the measurement named, plus the two shapes of
     ASP.NET that ship markup. Asserted one by one rather than as a
     length, so a list that loses one of them fails by name. */
  for (const ext of ['.html', '.htm', '.php', '.cshtml', '.jsx', '.tsx', '.vue']) {
    check('the walk accepts ' + ext,
      Array.isArray(LINT_EXTENSIONS) && LINT_EXTENSIONS.indexOf(ext) >= 0,
      JSON.stringify(LINT_EXTENSIONS));
  }

  /* 8a. A Razor view is READ, and its findings carry its filename.
     The assertion is about the extension, not about which rules fire:
     every defect in the fixture is one the lint already knew how to
     name over an .html file. */
  const razor = staticLint(path.join(FIXTURES, 'razor'));
  check('a .cshtml view is linted at all',
    razor.length > 0, JSON.stringify(razor.map((f) => f.code)));
  check('a .cshtml view gets its dangling data-nac-opens reported',
    razor.some((f) => f.code === 'opens_dangling'),
    JSON.stringify(razor.map((f) => f.code)));
  check('a .cshtml view gets its invented role reported',
    razor.some((f) => f.code === 'dom_role_unknown'
      && /totalmente-inventado-no-existe/.test(f.message)),
    JSON.stringify(razor.map((f) => f.code + ':' + f.message)));
  check('the findings of a .cshtml view are attributed to that file',
    razor.every((f) => f.file === 'Index.cshtml'),
    JSON.stringify(razor.map((f) => f.file)));

  /* 8b. The other half of the measurement: React. */
  const react = staticLint(path.join(FIXTURES, 'react'));
  check('a .tsx view is linted at all',
    react.length > 0, JSON.stringify(react.map((f) => f.code)));
  check('a .tsx view gets its invented role reported, attributed to the file',
    react.some((f) => f.code === 'dom_role_unknown'
      && /rol-que-nadie-declaro/.test(f.message) && f.file === 'Orders.tsx'),
    JSON.stringify(react.map((f) => f.code + ':' + f.file)));

  /* 8c. THE REFUSAL. A directory with nothing the walk accepts must
     not report zero findings: it must report that it read zero
     files, at `error`, so the exit code fails too. */
  const blind = staticLint(path.join(FIXTURES, 'unreadable'));
  check('a directory with no readable file does NOT report zero findings',
    blind.length > 0, JSON.stringify(blind));
  check('it refuses with no_lintable_files',
    blind.some((f) => f.code === 'no_lintable_files'),
    JSON.stringify(blind.map((f) => f.code)));
  check('the refusal is an error, so the exit code fails with it',
    blind.some((f) => f.code === 'no_lintable_files' && f.severity === 'error'),
    JSON.stringify(blind));
  check('the refusal names the extensions the walk accepts',
    blind.some((f) => f.code === 'no_lintable_files' && f.message.indexOf('.cshtml') >= 0),
    JSON.stringify(blind.map((f) => f.message)));
  check('the refusal names the way out, so the next framework is not a dead end',
    blind.some((f) => f.code === 'no_lintable_files' && /--ext/.test(f.message)),
    JSON.stringify(blind.map((f) => f.message)));

  /* 8d. And the other direction: the refusal must not fire over a
     tree it CAN read, or every conforming adopter gets an error. */
  check('a readable tree never gets no_lintable_files',
    !conforming.some((f) => f.code === 'no_lintable_files')
      && !razor.some((f) => f.code === 'no_lintable_files'),
    'conforming: ' + JSON.stringify(conforming.map((f) => f.code)));

  /* 8e. lintTree: the count the CLI prints comes from the same walk
     that produced the findings, not from a second one. */
  const tree = typeof lintTree === 'function' ? lintTree(path.join(FIXTURES, 'razor')) : null;
  check('lintTree reports the files it read, relative to the target',
    tree && Array.isArray(tree.files) && tree.files.length === 1
      && tree.files[0] === 'Index.cshtml',
    JSON.stringify(tree && tree.files));
  check('lintTree reports the extensions it walked with',
    tree && Array.isArray(tree.extensions) && tree.extensions.indexOf('.cshtml') >= 0,
    JSON.stringify(tree && tree.extensions));
  check('lintTree and staticLint agree about the findings',
    tree && JSON.stringify(tree.findings) === JSON.stringify(razor),
    JSON.stringify(tree && tree.findings.map((f) => f.code)));
  check('lintTree over an unreadable tree reports zero files AND the refusal',
    (() => {
      if (typeof lintTree !== 'function') return false;
      const t = lintTree(path.join(FIXTURES, 'unreadable'));
      return t.files.length === 0 && t.findings.some((f) => f.code === 'no_lintable_files');
    })(), 'see lintTree');

  /* 8f. --ext ADDS, it does not replace. An adopter who names one
     extension must not lose the defaults -- that would be a second
     false green wearing the shape of an option. */
  if (typeof lintTree === 'function') {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-ext-'));
    fs.writeFileSync(path.join(tmp, 'page.html'),
      '<button data-nac-id="b" data-nac-role="inventado-html"></button>');
    /* .cfm (ColdFusion) on purpose: an extension the default list
       does NOT carry, which is the only way this case can tell
       "--ext added it" from "it was there all along". */
    fs.writeFileSync(path.join(tmp, 'legacy.cfm'),
      '<button data-nac-id="c" data-nac-role="inventado-coldfusion"></button>');
    const dflt = lintTree(tmp);
    const added = lintTree(tmp, { extensions: ['.cfm'] });
    const bare = lintTree(tmp, { extensions: ['cfm'] });
    fs.rmSync(tmp, { recursive: true, force: true });
    check('an extension the walk does not know is not read by default',
      dflt.files.length === 1 && dflt.files[0] === 'page.html',
      JSON.stringify(dflt.files));
    check('--ext adds the extension',
      added.files.indexOf('legacy.cfm') >= 0, JSON.stringify(added.files));
    check('--ext does NOT drop the defaults',
      added.files.indexOf('page.html') >= 0, JSON.stringify(added.files));
    check('a dot-less extension is accepted too, since that is how it gets typed',
      bare.files.indexOf('legacy.cfm') >= 0, JSON.stringify(bare.files));
  }

  /* 8f-bis. The extension match is case-insensitive, and that is not
     cosmetic: a tree carrying Index.CSHTML or PAGE.HTM is normal on
     the file systems where Razor lives, and a case-sensitive endsWith
     turns those files into the same silence this item is about. The
     mutation receipt of 2026-11-27 found this assertion missing --
     reverting the walk to a case-sensitive match broke nothing. */
  if (typeof lintTree === 'function') {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-case-'));
    fs.writeFileSync(path.join(tmp, 'VIEW.CSHTML'),
      '<button data-nac-id="u" data-nac-role="rol-en-mayusculas"></button>');
    const upper = lintTree(tmp);
    fs.rmSync(tmp, { recursive: true, force: true });
    check('an uppercase extension is read: the match is case-insensitive',
      upper.files.indexOf('VIEW.CSHTML') >= 0, JSON.stringify(upper.files));
    check('and it is linted, not merely listed',
      upper.findings.some((f) => f.code === 'dom_role_unknown'),
      JSON.stringify(upper.findings.map((f) => f.code)));
  }

  /* 8g. The two call sites of the walk were separate lines with the
     same literal. They are now one list, and this is the assertion
     that keeps them one: `nac plugins` must read a manifest a Razor
     file declares, or the two commands disagree about what a tree
     contains. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-inv-'));
    fs.writeFileSync(path.join(tmp, 'View.cshtml'),
      '<div data-nac-id="fx.go" data-nac-role="action"></div>\n'
      + '<script>NAC.register("fx", { elements: [ { id: "fx.go", role: "action" } ] });</script>');
    const inv = manifestInventory(tmp);
    fs.rmSync(tmp, { recursive: true, force: true });
    check('the manifest inventory reads the same extensions the lint does',
      inv.some((e) => e.id === 'fx.go' && e.file === 'View.cshtml'),
      JSON.stringify(inv));
  }
}

/* ------------------------------------------------------------------
   9. THE ROLE REGISTRY IS READ PER FILE (PND-132, 2026-11-27).

      THE DEFECT, found by writing the demo that exercises
      NAC.register_role end to end rather than by reading the code:
      the lint looked for nac3.roles.json at exactly one path, the
      LINT ROOT, and SPEC.md 1.4 says the declaration goes "next to
      the markup". The two agree while an adopter lints the directory
      their page lives in, and disagree the moment anyone lints a
      PARENT -- which is what runtime/test/smoke.mjs does when it runs
      `nac validate demos`. Every register_role call in the tree came
      back as role_registration_undeclared, at `error`, over a
      registry sitting right beside the page: the lint reporting a
      page as wrong for doing what the specification asks.
   ------------------------------------------------------------------ */
{
  const { lintTree } = lintMod;
  const mk = (root, files) => {
    for (const [rel, body] of Object.entries(files)) {
      const abs = path.join(root, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, body);
    }
  };
  const REG = JSON.stringify({ roles: [{ role: 'gantt-bar', events: ['nac:gantt:bar_moved'] }] });
  const PAGE = '<div data-nac-id="g.bar" data-nac-role="gantt-bar"></div>'
    + '<script>NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });</script>';

  /* 9a. The case that always worked: the registry at the lint root. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, { 'page.html': PAGE, 'nac3.roles.json': REG });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    check('a registry at the lint root declares the role',
      !out.some((f) => f.code === 'role_registration_undeclared'),
      JSON.stringify(out.map((f) => f.code)));
    check('and the role it declares is not reported as unknown vocabulary',
      !out.some((f) => f.code === 'dom_role_unknown'),
      JSON.stringify(out.map((f) => f.code + ':' + f.message)));
  }

  /* 9b. THE DEFECT: the registry beside the page, linted from above. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, { 'demo/page.html': PAGE, 'demo/nac3.roles.json': REG });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    check('a registry BESIDE the page is read when a parent is linted',
      !out.some((f) => f.code === 'role_registration_undeclared'),
      JSON.stringify(out.map((f) => f.code + ' ' + f.file)));
    check('and the element carrying that role is not reported as unknown either',
      !out.some((f) => f.code === 'dom_role_unknown'),
      JSON.stringify(out.map((f) => f.code)));
  }

  /* 9c. And it still REFUSES when nobody declared it: the lock has to
     keep refusing, or the fix above is just a way of going quiet. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, { 'demo/page.html': PAGE });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    const u = out.filter((f) => f.code === 'role_registration_undeclared');
    check('a register_role with NO registry anywhere above it is still an error',
      u.length === 1 && u[0].severity === 'error', JSON.stringify(out.map((f) => f.code)));
    check('and the message says where it looked',
      u.length === 1 && /beside it/.test(u[0].message), u.length ? u[0].message : '');
  }

  /* 9d. The orphan, attributed to the registry that carries it rather
     than to a path at the root that may not exist. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, {
      'demo/page.html': '<p data-nac-id="x" data-nac-role="region"></p>',
      'demo/nac3.roles.json': REG,
    });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    const o = out.filter((f) => f.code === 'role_registration_orphan');
    check('a declaration nobody registers is reported against ITS OWN file',
      o.length === 1 && o[0].file === 'demo/nac3.roles.json',
      JSON.stringify(out.map((f) => f.code + ':' + f.file)));
  }

  /* 9e. Two registries on the path: the nearer one wins, and the
     further one still covers what it declares alone. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, {
      'nac3.roles.json': JSON.stringify({ roles: [{ role: 'root-only', events: ['nac:r:x'] }] }),
      'demo/nac3.roles.json': REG,
      'demo/page.html': PAGE
        + '<script>NAC.register_role("root-only", { events: ["nac:r:x"] });</script>',
    });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    check('a role declared at the root still covers a page in a subdirectory',
      !out.some((f) => f.code === 'role_registration_undeclared'),
      JSON.stringify(out.map((f) => f.code + ' ' + f.file + ' ' + f.message.slice(0, 60))));
    check('and neither registry is reported as an orphan',
      !out.some((f) => f.code === 'role_registration_orphan'),
      JSON.stringify(out.filter((f) => f.code === 'role_registration_orphan')
        .map((f) => f.file + ':' + f.message.slice(0, 60))));
  }

  /* 9f. An unparseable registry beside a page is still an error, and
     it names the file it could not read. */
  {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-reg-'));
    mk(tmp, { 'demo/page.html': PAGE, 'demo/nac3.roles.json': '{ not json' });
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    const bad = out.filter((f) => f.code === 'role_registry_unreadable');
    check('an unparseable registry in a subdirectory refuses, naming the file',
      bad.length === 1 && bad[0].file === 'demo/nac3.roles.json' && bad[0].severity === 'error',
      JSON.stringify(out.map((f) => f.code + ':' + f.file)));
  }
}

/* ------------------------------------------------------------------
   10. A QUOTE IS NOT A CALL (PND-145, 2026-11-27).

       THE DEFECT, found by run-all-demos.mjs on its first run rather
       than by reading: rule 5b read the file as BYTES, so a page that
       DOCUMENTED NAC.register_role with a literal example -- inside a
       <code>, which is the only honest way to document it -- was
       reported as calling a role it never declares, at the severity
       that stops a pipeline. The page measured was
       demos/index.html, the demos showcase: it has no scripts at all.
       The validator was penalising whoever documents the feature.

       What counts now is the JavaScript the file RUNS: the bodies of
       its inline <script> elements for markup, the whole content minus
       comments for a file that is JavaScript. The three mechanisms
       that implement that -- script extraction, the script TYPE
       filter and the comment stripper -- each have their own red
       mutation at the end, because a case that cannot fail is not a
       receipt.
   ------------------------------------------------------------------ */
{
  const { lintTree } = lintMod;
  const mk = (root, files) => {
    for (const [rel, body] of Object.entries(files)) {
      const abs = path.join(root, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, body);
    }
  };
  /* No registry anywhere: every case below would be an error if its
     occurrence counted as a call. That is what makes them decide. */
  const lintOf = (files) => {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-quote-'));
    mk(tmp, files);
    const out = lintTree(tmp).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    return out;
  };
  /* PND-153: some cases need the linted root to be a SUBDIRECTORY of
     the fixture tree, which is the only way to build a <script src>
     that resolves outside the root without writing outside the
     temporary directory. */
  const lintOfSub = (files, sub) => {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-quote-'));
    mk(tmp, files);
    const out = lintTree(path.join(tmp, sub)).findings;
    fs.rmSync(tmp, { recursive: true, force: true });
    return out;
  };
  const undeclared = (out) => out.filter((f) => f.code === 'role_registration_undeclared');
  const notRead = (out) => out.filter((f) => f.code === 'script_not_read');
  const orphan = (out) => out.filter((f) => f.code === 'role_registration_orphan');

  /* 10a. THE DEFECT ITSELF: the demos showcase shape -- prose inside a
     <code>, no scripts on the page. */
  const prose = lintOf({
    'index.html': '<p>A Gantt widget declares its own word: this page calls '
      + '<code>NAC.register_role(\'gantt-bar\', ...)</code> at run time.</p>',
  });
  check('a <code> that QUOTES register_role on a page with no scripts is not a call',
    undeclared(prose).length === 0,
    JSON.stringify(prose.map((f) => f.code + ':' + f.message.slice(0, 60))));

  /* 10b. The same quote inside an HTML comment, which is the other
     place documentation lives. */
  const htmlComment = lintOf({
    'index.html': '<!-- see NAC.register_role(\'gantt-bar\', {...}) in SPEC 1.4 -->'
      + '<p data-nac-id="x" data-nac-role="region">hi</p>',
  });
  check('a quote inside an HTML comment is not a call either',
    undeclared(htmlComment).length === 0,
    JSON.stringify(htmlComment.map((f) => f.code)));

  /* 10c. THE CONTROL, and the reason this is not just a way of going
     quiet: a real call in an inline script with no registry still
     refuses, at error. */
  const realCall = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script>NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });</script>',
  });
  check('a real call in an inline <script> is still an error',
    undeclared(realCall).length === 1 && undeclared(realCall)[0].severity === 'error',
    JSON.stringify(realCall.map((f) => f.code)));
  check('and the message says the JavaScript the file RUNS made the call',
    undeclared(realCall).length === 1
      && /the JavaScript this file RUNS/.test(undeclared(realCall)[0].message)
      && /beside it/.test(undeclared(realCall)[0].message),
    undeclared(realCall).length ? undeclared(realCall)[0].message.slice(0, 120) : '');

  /* 10d. THE LIMIT THAT WAS CLOSED (PND-153, v2.9.0), and this
     assertion is the same one REWRITTEN rather than deleted, which is
     what the pending asked for. Until v2.9.0 a call that lived in the
     file a page names with <script src> was NOT seen: the lint read
     one file at a time. It was written down here as a passing
     assertion so it would stay a known limit instead of a surprise --
     and so the day it changed would be visible. This is that day.

     Putting the plugin in its own file is the NORMAL thing to do, so
     the adopter who did it had no lock in either direction: the
     asymmetry rule 5b exists for went unreported, and a legitimate
     nac3.roles.json was reported as an orphan because the only call
     using it was in a file nobody read. */
  const viaSrc = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="plugin.js"></script>',
    'plugin.js': 'NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });',
  });
  check('a call inside a <script src> file IS seen now, with no registry beside it',
    undeclared(viaSrc).length === 1 && undeclared(viaSrc)[0].severity === 'error',
    JSON.stringify(viaSrc.map((f) => f.code + ':' + f.file)));
  check('and it is attributed to the file that CONTAINS the call, naming the page that loads it',
    undeclared(viaSrc).length === 1
      && undeclared(viaSrc)[0].file === 'plugin.js'
      && /loaded by index\.html/.test(undeclared(viaSrc)[0].message)
      && /<script src="plugin\.js">/.test(undeclared(viaSrc)[0].message),
    undeclared(viaSrc).length ? undeclared(viaSrc)[0].file + ' :: '
      + undeclared(viaSrc)[0].message.slice(0, 140) : '(nothing)');

  /* 10d2. THE OTHER DIRECTION, and the half that made a correct tree
     red: with the declaration SPEC 1.4 asks for beside the markup,
     nothing is reported -- and the declaration is not an orphan,
     because the call that uses it is now visible. */
  const viaSrcDeclared = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="plugin.js"></script>',
    'plugin.js': 'NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });',
    /* The shape the lint reads, and the one demos/v28-register-role/
       ships: roles is an ARRAY of { role, events }. */
    'nac3.roles.json': JSON.stringify({ roles: [{ role: 'gantt-bar', events: ['nac:gantt:bar_moved'] }] }),
  });
  check('with its nac3.roles.json beside it, the same tree reports nothing',
    undeclared(viaSrcDeclared).length === 0,
    JSON.stringify(viaSrcDeclared.map((f) => f.code + ':' + f.file)));
  check('and the declaration is NOT reported as an orphan any more',
    orphan(viaSrcDeclared).length === 0,
    JSON.stringify(orphan(viaSrcDeclared).map((f) => f.message.slice(0, 80))));

  /* 10d3..10d6. THE THREE REFERENCES THIS LINT MUST NOT READ, and the
     fourth that cannot be read. In every one of them the page also
     paints the undeclared role, because that is the only situation
     where NOT having read the file changes the verdict -- and that is
     exactly when the lint has to say so. */
  const remoteSrc = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="https://cdn.example.com/plugin.js"></script>',
  });
  check('a remote <script src> is not read, and the lint SAYS it was not',
    undeclared(remoteSrc).length === 0 && notRead(remoteSrc).length === 1
      && /remote URL/.test(notRead(remoteSrc)[0].message)
      && /cdn\.example\.com/.test(notRead(remoteSrc)[0].message),
    JSON.stringify(remoteSrc.map((f) => f.code)));

  const absoluteSrc = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="/nac-spec/js/plugin.js"></script>',
  });
  check('a root-absolute <script src> is not read, because the mount is not this tree',
    undeclared(absoluteSrc).length === 0 && notRead(absoluteSrc).length === 1
      && /root-absolute/.test(notRead(absoluteSrc)[0].message),
    JSON.stringify(absoluteSrc.map((f) => f.code + ':' + f.message.slice(0, 60))));

  const outsideSrc = lintOfSub({
    'app/index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="../plugin.js"></script>',
    'plugin.js': 'NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });',
  }, 'app');
  check('a <script src> that climbs out of the linted root is not read',
    undeclared(outsideSrc).length === 0 && notRead(outsideSrc).length === 1
      && /outside the linted root/.test(notRead(outsideSrc)[0].message),
    JSON.stringify(outsideSrc.map((f) => f.code + ':' + f.message.slice(0, 60))));

  const missingSrc = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script src="plugin.js"></script>',
  });
  check('a <script src> that does not resolve is reported as unread, not as a crash',
    undeclared(missingSrc).length === 0 && notRead(missingSrc).length === 1
      && /does not resolve to a readable file/.test(notRead(missingSrc)[0].message),
    JSON.stringify(missingSrc.map((f) => f.code + ':' + f.message.slice(0, 60))));

  /* 10d7. THE NOISE CASE, and it decides whether this code is usable:
     every one of the 526 generated pages of this project loads the
     runtime by root-absolute path. If script_not_read fired on that
     alone it would fire 526 times where it changes nothing, which is
     how a reader learns to ignore an output. It fires only when the
     page ALSO has a role nobody declares. */
  const unreadButClean = lintOf({
    'index.html': '<p data-nac-id="x" data-nac-role="region"></p>'
      + '<script src="/nac-spec/js/nac.js"></script>',
  });
  check('an unread reference on a page with no unknown role says nothing',
    notRead(unreadButClean).length === 0,
    JSON.stringify(unreadButClean.map((f) => f.code)));

  /* 10d8. One asymmetry, one finding: a shared plugin loaded by two
     pages is not two defects. */
  const twoPages = lintOf({
    'a.html': '<script src="plugin.js"></script>',
    'b.html': '<script src="plugin.js"></script>',
    'plugin.js': 'NAC.register_role("gantt-bar", { events: ["nac:gantt:bar_moved"] });',
  });
  check('a plugin loaded by two pages is reported once, not twice',
    undeclared(twoPages).length === 1,
    JSON.stringify(undeclared(twoPages).map((f) => f.file)));

  /* 10d9. A <script src type="application/json"> is not executed by a
     browser, so it is not followed here either -- and it is not
     reported as unread, because nothing was skipped: it is not code. */
  const jsonSrc = lintOf({
    'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
      + '<script type="application/json" src="data.json"></script>',
    'data.json': '{"x": "NAC.register_role(\'gantt-bar\', {})"}',
  });
  check('a non-JavaScript <script src> is neither followed nor reported as unread',
    undeclared(jsonSrc).length === 0 && notRead(jsonSrc).length === 0,
    JSON.stringify(jsonSrc.map((f) => f.code)));

  /* 10e. A call commented OUT inside a real script is not a call. */
  const commentedOut = lintOf({
    'index.html': '<script>\n// NAC.register_role("gantt-bar", { events: ["nac:g:x"] });\n'
      + '/* and NAC.register_role("other-bar", {}) too */\nvar x = 1;\n</script>',
  });
  check('a call commented out inside a <script> is not a call',
    undeclared(commentedOut).length === 0,
    JSON.stringify(commentedOut.map((f) => f.code + ':' + f.message.slice(0, 50))));

  /* 10f. A <script> the browser does not execute -- a JSON island, a
     template -- is not executed here either. And type="module" IS. */
  const jsonIsland = lintOf({
    'index.html': '<script type="application/json">'
      + '{"example": "NAC.register_role(\'gantt-bar\', {})"}</script>',
  });
  check('a call inside a non-JavaScript <script> island is not a call',
    undeclared(jsonIsland).length === 0,
    JSON.stringify(jsonIsland.map((f) => f.code)));
  const moduleScript = lintOf({
    'index.html': '<script type="module">'
      + 'NAC.register_role("gantt-bar", { events: ["nac:g:x"] });</script>',
  });
  check('a call inside <script type="module"> IS a call',
    undeclared(moduleScript).length === 1,
    JSON.stringify(moduleScript.map((f) => f.code)));

  /* 10g. A file that IS JavaScript: .jsx is in the default walk, and
     there the whole content counts -- minus its comments. */
  const jsxCall = lintOf({
    'Widget.jsx': 'export function W() { NAC.register_role("gantt-bar", { events: ["nac:g:x"] }); }',
  });
  check('a real call in a .jsx component is an error',
    undeclared(jsxCall).length === 1,
    JSON.stringify(jsxCall.map((f) => f.code)));
  const jsxDoc = lintOf({
    'Widget.jsx': '/* Declare it with NAC.register_role("gantt-bar", {...}) -- see SPEC 1.4 */\n'
      + 'export function W() { return null; }',
  });
  check('the same call in a .jsx BLOCK COMMENT is not',
    undeclared(jsxDoc).length === 0,
    JSON.stringify(jsxDoc.map((f) => f.code + ':' + f.message.slice(0, 50))));

  /* 10h. THE RED MUTATIONS. Each one disables ONE of the three
     mechanisms in a copy of the SHIPPED artefact, loaded as its own
     module, and the case that mechanism exists for has to go red. A
     mutation whose needle is gone makes the assertion FAIL rather
     than pass quietly, so moving the code cannot silently retire its
     own red proof. */
  const DIST = path.join(PKG_DIR, 'dist', 'cli-lint.mjs');
  const shipped = fs.readFileSync(DIST, 'utf8');
  async function mutate(name, find, replace) {
    if (!shipped.includes(find)) {
      check('MUTATION ' + name + ': the needle still exists in the shipped lint', false,
        'not found: ' + find.slice(0, 60));
      return null;
    }
    const src = shipped.replace(find, replace);
    const mod = await import('data:text/javascript;base64,'
      + Buffer.from(src, 'utf8').toString('base64'));
    return mod;
  }
  const lintWith = (mod, files) => {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-mut-'));
    mk(tmp, files);
    const out = mod.lintTree(tmp).findings
      .filter((f) => f.code === 'role_registration_undeclared');
    fs.rmSync(tmp, { recursive: true, force: true });
    return out;
  };

  const PROSE_PAGE = {
    'index.html': '<p>this page calls <code>NAC.register_role(\'gantt-bar\', ...)</code></p>',
  };

  /* M1: the rule reads the whole file again, as it did until today. */
  const m1 = await mutate('reads the bytes instead of the script',
    'for (const m of executableScript(file, content)', 'for (const m of (content + \'\')');
  if (m1) {
    check('RED 1: with the rule reading BYTES, the quoted <code> is reported again',
      lintWith(m1, PROSE_PAGE).length === 1,
      JSON.stringify(lintWith(m1, PROSE_PAGE).map((f) => f.code)));
  }

  /* M2: the script TYPE filter removed. */
  /* The needle had to GROW on 2026-11-27 (PND-153): there are two
     readers of that attribute now -- the inline-script extractor and
     the <script src> resolver -- so the short needle hit whichever
     came first in the file and this case went green over an unmutated
     extractor. The line that follows it is what makes it unique. */
  const m2 = await mutate('ignores the script type',
    'if (type && !EXECUTABLE_SCRIPT_TYPE.test(type.trim())) continue;\n    out += stripJsComments(m[2])',
    'if (false) continue;\n    out += stripJsComments(m[2])');
  if (m2) {
    const out = lintWith(m2, {
      'index.html': '<script type="application/json">'
        + '{"example": "NAC.register_role(\'gantt-bar\', {})"}</script>',
    });
    check('RED 2: without the type filter, a JSON island is read as code',
      out.length === 1, JSON.stringify(out.map((f) => f.code)));
  }

  /* M4 (PND-153): the resolver returns nothing, which is the tree as
     it stood until v2.9.0. The call in the loaded file has to go
     invisible again -- that is the regression this mechanism exists
     for, and the case that proves rule 5c is doing the work rather
     than some other rule happening to fire. */
  const m4 = await mutate('does not follow a <script src>',
    'const loaded = referencedScripts(file, content, dir);', 'const loaded = [];');
  if (m4) {
    const out = lintWith(m4, {
      'index.html': '<script src="plugin.js"></script>',
      'plugin.js': 'NAC.register_role("gantt-bar", { events: ["nac:g:x"] });',
    });
    check('RED 4: without following the reference, the call in plugin.js is invisible again',
      out.length === 0, JSON.stringify(out.map((f) => f.file)));
  }

  /* M5 (PND-153): the honesty half. With the condition removed, a page
     that carries an undeclared role AND loads a script this lint never
     read stops saying so -- which is the quiet version of the same
     defect: a finding the reader cannot tell is unreliable. */
  const m5 = await mutate('stops saying which scripts it did not read',
    'if (unknownHere) {', 'if (false) {');
  if (m5) {
    const tmp = fs.mkdtempSync(path.join(PKG_DIR, '.lint-mut-'));
    mk(tmp, {
      'index.html': '<p data-nac-id="g.bar" data-nac-role="gantt-bar"></p>'
        + '<script src="https://cdn.example.com/plugin.js"></script>',
    });
    const out = m5.lintTree(tmp).findings.filter((f) => f.code === 'script_not_read');
    fs.rmSync(tmp, { recursive: true, force: true });
    check('RED 5: with the caveat suppressed, the unreliable finding looks reliable',
      out.length === 0, JSON.stringify(out.map((f) => f.code)));
  }

  /* M3: the comment stripper returns its input untouched. */
  const m3 = await mutate('keeps comments',
    'function stripJsComments(src) {\n  let out = \'\';',
    'function stripJsComments(src) {\n  if (src) return src;\n  let out = \'\';');
  if (m3) {
    const out = lintWith(m3, {
      'index.html': '<script>\n// NAC.register_role("gantt-bar", {});\nvar x = 1;\n</script>',
    });
    check('RED 3: without comment stripping, a commented-out call is reported',
      out.length === 1, JSON.stringify(out.map((f) => f.code)));
  }
}

console.log('');
if (failures === 0) console.log('LINT-RULES PASS');
else console.error('LINT-RULES FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
