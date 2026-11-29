/* =====================================================================
   cli-lint.mjs -- the static lint behind `nac validate <dir>`.

   A REAL SOURCE FILE since 2026-11-24 (TF-B04). Until then this module
   did not exist on disk: it was produced by buildCliLint() in
   runtime/build.mjs out of a template string, with every regular
   expression doubly escaped. That made it the single obstacle shared by
   six separate findings -- the role set, the manifest extractor, the DOM
   role rule, and the three rules that did not exist yet -- because
   touching any rule meant editing JavaScript inside a string.

   THE DECISION, AND ITS BOUND. Moving it here is NOT a refactor of the
   build: runtime/src/cli.mjs and runtime/src/cli-url.mjs are already
   real source files that the build reads and stamps with placeholders.
   This file joins that pattern, and the invariant is written down and
   enforced:

     the build emits the SAME SIXTEEN artefacts, with the same names,
     and the EXECUTABLE CONTENT of dist/cli-lint.mjs is byte for byte
     what the literal produced.

   Verified by diffing the artefact across the move: from the first
   import statement onward the two are identical, 5154 bytes each. The
   only difference is this header, which the literal could not carry.
   Saying "byte for byte" without that qualification would have been
   an overclaim, and this file is about not making those.
   runtime/test/battery-coverage.mjs asserts the artefact set, and
   runtime/test/lint-rules.mjs asserts the behaviour.

   The CANONICAL_ROLES placeholder below is substituted by the build
   with the roles DERIVED from the normative table in SPEC.md section
   1. Never type that list here: a hand-typed copy of it is what made
   the lint report [ERROR] against conforming pages for four minor
   versions.

   Plain regex-based; intentionally tolerant of malformed input.
   ===================================================================== */

import fs from 'node:fs';
import path from 'node:path';

// The canonical roles, DERIVED from the normative table in SPEC.md
// section 1 by scripts/spec-levels.mjs -- the same module that gives
// this build its levels and its locales. Until 2026-11-24 this was a
// hand-typed set of 18 of the 20, missing draggable and drop-target,
// so the lint reported manifest_role_unknown on pages that follow the
// specification exactly. Never type this list again.
const CANONICAL_ROLES = new Set(["plugin","section","region","action","field","option","tab","breadcrumb-item","accordion-toggle","step","pagination-item","confirm-button","sort-control","filter-control","data-table","navigation","confirm-dialog","draggable","drop-target","button","map","map-layer","map-marker","chart","chart-series","chart-point","calendar","calendar-event","tree","tree-node","tree-children","timeline","timeline-item","carousel","carousel-slide","status","log","toast","toast-region","banner","feedback","modal","drawer","bottom-sheet","combobox","listbox","slider","richtext","tablist","tabpanel","stepper","accordion-section","breadcrumb","pagination-control","avatar","presence-indicator","skeleton","empty-state","list","row","menu","label","value","paragraph","canvas","heading","list-item","code","code-inline","note","cell","column-header","form","menu-item","badge","tooltip","progress","image"]);

// The declared aliases of SPEC.md section 1.5 (v2.8), DERIVED from
// that section by the same module. Seven spellings this tree had
// grown for roles that already had a name. They are legal -- the
// runtime resolves them -- and they are reported, so a tree gets
// migrated deliberately instead of all at once. Never type this one
// either: the whole v2.8 release exists because two hand-typed copies
// of a role list drifted for four minor versions.
const ROLE_ALIASES = {"treenode":"tree-node","timeline-entry":"timeline-item","input":"field","textbox":"field","panel":"region","fab":"action","dropzone":"drop-target"};

// The locales a conformance level requires, DERIVED from SPEC.md
// section 4.3 by the same module, and substituted by the build. Rule 7
// below needs them; the URL-mode half of the validator has read them
// from levels.locales_required since 2.5.0, and the directory mode had
// no way to ask. Never type this list either.
const REQUIRED_LOCALES = ["es","en","pt","fr","ja","zh","hi","ar","de","it"];

/* THE EXTENSIONS THIS LINT READS (PND-134, measured 2026-11-26 while
   evaluating an ERP whose interface is 983 ASP.NET Razor views).

   Until 2026-11-27 this list was the literal ['.html', '.htm', '.php']
   typed into the two call sites of walk(). An adopter whose markup
   lives anywhere else -- .cshtml, .jsx/.tsx (and this repository ships
   a React demo), .vue -- ran `nac validate <dir>`, the walk found no
   files, and the lint printed "Total findings: 0". Not "no files I can
   read": zero findings, the same line a conforming tree prints. That
   is a FALSE GREEN, the most expensive defect shape there is, because
   the adopter stops looking.

   Two things had to change, and the list is the lesser one. A list of
   extensions is always one framework behind, so the lint now also
   REPORTS how many files it read and REFUSES when it read none
   (no_lintable_files, below) -- so the framework this list does not
   know yet produces a refusal naming what the walk accepts and the
   --ext escape hatch, instead of silence.

   What is in here, and why: the server-rendered and component template
   extensions that CARRY MARKUP. Not .js or .ts -- JSX inside a plain
   .js file is real, but the same extension holds every build script
   and bundle in a tree, and a validator that reads those reports
   findings about code nobody serves. An adopter whose components live
   in .js says so with --ext=.js, which is one word, and gets told
   about that word by the refusal. */
export const LINT_EXTENSIONS = [
  '.html', '.htm', '.xhtml',          // plain markup
  '.php',                             // including Blade (.blade.php)
  '.cshtml', '.vbhtml', '.razor',     // ASP.NET Razor and Blazor
  '.aspx', '.ascx', '.master',        // ASP.NET Web Forms
  '.jsx', '.tsx',                     // React and anything JSX
  '.vue', '.svelte', '.astro',        // single-file components
  '.hbs', '.handlebars', '.mustache', // Handlebars / Mustache
  '.ejs', '.erb', '.twig', '.liquid', // the other server templates
  '.njk', '.jinja', '.jinja2', '.j2',
  '.jsp', '.jspx',
];

/* --ext ADDS, it never replaces. An adopter who names one extension
   must not silently lose the defaults: that would be a second false
   green wearing the shape of an option. A bare `cshtml` is accepted
   alongside `.cshtml` because that is how it gets typed. */
function resolveExtensions(extra) {
  const out = LINT_EXTENSIONS.slice();
  for (const raw of (Array.isArray(extra) ? extra : [])) {
    if (typeof raw !== 'string') continue;
    const e = raw.trim().toLowerCase();
    if (!e) continue;
    const dotted = e.startsWith('.') ? e : '.' + e;
    if (out.indexOf(dotted) < 0) out.push(dotted);
  }
  return out;
}

function walk(dir, exts) {
  const out = [];
  function rec(p) {
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      for (const e of fs.readdirSync(p)) rec(path.join(p, e));
    } else if (exts.some(x => p.toLowerCase().endsWith(x))) {
      out.push(p);
    }
  }
  rec(dir);
  return out;
}

/* The walk, exported: what this lint WOULD read under `dir`. The CLI
   needs it to say how many files it read, and `nac plugins` needs the
   same answer -- the two commands reading two different lists is the
   producer/consumer asymmetry this release spent its length removing.
   Paths come back relative to `dir`, which is how every finding
   attributes a file. */
export function lintableFiles(dir, extraExtensions) {
  const exts = resolveExtensions(extraExtensions);
  return walk(dir, exts).map((f) => path.relative(dir, f));
}

function extractDomPairs(content) {
  // Match every (data-nac-id="X", data-nac-role="Y") pair within an
  // attribute-soup window. The naive approach: for each id match, look
  // back/forward 240 chars for a role match on the same element.
  const out = [];
  const idRx = /data-nac-id="([^"]+)"/g;
  let m;
  while ((m = idRx.exec(content)) !== null) {
    const id = m[1];
    const start = Math.max(0, m.index - 240);
    const end   = Math.min(content.length, m.index + m[0].length + 240);
    const window = content.slice(start, end);
    // Only accept role matches inside the same element tag (between
    // the closest '<' before the id and the closest '>' after).
    const tagOpen  = content.lastIndexOf('<', m.index);
    const tagClose = content.indexOf('>', m.index);
    let role = null;
    if (tagOpen >= 0 && tagClose >= 0) {
      const tagStr = content.slice(tagOpen, tagClose + 1);
      const rm = /data-nac-role="([^"]+)"/.exec(tagStr);
      if (rm) role = rm[1];
    }
    out.push({ id, role });
  }
  return out;
}

function extractManifestEntries(content) {
  // Every NAC.register call in the file, in BOTH documented shapes,
  // with the argument list delimited by brace matching rather than by
  // a lazy regex.
  //
  // What this replaced, and why it mattered (TF-B02). The old pattern
  // was /NAC\.register\s*\(\s*\{[\s\S]*?\}\s*\)/g, and it was wrong
  // twice:
  //
  //   1. it required `(` to be followed by `{`, so
  //      NAC.register(slug, manifest) -- the two-argument form that
  //      runtime/build.mjs itself declares supported -- produced NO
  //      MATCH AT ALL. Not a wrong finding: zero findings. All four
  //      manifest rules inherited that blindness, so the lint
  //      APPROVED what it never looked at, which is the worst way for
  //      a validator to be wrong.
  //   2. `[\s\S]*?\}\s*\)` stops at the FIRST `}` followed by `)`, so
  //      a manifest with a nested object closing that way was cut
  //      short and its remaining elements were never seen.
  //
  // Brace matching fixes both. Strings are tracked so a `}` or a `)`
  // inside a quoted label -- a label_i18n value can contain anything
  // -- does not end the argument list early.
  const out = [];
  const callRx = /NAC\.register\s*\(/g;
  let call;
  while ((call = callRx.exec(content)) !== null) {
    const open = call.index + call[0].length - 1;   // the '(' itself
    const close = matchClose(content, open, '(', ')');
    if (close < 0) continue;                        // unbalanced: skip, do not guess
    const args = content.slice(open + 1, close);

    // The manifest is the LAST object literal in the argument list:
    // register({...}) has one, register('slug', {...}) has the slug
    // first. Taking the last one covers both without having to parse
    // the argument list.
    const braceStart = findLastTopLevelBrace(args);
    if (braceStart < 0) continue;
    const braceEnd = matchClose(args, braceStart, '{', '}');
    if (braceEnd < 0) continue;
    const block = args.slice(braceStart, braceEnd + 1);

    // The slug can come from plugin_slug inside the manifest or from
    // the first argument of the two-argument form. The manifest wins
    // when both are present, because that is what the runtime reads.
    let plugin = '<unknown>';
    const leading = args.slice(0, braceStart);
    const argSlug = /^\s*['"]([^'"]+)['"]\s*,/.exec(leading);
    if (argSlug) plugin = argSlug[1];
    const slugM = /plugin_slug\s*:\s*['"]([^'"]+)['"]/.exec(block);
    if (slugM) plugin = slugM[1];

    for (const e of elementsOf(block)) {
      out.push({ plugin, id: e.id, role: e.role, labels: e.labels });
    }
  }
  return out;
}

// Walk from an opening delimiter to its match, skipping over quoted
// strings, template literals and line/block comments.
function matchClose(src, from, openCh, closeCh) {
  let depth = 0;
  let i = from;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      i += 1;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) break;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i);
      i = nl < 0 ? src.length : nl + 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end < 0 ? src.length : end + 2;
      continue;
    }
    if (c === openCh) depth += 1;
    else if (c === closeCh) {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

// The last `{` in the argument list that is not inside another brace,
// bracket, paren or string: the manifest object of either call shape.
function findLastTopLevelBrace(args) {
  let depth = 0;
  let last = -1;
  let i = 0;
  while (i < args.length) {
    const c = args[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      i += 1;
      while (i < args.length) {
        if (args[i] === '\\') { i += 2; continue; }
        if (args[i] === q) break;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === '{' || c === '[' || c === '(') {
      if (c === '{' && depth === 0) last = i;
      depth += 1;
    } else if (c === '}' || c === ']' || c === ')') {
      depth -= 1;
    }
    i += 1;
  }
  return last;
}

// Each entry of elements[], with its id, its role and the locales each
// of its label_i18n blocks declares. Brace-matched one element at a
// time so a nested actions[] or label_i18n does not truncate it -- the
// old /\{[^{}]*?id.*?role.*?\}/ pattern could not see past one level,
// which is the same defect as the call pattern one scale down.
function elementsOf(block) {
  const arrStart = block.search(/elements\s*:\s*\[/);
  if (arrStart < 0) return [];
  const bracket = block.indexOf('[', arrStart);
  const arrEnd = matchClose(block, bracket, '[', ']');
  if (arrEnd < 0) return [];
  const body = block.slice(bracket + 1, arrEnd);

  const out = [];
  let i = 0;
  while (i < body.length) {
    if (body[i] !== '{') { i += 1; continue; }
    const end = matchClose(body, i, '{', '}');
    if (end < 0) break;
    const entry = body.slice(i, end + 1);
    const idM = /\bid\s*:\s*['"]([^'"]+)['"]/.exec(entry);
    const roleM = /\brole\s*:\s*['"]([^'"]+)['"]/.exec(entry);
    if (idM && roleM) {
      const labels = [];
      let j = 0;
      while (j < entry.length) {
        const at = entry.indexOf('label_i18n', j);
        if (at < 0) break;
        const ob = entry.indexOf('{', at);
        if (ob < 0) break;
        const oe = matchClose(entry, ob, '{', '}');
        if (oe < 0) break;
        const inner = entry.slice(ob + 1, oe);
        labels.push([...inner.matchAll(/(?:^|[,{\s])([a-z]{2})\s*:/g)].map((m) => m[1]));
        j = oe + 1;
      }
      out.push({ id: idM[1], role: roleM[1], labels });
    }
    i = end + 1;
  }
  return out;
}

/* THE JAVASCRIPT A FILE ACTUALLY RUNS (PND-145, measured 2026-11-27
   while writing the demo card of SPEC 1.4).

   THE DEFECT. Rule 5b read the file as BYTES: any occurrence of
   register_role('name') counted as a call. So a page that DOCUMENTS
   the mechanism with a literal example -- inside a <code>, which is
   the only honest way to document it -- was reported as calling a
   role it never declares, at severity `error`, which stops a
   pipeline. Measured: demos/index.html, the demos showcase, which has
   no scripts at all. The page was penalised for teaching the feature.
   And it is not a corner: the landing, the manual, the generated
   pages of the normative text and any adopter's own documentation all
   want to quote that line.

   WHAT COUNTS NOW. For markup, only the bodies of its inline
   <script> elements -- which is what "this file calls" means, and it
   makes prose, <code>, <pre> and HTML comments drop out for free
   rather than by a list of tags to skip. For a file that IS
   JavaScript (.jsx and .tsx by default; .js or .mjs when the adopter
   adds them with --ext) the whole content, minus comments, because a
   call commented out is not a call either.

   THE LIMIT THAT WAS CLOSED (PND-153, 2026-11-27). Until today a
   call that lived in a SEPARATE file named by <script src> stayed
   invisible: the lint read one file at a time and did not follow the
   reference. That was measured, written down as a passing assertion
   (case 10d of the suite) rather than believed -- and it mattered,
   because putting a plugin in its own file is the NORMAL thing to do,
   so the adopter who does it had no lock at all, in both directions:
   a real asymmetry went unreported, and a legitimate nac3.roles.json
   was reported as an orphan because the only call that used it was in
   a file nobody read. Rule 5c below follows the reference, under
   three conditions that keep it from becoming "walk every .js in the
   tree" (which this file rejects, with reason, two paragraphs down):
   the reference is RELATIVE, it resolves INSIDE the linted root, and
   the file exists. A remote URL, a root-absolute path (whose meaning
   depends on a mount this lint does not know) and a path that climbs
   out of the root are not read -- and when not reading one could
   change the verdict on a page, the lint SAYS so instead of going
   quiet (code script_not_read).

   THE LIMIT THAT REMAINS: the scanner that drops comments understands
   strings, template literals and both comment forms, but not a
   regular-expression literal containing //. The whole cost of that
   case is a call on that one line going unseen.

   A <script> whose type is not JavaScript -- a JSON island, an
   HTML template -- is not executed by the browser, so it is not
   executed here either. */
const JS_LIKE_EXTENSIONS = [
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx',
];

function stripJsComments(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && d === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      /* The role name of a real call lives INSIDE a string literal,
         so string contents are kept. Only the quoting is tracked, to
         stop a // or a /* inside a string from being read as the
         start of a comment. */
      const q = c;
      out += c;
      i++;
      while (i < n) {
        if (src[i] === '\\') { out += src.slice(i, i + 2); i += 2; continue; }
        out += src[i];
        if (src[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const EXECUTABLE_SCRIPT_TYPE = /^(?:text|application)\/(?:java|ecma)script(?:;|$)|^module$/i;

/* THE JAVASCRIPT A PAGE LOADS FROM ANOTHER FILE (PND-153).

   Returns one entry per <script src> of a markup file: either
   { rel, abs, body } for a reference this lint is allowed to read, or
   { ref, skipped } with the reason it is not. Nothing is thrown and
   nothing is guessed: a reference that cannot be resolved honestly is
   reported as unread, because the alternative -- reading a file the
   page may not even be loading -- would make every finding about it
   fiction.

   The three conditions, and why each one:
     RELATIVE    a root-absolute src means whatever the deployment
                 mounts the tree at (this project serves under
                 /nac-spec/, decision D-02); the lint does not know
                 the mount of the tree it is given.
     INSIDE      a path that climbs out of the linted root is outside
                 the subject. Reading it would report findings about
                 a file the caller did not ask about.
     EXISTS      a src that does not resolve is already rule 6's and
                 check-tree-links' business, not this rule's. */
function referencedScripts(file, content, root) {
  const out = [];
  if (JS_LIKE_EXTENSIONS.indexOf(path.extname(file).toLowerCase()) >= 0) return out;
  for (const m of content.matchAll(/<script\b([^>]*?)\ssrc\s*=\s*["']([^"']*)["']([^>]*)>/gi)) {
    const attrs = (m[1] || '') + ' ' + (m[3] || '');
    const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1];
    if (type && !EXECUTABLE_SCRIPT_TYPE.test(type.trim())) continue;
    const ref = (m[2] || '').trim();
    if (!ref) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.slice(0, 2) === '//') {
      out.push({ ref, skipped: 'it is a remote URL' });
      continue;
    }
    if (ref[0] === '/') {
      out.push({ ref, skipped: 'it is root-absolute, so where it points depends on the mount of the deployment and not on this tree' });
      continue;
    }
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;
    const abs = path.resolve(path.dirname(file), clean);
    const rel = path.relative(root, abs);
    if (!rel || rel.slice(0, 2) === '..' || path.isAbsolute(rel)) {
      out.push({ ref, skipped: 'it resolves outside the linted root' });
      continue;
    }
    let body;
    try { body = fs.readFileSync(abs, 'utf8'); }
    catch (_) { out.push({ ref, skipped: 'it does not resolve to a readable file in this tree' }); continue; }
    out.push({ ref, abs, rel: rel.split(path.sep).join('/'), body: stripJsComments(body) });
  }
  return out;
}

function executableScript(file, content) {
  const ext = path.extname(file).toLowerCase();
  if (JS_LIKE_EXTENSIONS.indexOf(ext) >= 0) return stripJsComments(content);
  let out = '';
  for (const m of content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1] || '') || [])[1];
    if (type && !EXECUTABLE_SCRIPT_TYPE.test(type.trim())) continue;
    out += stripJsComments(m[2]) + '\n';
  }
  return out;
}

/* The manifest inventory of a tree: every element every NAC.register
   call declares, with the file it came from.

   Exported for `nac plugins <dir>` (TF-B09). The CLI had one
   subcommand, so a protocol whose argument is that a UI becomes
   DISCOVERABLE had no way to ask a tree what it declares -- while the
   extraction it needed was already here, feeding the four manifest
   rules. This adds the walk and the file attribution, nothing else:
   same extractor, so `plugins` and `validate` can never disagree
   about what a file declares. */
export function manifestInventory(dir, opts) {
  const out = [];
  /* The SAME extension list the lint walks with (PND-134). Two call
     sites with the same literal is how `plugins` and `validate` would
     come to disagree about what a tree contains. */
  for (const file of walk(dir, resolveExtensions(opts && opts.extensions))) {
    let content;
    try { content = fs.readFileSync(file, 'utf8'); } catch (_) { continue; }
    const rel = path.relative(dir, file);
    for (const e of extractManifestEntries(content)) {
      out.push({ plugin: e.plugin, id: e.id, role: e.role, file: rel });
    }
  }
  return out;
}

/* The whole answer of a directory run: the files that were READ, the
   extensions the walk accepted, and the findings. staticLint() keeps
   returning the findings alone, because that is what every caller
   since 2.0 expects; this is the shape the CLI needs so it can print
   the file count instead of only a finding count (PND-134). The count
   comes from the same walk that produced the findings -- not from a
   second one that could disagree with it. */
export function lintTree(dir, opts) {
  const extensions = resolveExtensions(opts && opts.extensions);
  const files = walk(dir, extensions);
  return {
    dir,
    extensions,
    files: files.map((f) => path.relative(dir, f)),
    findings: lintFiles(dir, files, extensions),
  };
}

export function staticLint(dir, opts) {
  const extensions = resolveExtensions(opts && opts.extensions);
  return lintFiles(dir, walk(dir, extensions), extensions);
}

function lintFiles(dir, files, extensions) {
  const findings = [];

  /* THE REFUSAL (PND-134). Zero files read is not zero findings: it
     is the lint saying nothing about a tree it could not open, and
     until 2026-11-27 the two printed the same line. `error`, so the
     exit code fails with it -- a false green that exits 0 is what
     lets an adopter wire this into a pipeline and believe it. */
  if (files.length === 0) {
    findings.push({
      severity: 'error',
      code: 'no_lintable_files',
      file: null,
      message: 'read 0 files under this directory, so this reports nothing about it -- '
             + 'which is NOT the same as a conforming tree. The extensions this lint '
             + 'reads are: ' + extensions.join(' ') + '. If the markup of this tree '
             + 'lives in another extension, name it: nac validate <dir> --ext=.foo,.bar'
    });
  }

  /* THE PAGE-SCOPED ROLE REGISTRY of SPEC.md 1.4, read PER FILE
     (2026-11-27, PND-132).

     Until today this read exactly one path -- nac3.roles.json at the
     lint ROOT -- and section 1.4 says the declaration goes "next to
     the markup". The two agree while an adopter lints the directory
     the page lives in, and disagree the moment anyone lints a PARENT
     of it: every register_role call in the tree became
     role_registration_undeclared, at `error`, over a registry that
     was sitting right beside the page. Found by writing the demo that
     exercises register_role end to end: `nac validate demos` -- which
     runtime/test/smoke.mjs runs -- would have reported the demo as
     wrong for doing what section 1.4 asks.

     So a file's effective registry is every nac3.roles.json on the
     path from the lint root down to that file's own directory, the
     nearest one winning on a conflict. A root registry still applies
     to everything under it, which is the behaviour the old code had
     for the one case it handled.

     A MISSING registry is the normal case and not a finding: almost
     no page registers a role. A registry that is present and
     unparseable IS one, because the alternative is silently linting
     against an empty registry and reporting every registered role as
     unknown -- the failure mode this release spent its length
     removing. */
  const registries = new Map();   /* dir (relative, '' = root) -> Map(role -> spec) */
  const registryUsed = new Map();  /* same key -> Set(role actually registered below) */

  function loadRegistry(absDir) {
    const key = path.relative(dir, absDir).split(path.sep).join('/');
    if (registries.has(key)) return key;
    const file = path.join(absDir, 'nac3.roles.json');
    if (!fs.existsSync(file)) { registries.set(key, null); return key; }
    const relFile = (key ? key + '/' : '') + 'nac3.roles.json';
    const map = new Map();
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      const list = Array.isArray(parsed && parsed.roles) ? parsed.roles : [];
      for (const r of list) {
        if (r && typeof r.role === 'string') map.set(r.role, r);
      }
      if (!list.length) {
        findings.push({
          severity: 'warn',
          code: 'role_registry_empty',
          file: relFile,
          message: relFile + ' is present and declares no roles. If this directory ' +
                   'registers none, delete the file; an empty registry and a missing one ' +
                   'mean the same thing to this lint and only one of them says so.'
        });
      }
    } catch (e) {
      findings.push({
        severity: 'error',
        code: 'role_registry_unreadable',
        file: relFile,
        message: relFile + ' could not be parsed (' + (e && e.message) + '). Linting ' +
                 'against an empty registry would report every registered role as unknown, ' +
                 'so this refuses instead (SPEC.md 1.4).'
      });
    }
    registries.set(key, map);
    registryUsed.set(key, new Set());
    return key;
  }

  /* Every directory from the lint root down to `absDir`, nearest last,
     so a registry closer to the file overrides one above it. */
  function registryChain(absDir) {
    const steps = [];
    let cur = absDir;
    for (;;) {
      steps.unshift(cur);
      const rel = path.relative(dir, cur);
      if (!rel || rel === '.' || rel.startsWith('..')) break;
      const up = path.dirname(cur);
      if (up === cur) break;
      cur = up;
    }
    return steps.map((d) => loadRegistry(d));
  }

  function rolesFor(absDir) {
    const out = new Map();
    for (const key of registryChain(absDir)) {
      const m = registries.get(key);
      if (!m) continue;
      for (const [role, spec] of m) out.set(role, spec);
    }
    return out;
  }

  /* Which registry a register_role call counts as using: the nearest
     one on the chain that declares it. */
  function markUsed(absDir, role) {
    const chain = registryChain(absDir);
    for (let i = chain.length - 1; i >= 0; i--) {
      const m = registries.get(chain[i]);
      if (m && m.has(role)) { registryUsed.get(chain[i]).add(role); return true; }
    }
    return false;
  }

  /* PND-153: one finding per (script, role), not one per page that
     loads it. A shared plugin file loaded by nine pages is one
     asymmetry, and reporting it nine times is how a reader stops
     reading. */
  const seenViaSrc = new Set();

  for (const file of files) {
    let content;
    try { content = fs.readFileSync(file, 'utf8'); }
    catch (_) { continue; }
    const rel = path.relative(dir, file);
    const findingsBefore = findings.length;

    /* PND-132: the registry that applies to THIS file. */
    const registeredRoles = rolesFor(path.dirname(file));

    const domPairs = extractDomPairs(content);
    const manifestEntries = extractManifestEntries(content);

    // Rule 1: tab_role_drift -- DOM id like tab.X must have role 'tab'.
    for (const p of domPairs) {
      if (/^tab\./.test(p.id) && p.role !== 'tab') {
        findings.push({
          severity: 'error',
          code: 'tab_role_drift',
          file: rel,
          message: 'data-nac-id="' + p.id + '" should have data-nac-role="tab" (got ' +
                   (p.role === null ? 'null' : '"' + p.role + '"') + ')'
        });
      }
    }

    // Rule 2: manifest_role_unknown -- manifest element role outside canonical set.
    for (const e of manifestEntries) {
      /* v2.8.0: same split as rule 5, on the manifest side. The
         manifest is the one place where a spelling can be fixed
         without touching markup, so it is worth naming separately. */
      if (Object.prototype.hasOwnProperty.call(ROLE_ALIASES, e.role)) {
        findings.push({
          severity: 'warn',
          code: 'manifest_role_legacy_spelling',
          file: rel,
          message: 'plugin "' + e.plugin + '" id="' + e.id + '" declares role="' + e.role +
                   '"; the canonical role is "' + ROLE_ALIASES[e.role] + '" (SPEC.md 1.5)'
        });
      } else if (!CANONICAL_ROLES.has(e.role) && !registeredRoles.has(e.role)) {
        findings.push({
          severity: 'error',
          code: 'manifest_role_unknown',
          file: rel,
          message: 'plugin "' + e.plugin + '" element id="' + e.id + '" has unknown role="' + e.role + '"'
        });
      }
    }

    // Rule 3: manifest_dom_role_mismatch -- manifest says X, DOM says Y for same id.
    const domByLastSeg = new Map();
    for (const p of domPairs) domByLastSeg.set(p.id, p.role);
    for (const e of manifestEntries) {
      const domRole = domByLastSeg.get(e.id);
      if (domRole && domRole !== e.role) {
        findings.push({
          severity: 'error',
          code: 'manifest_dom_role_mismatch',
          file: rel,
          message: 'plugin "' + e.plugin + '" id="' + e.id + '": manifest says role="' + e.role +
                   '" but DOM says role="' + domRole + '"'
        });
      }
    }

    // Rule 4: tab id with manifest role !== 'tab'.
    for (const e of manifestEntries) {
      if (/^tab\./.test(e.id) && e.role !== 'tab') {
        findings.push({
          severity: 'error',
          code: 'tab_id_manifest_role_drift',
          file: rel,
          message: 'plugin "' + e.plugin + '" id="' + e.id + '" looks like a tab but manifest role="' +
                   e.role + '" (NAC.tab() will not find it)'
        });
      }
    }

    /* ---------------------------------------------------------------
       THE FOUR RULES ADDED 2026-11-24, AND THE SEVERITY EACH CHOSE.

       Severity is not decoration here. runtime/test/smoke.mjs asserts
       that `nac validate <demos>` reports no [ERROR], so a new rule at
       `error` that fires over the repository's own demo pages would
       break the battery -- and a rule that has to be switched off is
       worse than no rule. Each severity below was picked after
       MEASURING what the rule reports over demos/, and the number is
       recorded with it.
       --------------------------------------------------------------- */

    /* Rule 5: dom_role_unknown -- a role written in the MARKUP that
       the specification does not declare.         severity: warn

       The gap this closes: rules 2 and 4 iterate manifestEntries, so a
       role that only ever appears as a data-nac-role attribute was
       never compared against anything. Measured 2026-11-24, roles
       invented straight in the markup -- map-marker,
       totalmente-inventado-no-existe -- produced ZERO findings.

       warn, and deliberately: measured 9 non-canonical DOM roles in
       demos/ (status, input, menu, panel, canvas, list, log) and about
       14,460 in the published tree, almost all of them code-inline
       from one generator. SPEC.md section 1 says roles outside the
       table are "reserved for future use" and that a NAC-permissive
       runtime MAY treat an unknown role as action -- so this is a real
       finding about vocabulary, not a broken contract. At `error` it
       would turn every existing page red and would force a decision
       about those 14,460 that belongs to the owner, not to a lint. */
    for (const p of domPairs) {
      if (!p.role) continue;
      /* v2.8.0: a declared alias (SPEC.md 1.5) is NOT unknown. Before
         this branch the seven legacy spellings of this tree were
         reported as vocabulary the spec does not declare, which was
         true of the spelling and false of the concept -- and it gave
         the reader no way to tell "this word does not exist" from
         "this word has a canonical form". They are now separate
         codes, and the fix is in the message. */
      if (Object.prototype.hasOwnProperty.call(ROLE_ALIASES, p.role)) {
        findings.push({
          severity: 'warn',
          code: 'dom_role_legacy_spelling',
          file: rel,
          message: 'data-nac-id="' + p.id + '" carries data-nac-role="' + p.role +
                   '"; the canonical role is "' + ROLE_ALIASES[p.role] +
                   '" (SPEC.md 1.5). The alias resolves at runtime, so nothing is broken ' +
                   'today; migrating the spelling is what keeps one concept to one word.'
        });
        continue;
      }
      if (!CANONICAL_ROLES.has(p.role) && !registeredRoles.has(p.role)) {
        findings.push({
          severity: 'warn',
          code: 'dom_role_unknown',
          file: rel,
          message: 'data-nac-id="' + p.id + '" carries data-nac-role="' + p.role +
                   '", which SPEC.md section 1 does not declare'
        });
      }
    }

    /* Rule 5b: the static half of NAC.register_role (SPEC.md 1.4).
                        role_registration_undeclared  severity: error
                        role_registration_orphan      severity: warn

       THE PROBLEM. A role registered with NAC.register_role() exists
       only while the page is loaded. This lint runs with no page: it
       reads files. So a page that declares its own vocabulary in
       JavaScript is invisible here, and rule 5 would report it as
       wrong for using a role the page itself declares.

       Making the lint EXECUTE the page it is validating was never an
       option -- a validator that runs its subject has stopped being
       one. So section 1.4 asks for a second declaration this can
       read, a nac3.roles.json next to the markup, and these two codes
       are what stops two declarations of one fact from drifting,
       which is the asymmetry this whole release exists to remove.

       error on undeclared, and that asymmetry is deliberate: a role
       the lint cannot see makes every OTHER finding about that
       element unreliable, while a declaration nobody uses yet is
       merely untidy. */
    for (const m of executableScript(file, content)
      .matchAll(/\bregister_role\s*\(\s*['"]([a-z][a-z0-9-]*)['"]/g)) {
      if (!markUsed(path.dirname(file), m[1])) {
        findings.push({
          severity: 'error',
          code: 'role_registration_undeclared',
          file: rel,
          message: 'the JavaScript this file RUNS calls NAC.register_role("' + m[1] +
                   '") and no nac3.roles.json beside it -- or in any directory between it and ' +
                   'the linted root -- declares it. A static validator cannot see a role declared ' +
                   'in JavaScript, so every finding about an element carrying that role would be ' +
                   'unreliable (SPEC.md 1.4). Prose that merely QUOTES the call -- inside a <code>, ' +
                   'a <pre> or a comment -- is not a call and is not reported (PND-145).'
        });
      }
    }

    /* Rule 5c: the same asymmetry, when the call lives in the file the
       page LOADS (PND-153).      role_registration_undeclared  error
                                  script_not_read               warn

       THE DEFECT THIS CLOSES, measured on this tree: the only call of
       demos/v28-register-role/ that a static reader could reach was
       the inline one, and the plugin file beside it -- line 111,
       register_role('gantt-bar') -- was never read. The receipt of
       that demo did not depend on it only because the page declares
       the role BOTH ways on purpose. An adopter who puts the plugin
       in its own file, which is the normal thing to do, had no lock.

       THE ATTRIBUTION, and it is a choice: the finding names the file
       that CONTAINS the call, and the message names the page that
       loads it. The call is the defect's location; the page is how
       anyone finds it.

       The registry chain is tried from the SCRIPT's directory first
       and then from the PAGE's, because SPEC 1.4 puts the declaration
       beside the markup and a shared plugin can sit in a directory of
       its own. Only a role neither chain declares is reported. */
    const loaded = referencedScripts(file, content, dir);
    for (const s of loaded) {
      if (!s.body) continue;
      for (const m of s.body
        .matchAll(/\bregister_role\s*\(\s*['"]([a-z][a-z0-9-]*)['"]/g)) {
        const role = m[1];
        const declared = markUsed(path.dirname(s.abs), role) || markUsed(path.dirname(file), role);
        if (declared) continue;
        const key = s.rel + '\u0000' + role;
        if (seenViaSrc.has(key)) continue;
        seenViaSrc.add(key);
        findings.push({
          severity: 'error',
          code: 'role_registration_undeclared',
          file: s.rel,
          message: 'this file calls NAC.register_role("' + role + '") and is loaded by ' + rel +
                   ' through <script src="' + s.ref + '">, and no nac3.roles.json beside either of ' +
                   'them -- or in any directory between them and the linted root -- declares it. A ' +
                   'static validator cannot see a role declared in JavaScript, so every finding ' +
                   'about an element carrying that role would be unreliable (SPEC.md 1.4).'
        });
      }
    }

    /* PND-153, the other half of following a reference: SAYING when it
       did not follow one. A page can load its vocabulary from a remote
       URL, from a root-absolute path or from outside the linted root,
       and this lint reads none of those -- so a role declared there is
       invisible and rule 5 would report it as unknown.

       Emitted ONLY when the page actually has an unknown-role finding,
       which is the only case where not having read the file changes
       the verdict. Unconditionally it would fire on the 526 generated
       pages of this project alone, every one of them loading the
       runtime by root-absolute path, and a warning that fires 526
       times where it changes nothing is how a reader learns to ignore
       the output. */
    const unread = loaded.filter((x) => x.skipped);
    if (unread.length) {
      const unknownHere = findings.slice(findingsBefore)
        .some((f) => f.code === 'dom_role_unknown' || f.code === 'manifest_role_unknown');
      if (unknownHere) {
        findings.push({
          severity: 'warn',
          code: 'script_not_read',
          file: rel,
          message: 'this page carries a role the specification does not declare, AND it loads ' +
                   unread.length + ' script(s) this validator did not read (' +
                   unread.map((x) => x.ref + ': ' + x.skipped).join('; ') + '). If one of them ' +
                   'calls NAC.register_role for that role, the finding above is wrong and the ' +
                   'fix is a nac3.roles.json beside the markup (SPEC.md 1.4), not a change to ' +
                   'the page.'
        });
      }
    }

    /* Rule 6: opens_dangling -- data-nac-opens pointing at an id this
       page does not contain.                     severity: error

       Why error: measured 0 occurrences in demos/ (5 data-nac-opens,
       all resolving), so it cannot break the battery -- and the defect
       is concrete rather than stylistic. NAC.tree() reports the target
       of data-nac-opens to the agent as if it were reachable, so a
       dangling pointer makes the runtime LIE to the agent, which then
       acts on something that was never there. validate_global() does
       not look at this attribute either: its five buckets are other
       things. Nothing in the project saw it. */
    const paintedIds = new Set(domPairs.map((p) => p.id));
    for (const m of content.matchAll(/data-nac-opens="([^"]+)"/g)) {
      const target = m[1].trim();
      if (!target) continue;
      if (!paintedIds.has(target)) {
        findings.push({
          severity: 'error',
          code: 'opens_dangling',
          file: rel,
          message: 'data-nac-opens="' + target + '" names an id this page does not declare' +
                   ' (NAC.tree() reports it to the agent as a valid destination)'
        });
      }
    }

    /* Rule 7: label_i18n_incomplete -- a label that does not cover the
       locales the conformance levels require.    severity: warn

       The asymmetry this closes: the rule existed only on the side
       that needs a browser. runtime/src/cli-url.mjs implements
       label_i18n_covers_locales against levels.locales_required, and
       the directory mode had four rules, all of them about roles. The
       data was never the obstacle -- the build already derives the
       required locales from SPEC.md section 4.3 and substitutes them
       below, the same way it substitutes the canonical roles.

       warn, because label coverage is what a conformance LEVEL
       requires (SPEC.md section 8), not what level 1 requires. A page
       that targets level 1 is not wrong for having one locale, and a
       lint that calls it wrong is a lint that gets switched off.
       Measured: 0 label_i18n blocks in demos/, so the severity is not
       what keeps the battery green here -- the argument is. */
    for (const e of manifestEntries) {
      const labels = e.labels || [];
      labels.forEach((locales, n) => {
        const missing = REQUIRED_LOCALES.filter((loc) => locales.indexOf(loc) < 0);
        if (!missing.length) return;
        /* An element can carry more than one label_i18n -- its own,
           plus one per entry of actions[] -- and they are genuinely
           separate findings. Numbering them is what makes two lines
           about the same id readable instead of looking like the same
           finding printed twice. */
        const which = labels.length > 1 ? ' (label ' + (n + 1) + ' of ' + labels.length + ')' : '';
        findings.push({
          severity: 'warn',
          code: 'label_i18n_incomplete',
          file: rel,
          message: 'plugin "' + e.plugin + '" id="' + e.id + '"' + which +
                   ' has a label_i18n missing ' + missing.length + ' of the ' +
                   REQUIRED_LOCALES.length + ' required locales: ' + missing.join(',')
        });
      });
    }

    /* Rule 8: drag_type_unsatisfiable -- a draggable whose type no
       drop target on the page accepts.           severity: warn

       The runtime half has been complete since 1.8.0:
       _dragTypesCompatible (js/nac.js:1271) decides it and drag_drop
       consults it, rejecting with reason 'drag_type_mismatch'. What
       was missing is the static half, so a page could declare a drag
       that can never have a destination and nothing would say so until
       an agent tried it.

       THE THREE SHORTCUTS OF THAT FUNCTION DEFINE WHAT NOT TO REPORT,
       and getting them wrong is how this rule would cry wolf on
       correct pages:
         - an untyped source is compatible with everything, so a
           draggable with no data-nac-drag-type is never a finding;
         - a target whose data-nac-drag-accept is absent or empty, or
           is '*', accepts everything -- so ONE such target on the page
           satisfies every type;
         - '*' inside the comma-separated list does the same.
       Matching is case-insensitive and trimmed, as it is there.

       warn, not error: a drop target can be rendered after load, so a
       static read cannot prove the destination will never exist. The
       finding is worth raising and not worth failing a build over.
       Measured: 0 drag attributes in demos/. */
    const dragTypes = [...content.matchAll(/data-nac-drag-type="([^"]*)"/g)]
      .map((m) => m[1].trim().toLowerCase()).filter(Boolean);
    if (dragTypes.length) {
      const acceptAttrs = [...content.matchAll(/data-nac-drag-accept="([^"]*)"/g)]
        .map((m) => m[1].trim().toLowerCase());
      /* A drop target with no accept attribute at all accepts
         everything, and it will not appear in acceptAttrs -- so look
         for one directly rather than inferring it from absence. */
      const openTarget = [...content.matchAll(/<[^>]*data-nac-role="drop-target"[^>]*>/g)]
        .some((t) => !/data-nac-drag-accept\s*=/.test(t[0]));
      const wildcard = acceptAttrs.some((a) => a === '' || a === '*'
        || a.split(',').map((x) => x.trim()).indexOf('*') >= 0);
      if (!openTarget && !wildcard) {
        const accepted = new Set();
        for (const a of acceptAttrs) {
          for (const x of a.split(',')) if (x.trim()) accepted.add(x.trim());
        }
        for (const t of [...new Set(dragTypes)]) {
          if (!accepted.has(t)) {
            findings.push({
              severity: 'warn',
              code: 'drag_type_unsatisfiable',
              file: rel,
              message: 'data-nac-drag-type="' + t + '" has no drop target on this page that accepts it' +
                       (accepted.size ? ' (targets accept: ' + [...accepted].sort().join(',') + ')'
                                      : ' (no drop target declares data-nac-drag-accept)')
            });
          }
        }
      }
    }
  }
  /* The other direction, now per registry (PND-132): a role declared
     for the lint that no page under that registry's directory
     registers. warn, not error -- an unused declaration misleads a
     reader of nac3.roles.json and breaks nothing. */
  for (const [key, map] of registries) {
    if (!map) continue;
    const used = registryUsed.get(key) || new Set();
    const relFile = (key ? key + '/' : '') + 'nac3.roles.json';
    for (const role of map.keys()) {
      if (used.has(role)) continue;
      findings.push({
        severity: 'warn',
        code: 'role_registration_orphan',
        file: relFile,
        message: relFile + ' declares role "' + role + '" and no file under that ' +
                 'directory calls NAC.register_role("' + role + '"). A declaration ' +
                 'nobody uses is a reader believing a role exists on a page where it ' +
                 'does not (SPEC.md 1.4).'
      });
    }
  }

  return findings;
}

