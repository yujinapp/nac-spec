/* =====================================================================
   cli-harness.mjs -- the THIRD mode of `nac validate`: decide what is
   decidable by MOUNTING the page in Node, and declare the rest with
   its reason.

   WHY IT EXISTS. The CLI had two modes and the gap between them was
   the size of this file. Pointed at a URL it loads a browser and
   reports a conformance level; pointed at a directory it reads files
   and answers `NOT DECIDABLE IN THIS MODE`. That second answer
   reasons correctly and concludes too much:

     "a static lint reads files; every requirement of section 8 is
      about what the runtime registered and what the page does"

   True, and between "read the files" and "drive Chromium" there is a
   rung this project already built twenty times: the runtime loaded in
   Node over a synthesised document, which is how 18 of its suites
   work. A requirement like "NAC.click(id) works for every advertised
   id" does not need Chrome to be PARTLY decided -- it needs the
   runtime, a registered manifest and a document that answers.

   WHAT THIS MODE DOES, and the honest shape of it:
     1. parses the page's markup into the synthesised document;
     2. loads the runtime (the real one, ours, not the adopter's);
     3. RUNS THE PAGE'S OWN SCRIPTS in that sandbox, because the
        manifest is something the page declares and most pages build it
        with their own helpers -- reading the literal would work for
        the simple ones and silently miss the rest;
     4. asks the runtime the same questions the browser mode asks, with
        the SAME observer and the SAME decider table (exported from
        cli-url.mjs), so the two modes cannot form two opinions about
        what the contract says;
     5. reports, per requirement, DECIDED (pass / fail) or
        NOT-DECIDABLE with the reason it is not.

   AND WHAT IT REFUSES TO CLAIM, which is the part worth reading. Of
   the eleven requirements of section 8, this mode decides FIVE --
   measured, not estimated: the first draft of this comment said six.
   The other six are declared, one by one, and the published contract is
   what classifies them rather than a list typed here: `check: "human"`
   is a judgement no tool makes, `check: "behavioural"` needs the page
   DRIVEN, and one requirement that the contract calls static is
   declared undecidable HERE for a reason that belongs to this mode --
   `validate_global({probe: true})` asks the document whether an
   element is reachable, and a synthesised document answers whatever
   its stub decides, not what a browser would.

   A mode that decided eleven of eleven would be lying about at least
   one, and the one it would lie about is `isTrusted`: in a synthesised
   document the fixture writes that flag, so a harness can only ever
   check that the code LOOKS at it.

   IT EXECUTES THE PAGE. Said plainly because an adopter has to know:
   this mode runs the page's inline scripts, and its local
   `<script src="...">` files, inside a Node sandbox with no network
   and no storage beyond a stub. The static mode (`nac validate <dir>`
   with no flag) still touches nothing and still reads only bytes --
   that mode's promise is not weakened by this one existing.

   ASCII only.
   ===================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadLevels, DECIDERS, pageObservation, reportLevel } from './cli-url.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

/* ------------------------------------------------------------------ */
/* where the pieces live, in a checkout and in an installed package    */
/* ------------------------------------------------------------------ */

/* The DOM is the one the battery uses, published as dist/dom-harness.mjs
   by runtime/build.mjs. ONE implementation with two consumers -- the
   suites read it from test/lib/, this reads the published copy -- and
   never a second stub written for this file, which is the shape of
   duplication this release spent its length removing. */
function resolveHarnessModule() {
  const candidates = [
    path.join(HERE, '..', 'dist', 'dom-harness.mjs'),  /* installed package */
    path.join(HERE, 'dom-harness.mjs'),                /* a checkout, running from src/ */
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

/* The runtime SOURCE to mount: js/nac.js in a checkout (authoritative),
   dist/nac.cjs in an installed package (what the adopter actually got). */
function resolveRuntimeSource() {
  const candidates = [
    path.join(HERE, '..', '..', 'js', 'nac.js'),
    path.join(HERE, '..', 'dist', 'nac.cjs'),
    path.join(HERE, '..', 'dist', 'nac.browser.js'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

/* ------------------------------------------------------------------ */
/* the page: which one, and what it is made of                         */
/* ------------------------------------------------------------------ */

/* A conformance level is a property of a PAGE, not of a directory, so
   this mode decides one page per run and SAYS which. Pointed at a
   directory it takes index.html; with no index and more than one
   candidate it refuses and lists them, rather than picking one and
   reporting a level the reader did not ask for. */
export function choosePage(target) {
  const st = fs.existsSync(target) ? fs.statSync(target) : null;
  if (!st) return { error: 'not found: ' + target };
  if (st.isFile()) return { page: target };
  const here = fs.readdirSync(target)
    .filter((f) => /\.(html?|php)$/i.test(f))
    .sort();
  if (!here.length) {
    return { error: 'no page to mount under ' + target
      + ': this mode needs an .html / .htm / .php file, and found none. '
      + 'The static mode (no --harness) reads every markup extension instead.' };
  }
  const index = here.filter((f) => /^index\./i.test(f))[0];
  if (index) return { page: path.join(target, index) };
  if (here.length === 1) return { page: path.join(target, here[0]) };
  return { error: 'more than one page under ' + target + ' and no index: '
    + here.slice(0, 8).join(', ') + (here.length > 8 ? ', ...' : '')
    + '. A conformance level belongs to ONE page, so name the file: '
    + 'nac validate ' + path.join(target, here[0]) + ' --harness' };
}

/* ---- a small HTML reader ------------------------------------------
   Enough to build the tree the runtime resolves against: elements,
   attributes, text and the script blocks. NOT a browser parser, and it
   says so where it matters -- it does not fix malformed nesting, it
   ignores namespaces, and it treats every unknown tag as an element.
   The alternative was a dependency, and this package declares zero. */
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW_TAGS = new Set(['script', 'style', 'textarea', 'title']);

export function parseHtml(html) {
  const root = { tag: '#root', attrs: {}, kids: [], text: '' };
  const stack = [root];
  const scripts = [];
  let i = 0;

  const top = () => stack[stack.length - 1];

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) {
      const txt = html.slice(i);
      if (txt.trim()) top().kids.push({ tag: '#text', text: txt, attrs: {}, kids: [] });
      break;
    }
    if (lt > i) {
      const txt = html.slice(i, lt);
      if (txt.trim()) top().kids.push({ tag: '#text', text: txt, attrs: {}, kids: [] });
    }
    /* comment / doctype / CDATA */
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    if (html.startsWith('<!', lt)) {
      const end = html.indexOf('>', lt);
      i = end < 0 ? html.length : end + 1;
      continue;
    }
    const gt = html.indexOf('>', lt);
    if (gt < 0) break;
    const inner = html.slice(lt + 1, gt);
    if (inner.startsWith('/')) {
      const name = inner.slice(1).trim().toLowerCase();
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].tag === name) { stack.length = k; break; }
      }
      i = gt + 1;
      continue;
    }
    const m = /^([a-zA-Z][\w:-]*)([\s\S]*)$/.exec(inner);
    if (!m) { i = gt + 1; continue; }
    const tag = m[1].toLowerCase();
    const attrs = {};
    const attrRx = /([:@\w-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    const attrText = m[2].replace(/\/$/, '');
    while ((a = attrRx.exec(attrText)) !== null) {
      const key = a[1];
      const val = a[3] !== undefined ? a[3] : (a[4] !== undefined ? a[4] : (a[5] !== undefined ? a[5] : ''));
      attrs[key] = val;
    }
    const selfClosing = /\/\s*$/.test(m[2]) || VOID_TAGS.has(tag);

    if (RAW_TAGS.has(tag)) {
      const closeRx = new RegExp('</\\s*' + tag + '\\s*>', 'i');
      const rest = html.slice(gt + 1);
      const cm = closeRx.exec(rest);
      const body = cm ? rest.slice(0, cm.index) : rest;
      if (tag === 'script') {
        scripts.push({ src: attrs.src || null, code: attrs.src ? '' : body, type: attrs.type || null });
      } else {
        const node = { tag, attrs, kids: [], text: body };
        top().kids.push(node);
      }
      i = gt + 1 + (cm ? cm.index + cm[0].length : rest.length);
      continue;
    }

    const node = { tag, attrs, kids: [], text: '' };
    top().kids.push(node);
    if (!selfClosing) stack.push(node);
    i = gt + 1;
  }
  return { root, scripts };
}

/* ------------------------------------------------------------------ */
/* the run                                                             */
/* ------------------------------------------------------------------ */

/* WHY THESE FIVE ARE NOT DECIDED HERE, each in its own words. Keyed by
   the DECIDER name the published contract gives the requirement, not
   by requirement id: an id is a hash of a sentence and changes when
   the sentence is reworded, and this reason is about the MECHANISM. */
const NOT_DECIDABLE_HERE = {
  action_completion_events:
    'the completion event comes from the PAGE handler, and this mode does not click: '
    + 'it mounts the page and asks the runtime what it registered. Point the URL mode '
    + 'at it with --drive to decide this one.',
  click_resolves_and_lands:
    'resolution IS measured -- see the surface line of this report, and '
    + 'unresolved_advertised in --json -- but whether the click LANDS is the page own '
    + 'handler answering, and that needs the page driven (URL mode, --drive). An '
    + 'advertised id that resolves to nothing makes this requirement decidably FALSE, '
    + 'and this mode reports that case as a failure rather than as undecidable.',
  validate_global_no_findings:
    'the probe pass asks the DOCUMENT whether an element is reachable -- layout, visibility, '
    + 'geometry -- and a synthesised document answers whatever its stub decides, not what a '
    + 'browser would. Deciding this here would be measuring the stub. The published contract '
    + 'calls this requirement static because in a BROWSER no driving is needed; in Node it is '
    + 'not, and this mode says so rather than inheriting the word.',
};

export function runHarness(target, opts) {
  const o = opts || {};
  const levels = loadLevels();
  const chosen = o.page ? { page: o.page } : choosePage(target);
  if (chosen.error) return { ok: false, error: chosen.error };

  const harnessPath = resolveHarnessModule();
  const runtimeSource = resolveRuntimeSource();
  if (!harnessPath) {
    return { ok: false, error: 'this build ships no dom-harness.mjs, so there is no document to '
      + 'mount the page in. Run `npm --prefix runtime run build`.' };
  }
  if (!runtimeSource) {
    return { ok: false, error: 'cannot find a runtime to mount: looked for ../js/nac.js and '
      + 'dist/nac.cjs next to this file.' };
  }

  return { ok: true, pending: { page: chosen.page, harnessPath, runtimeSource, levels } };
}

/* The mount + observe + decide, async because the harness module is
   loaded dynamically (it is a sibling artefact, not a dependency). */
export async function harnessDecide(target, opts) {
  const prep = runHarness(target, opts);
  if (!prep.ok) return prep;
  const { page, harnessPath, runtimeSource, levels } = prep.pending;

  const html = fs.readFileSync(page, 'utf8');
  const parsed = parseHtml(html);

  const harness = await import('file://' + harnessPath.split(path.sep).join('/'));
  const { loadRuntime, el } = harness;

  /* The tree. Built from the parse, attribute by attribute: every
     data-nac-* the page paints is what the runtime resolves against. */
  function toFactory(node) {
    if (node.tag === '#text') return null;
    const kids = node.kids.map(toFactory).filter(Boolean);
    const attrs = Object.assign({}, node.attrs);
    if (node.text && node.text.trim()) attrs.text = node.text.trim().slice(0, 200);
    return el(node.tag, attrs, kids);
  }
  const tree = parsed.root.kids.map(toFactory).filter(Boolean);

  let h;
  try {
    h = loadRuntime({ tree, runtimeSource, href: 'file://' + page });
  } catch (e) {
    return { ok: false, error: 'the runtime did not load in the harness: ' + (e && e.message) };
  }

  /* THE PAGE'S OWN SCRIPTS. A manifest is something the page declares,
     and most pages build it with their own helpers -- reading the
     literal would work for the simple ones and silently miss the rest,
     which is the false green this project keeps finding. Each block is
     run on its own and a failure is REPORTED, never swallowed: a
     manifest that needs something only a browser has is exactly what
     an adopter wants to hear from this mode. */
  const scriptLog = [];
  /* vm.createContext() contextifies the sandbox OBJECT and hands the
     same object back, and loadRuntime builds its sandbox out of the
     window it returns -- so the window IS the context handle. */
  const sandbox = h.window;
  const dir = path.dirname(page);
  for (const s of parsed.scripts) {
    if (s.type && !/javascript|module|^$/i.test(s.type)) {
      scriptLog.push({ src: s.src, skipped: 'type="' + s.type + '" is not javascript' });
      continue;
    }
    let code = s.code;
    let label = 'inline';
    if (s.src) {
      /* Only what the tree itself serves: a remote script is not
         fetched (this mode has no network, by design) and that is
         reported rather than passed over. */
      if (/^https?:|^\/\//i.test(s.src)) {
        scriptLog.push({ src: s.src, skipped: 'remote script: this mode has no network' });
        continue;
      }
      const abs = path.resolve(dir, s.src.replace(/^\//, ''));
      if (!fs.existsSync(abs)) {
        scriptLog.push({ src: s.src, skipped: 'not found on disk at ' + abs });
        continue;
      }
      /* The page loads the runtime, and so did this mode a moment ago.
         Running it twice would install a SECOND NAC over the first and
         throw away everything the first had registered -- which is not
         a crash, it is a quieter thing: the report would be about the
         second instance and nobody would know.

         TWO belts, and both are load-bearing. The resolved path
         catches the page loading the very file this mode mounted. The
         NAME catches a different file called nac.js -- a vendored copy,
         a bundle, a stub -- which is the only belt that can. That
         second one matched the POSIX separator alone until 2026-11-27,
         so on Windows it never fired and the impostor ran: measured,
         it answered "N.manifest is not a function" because the second
         script had replaced the NAC the page had just registered
         against. Both separators now. Receipt: the three assertions
         over fixtures/harness/vendored-runtime-name/ in
         test/cli-harness.mjs. */
      if (path.resolve(abs) === path.resolve(runtimeSource)
          || /(^|[\\\/])nac(\.browser)?\.js$/.test(abs)) {
        scriptLog.push({ src: s.src, skipped: 'this IS the runtime, already mounted by this mode' });
        continue;
      }
      code = fs.readFileSync(abs, 'utf8');
      label = s.src;
    }
    if (!code || !code.trim()) continue;
    try {
      vm.runInContext(code, sandbox, { filename: label });
      scriptLog.push({ src: label, ran: true });
    } catch (e) {
      scriptLog.push({ src: label, ran: false, error: String((e && e.message) || e).slice(0, 200) });
    }
  }

  /* The observation: the SAME function the browser mode evaluates
     inside the page, run inside this sandbox. Not a copy of it. */
  let obs;
  try {
    obs = vm.runInContext('(' + pageObservation.toString() + ')()',
      sandbox, { filename: 'pageObservation' });
  } catch (e) {
    return { ok: false, error: 'the observation failed inside the harness: ' + (e && e.message) };
  }
  if (!obs || obs.nac === false) {
    return { ok: false, error: 'the runtime mounted and the page never registered anything this '
      + 'mode could observe', scripts: scriptLog };
  }

  /* Resolution, measured before the verdicts because one of them
     depends on it: an advertised id that resolves to NOTHING makes
     "NAC.click(id) works for every advertised id" decidably false,
     and refusing to decide a requirement that is already broken would
     be hiding behind the honest half of this mode. The asymmetry is
     the point -- a negative can be decided here, a positive cannot. */
  const painted = obs.dom_id_list || [];
  const unresolved = (obs.advertised || [])
    .filter((a) => painted.indexOf(a.nac_id) < 0)
    .map((a) => a.nac_id);

  /* The decision: the published contract classifies, this mode decides
     what it can and declares the rest. */
  const verdicts = [];
  for (const lv of levels.levels) {
    for (const r of lv.requirements) {
      let verdict = 'unverified';
      let detail = null;
      let decided_by = null;
      if (!r.machine_checkable) {
        detail = 'not decidable by a tool: ' + (r.note || 'this is a judgement, not a measurement');
      } else if (r.decider === 'click_resolves_and_lands' && unresolved.length) {
        verdict = 'fail';
        decided_by = 'resolution (the negative half of ' + r.decider + ')';
        detail = unresolved.length + ' advertised id(s) resolve to no element in this page: '
          + unresolved.slice(0, 5).join(', ') + (unresolved.length > 5 ? ', ...' : '')
          + '. A click cannot work on an id nothing paints, so this requirement is false '
          + 'without needing the page driven -- the POSITIVE still is not decidable here.';
      } else if (NOT_DECIDABLE_HERE[r.decider]) {
        detail = NOT_DECIDABLE_HERE[r.decider];
      } else if (!DECIDERS[r.decider]) {
        detail = 'this build implements no decider named "' + r.decider + '"';
      } else {
        const v = DECIDERS[r.decider]({ obs, levels });
        verdict = v.verdict;
        detail = v.detail;
        decided_by = r.decider;
      }
      verdicts.push({
        level: lv.level,
        level_id: lv.id,
        requirement_id: r.id,
        text: r.text,
        machine_checkable: r.machine_checkable,
        check: r.check,
        decider: r.decider,
        verdict,
        detail,
        decided_by,
      });
    }
  }

  /* PER LEVEL, which is the number a reader of this mode actually
     needs. reportLevel() answers the published question -- "which
     level may be reported" -- and its blocked_by lists every failing
     requirement regardless of level, which is right for the browser
     mode and confusing here: a reader asking why level 1 is not
     asserted does not need to hear about a level 3 requirement. So
     this breaks it down, and the shared function is left alone. */
  const by_level = levels.levels.map((lv) => {
    const mine = verdicts.filter((v) => v.level === lv.level);
    return {
      level: lv.level,
      level_id: lv.id,
      total: mine.length,
      passed: mine.filter((v) => v.verdict === 'pass').map((v) => v.requirement_id),
      failed: mine.filter((v) => v.verdict === 'fail').map((v) => v.requirement_id),
      not_decidable: mine.filter((v) => v.verdict === 'unverified').map((v) => v.requirement_id),
    };
  });

  const level = reportLevel(levels, verdicts);
  return {
    ok: true,
    mode: 'harness',
    page: page,
    runtime_source: runtimeSource,
    runtime_version: obs.version || null,
    spec_version: obs.spec_version || null,
    validator_version: levels.version,
    scripts: scriptLog,
    advertised: (obs.advertised || []).length,
    painted: painted.length,
    unresolved_advertised: unresolved,
    requirements: verdicts,
    by_level,
    level,
    decided: verdicts.filter((v) => v.verdict !== 'unverified').length,
    total: verdicts.length,
  };
}
