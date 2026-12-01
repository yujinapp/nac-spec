/*
 * injection-surfaces-check.mjs -- the browser half of PND-160 and
 * PND-164, the two findings of the adversarial review of 2026-11-28
 * where outside data reached a sink.
 *
 * WHY A BROWSER. Both defects need an engine the unit battery does not
 * have. The editor's title was built with innerHTML, and the DOM shim
 * in runtime/src/dom-harness.mjs has no innerHTML at all -- the
 * assignment set a plain property on a stub object, no markup was ever
 * parsed, and that is precisely why 39 green suites never saw a stored
 * XSS in the one primitive that opens a dialog. The selector defect
 * needs a real CSS parser for the same reason: a stub that answers
 * "unsupported selector" cannot tell a crash from a refusal.
 *
 * WHAT IT ASSERTS, and each one was measured broken on the published
 * 2.9.0 before it was written:
 *
 *   PND-160  edit_field('row.<img src=x onerror=...>') EXECUTED the
 *            onerror in the adopter's page. A nac_id is adopter data --
 *            ids built from user text ("row." + title) are the pattern
 *            the spec asks for -- so this is a stored XSS reachable by
 *            the contract's happy path. The title is now text.
 *   PND-164  a nac_id with a double quote closed the selector string
 *            and the browser answered with a raw DOMException ("is not
 *            a valid selector") where the contract promises not_found;
 *            a comma could continue the selector LIST and resolve a
 *            different element than the one asked for.
 *
 * EACH ONE IS KEPT RED. For every assertion there is a run against the
 * runtime with that exact fix reverted in memory (never on disk), which
 * is the only way to know the lock watches the defect and not something
 * adjacent. The reverted runs are expected to be exploitable, and the
 * check FAILS if they are not: a mutation that changes nothing means
 * the assertion above it was passing for another reason.
 *
 * Run: node e2e/injection-surfaces-check.mjs
 * Exit: 0 every lock holds and every mutation reopens its defect
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const RUNTIME = path.join(ROOT, 'js', 'nac.js');

/* The mutated runtimes are written OUTSIDE the repository, and that is
   not tidiness (PND-185, 2026-12-01). Until that day this was
   `path.join(ROOT, '.tmp')`, the staging rsync of the deploy did not
   exclude `.tmp/`, and the result was measured on the live site: the
   server held `nac-mutated-xss.js` and `nac-mutated-selectors.js`,
   which are byte copies of the published runtime with the two 2.9.1
   security fixes REVERTED -- one reopens the stored XSS of edit_field
   (PND-160), the other reopens all 59 unescaped selector
   interpolations (PND-164). A runtime that is vulnerable by
   construction has no business being born inside the publishable tree:
   the exclude is the belt, this is the root. Nothing needs it in the
   tree -- the page loads it with addScriptTag({ path }), straight off
   disk, with no HTTP server in the way. */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'nac3-injection-'));

let failures = 0;
function check(name, cond, detail) {
  if (cond) { console.log('PASS  ' + name); return; }
  failures += 1;
  console.error('FAIL  ' + name + (detail === undefined ? '' : '  -- ' + JSON.stringify(detail)));
}
function red(name, cond, detail) {
  if (cond) { console.log('RED   ' + name); return; }
  failures += 1;
  console.error('FAIL(red)  ' + name + (detail === undefined ? '' : '  -- ' + JSON.stringify(detail)));
}

/* ---- the two mutations, each at ONE producer -------------------- */

const SRC = fs.readFileSync(RUNTIME, 'utf8');

function mutate(label, from, to) {
  if (SRC.split(from).length - 1 !== 1) {
    throw new Error('mutation "' + label + '": its anchor is not unique in js/nac.js, so the '
      + 'mutation would not be the defect it claims to replay');
  }
  const out = SRC.replace(from, () => to);
  if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });
  const file = path.join(TMP, 'nac-mutated-' + label + '.js');
  fs.writeFileSync(file, out);
  return file;
}

/* PND-160: the editor title, back to markup. */
const MUT_XSS = mutate('xss',
  `    const headTitle = document.createElement('span');
    headTitle.className = 'title';
    headTitle.textContent = 'Editing ' + field_nac_id;
    head.appendChild(headTitle);`,
  `    head.innerHTML = '<span class="title">Editing ' + field_nac_id + '</span>';`);

/* PND-164: the escaper, back to a pass-through. One producer, so one
   mutation reopens all 59 call sites at once. String.raw, because the
   body it has to match is made of backslashes. */
const MUT_SEL = mutate('selectors',
  String.raw`  function _nac_attrValue(value) {
    return String(value)
      .replace(/[\\"]/g, function (c) { return '\\' + c; })
      .replace(/[\n\r\f]/g, function (c) {
        return '\\' + c.charCodeAt(0).toString(16) + ' ';
      });
  }`,
  `  function _nac_attrValue(value) {
    return String(value);
  }`);

/* ---- the page under test ---------------------------------------- */

const XSS_ID = 'row.<img src=x onerror="window.__pwned=1">';
const QUOTE_ID = 'q"uote';
const COMMA_ID = 'safe"], [data-nac-id="danger';

const HTML = `<!doctype html><html><body>
<div data-nac-plugin="t" data-nac-plugin-state="ready">
  <input id="a" data-nac-id="${XSS_ID.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')}"
         data-nac-role="field" data-nac-field-type="text" value="hello">
  <input id="b" data-nac-id="${QUOTE_ID.replace(/"/g, '&quot;')}"
         data-nac-role="field" data-nac-field-type="text" value="quoted">
  <input id="c" data-nac-id="safe" data-nac-role="field" data-nac-field-type="text" value="safe">
  <input id="d" data-nac-id="danger" data-nac-role="field" data-nac-field-type="text" value="danger">
</div>
</body></html>`;

async function openPage(browser, runtimePath) {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message ? e.message : e)));
  await page.setContent(HTML);
  await page.addScriptTag({ path: runtimePath });
  await page.evaluate((ids) => {
    window.NAC.STRICT_VALIDATION = false;
    window.NAC.register({
      plugin_slug: 't', version: '1.0.0', nac_version: '2.5',
      elements: ids.map((id) => ({ id: id, role: 'field', label: 'Field' })),
    });
  }, [XSS_ID, QUOTE_ID, 'safe', 'danger']);
  return { page, pageErrors };
}

/* What a call to edit_field did, reported as data. */
async function probeEditor(page, id) {
  return page.evaluate((nacId) => {
    delete window.__pwned;
    const out = { threw: null, code: null };
    try { window.NAC.edit_field(nacId); }
    catch (e) {
      out.threw = (e && e.name) || 'Error';
      out.code = (e && e.code) || null;
      out.message = String((e && e.message) || e).slice(0, 160);
    }
    const head = document.querySelector('.nac-editor-head');
    out.opened = !!head;
    out.headText = head ? head.textContent : null;
    out.headElements = head ? head.querySelectorAll('*').length : 0;
    out.imgInHead = head ? !!head.querySelector('img') : false;
    out.headTags = head
      ? Array.prototype.map.call(head.querySelectorAll('*'),
          (n) => n.tagName + (n.className ? '.' + n.className : '')).join(',')
      : null;
    out.editingValue = (() => {
      const ta = document.querySelector('[data-nac-id="nac_editor.textarea"]');
      return ta ? ta.value : null;
    })();
    return out;
  }, id);
}

async function closeEditor(page) {
  await page.evaluate(() => {
    const ov = document.querySelector('.nac-editor-overlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  });
}

const browser = await chromium.launch();

try {
  /* ================================================================
     1. PND-160 -- the editor title is text, in a real engine
     ================================================================ */
  {
    const { page, pageErrors } = await openPage(browser, RUNTIME);
    const r = await probeEditor(page, XSS_ID);
    const pwned = await page.evaluate(() => window.__pwned);

    check('PND-160 the editor opens for an id that contains markup', r.opened === true, r);
    check('PND-160 and nothing from the id executed', pwned === undefined, { pwned: pwned });
    check('PND-160 the id is in the title as TEXT, letter for letter',
      r.headText === 'Editing ' + XSS_ID, r.headText);
    /* One element, and it is the <span class="title"> the fix creates --
       the class survived, so this is not a title that lost its styling.
       Nothing was parsed OUT OF THE ID, which is the whole question. */
    check('PND-160 no element was parsed out of the id',
      r.imgInHead === false && r.headElements === 1 && r.headTags === 'SPAN.title', r);
    check('PND-160 and the page reported no error', pageErrors.length === 0, pageErrors);
    await page.close();
  }

  /* The same page against the runtime with that one fix reverted. */
  {
    const { page } = await openPage(browser, MUT_XSS);
    const r = await probeEditor(page, XSS_ID);
    const pwned = await page.evaluate(() => window.__pwned);
    red('PND-160 with innerHTML back, the onerror of the id RUNS (this is the defect)',
      pwned === 1, { pwned: pwned, head: r.headText });
    red('PND-160 and the markup really was parsed into the title',
      r.imgInHead === true, r);
    await page.close();
  }

  /* ================================================================
     2. PND-164 -- a quote in an id is a refusal, never a crash
     ================================================================ */
  {
    const { page, pageErrors } = await openPage(browser, RUNTIME);

    /* (a) the id EXISTS and carries a quote: it must resolve, exactly. */
    const hit = await probeEditor(page, QUOTE_ID);
    check('PND-164 an id containing a double quote resolves to its own element',
      hit.opened === true && hit.threw === null, hit);
    check('PND-164 and the element it opened is the right one',
      hit.editingValue === 'quoted', hit);
    await closeEditor(page);

    /* (b) the id does NOT exist: not_found, not a DOMException. */
    const miss = await page.evaluate(() => {
      const out = {};
      try { window.NAC.edit_field('nope"missing'); out.threw = null; }
      catch (e) {
        out.threw = (e && e.name) || 'Error';
        out.code = (e && e.code) || null;
        out.message = String((e && e.message) || e).slice(0, 200);
      }
      return out;
    });
    check('PND-164 a quoted id that is not in the DOM refuses with not_found',
      miss.code === 'not_found' && miss.threw === 'NacError', miss);
    check('PND-164 and the refusal is not a selector-engine error',
      !/not a valid selector|SyntaxError/i.test(String(miss.message || '')), miss);

    /* (c) the comma: it must not continue the selector list. */
    const comma = await page.evaluate((cid) => {
      const out = {};
      try { window.NAC.edit_field(cid); out.threw = null; }
      catch (e) { out.threw = (e && e.name) || 'Error'; out.code = (e && e.code) || null; }
      const ta = document.querySelector('[data-nac-id="nac_editor.textarea"]');
      out.openedOn = ta ? ta.value : null;
      return out;
    }, COMMA_ID);
    check('PND-164 an id with a comma does not hijack the selector list',
      comma.code === 'not_found', comma);
    check('PND-164 and it certainly did not open the OTHER element',
      comma.openedOn !== 'danger' && comma.openedOn !== 'safe', comma);

    /* (d) the same question through click(), which goes through _byId. */
    const clicked = await page.evaluate(async () => {
      const out = {};
      try { await window.NAC.click('nope"missing'); out.code = 'resolved'; }
      catch (e) { out.code = (e && e.code) || (e && e.name) || String(e); }
      return out;
    });
    check('PND-164 click() on a quoted id refuses by code too',
      clicked.code === 'not_found', clicked);
    check('PND-164 and the page reported no error', pageErrors.length === 0, pageErrors);
    await page.close();
  }

  /* The same page against the runtime with the escaper neutralised. */
  {
    const { page } = await openPage(browser, MUT_SEL);
    const miss = await page.evaluate(() => {
      const out = {};
      try { window.NAC.edit_field('nope"missing'); out.threw = null; }
      catch (e) {
        out.threw = (e && e.name) || 'Error';
        out.code = (e && e.code) || null;
        out.message = String((e && e.message) || e).slice(0, 200);
      }
      return out;
    });
    red('PND-164 unescaped, a quoted id raises the selector engine error (this is the defect)',
      /not a valid selector/i.test(String(miss.message || '')) && miss.code !== 'not_found',
      miss);

    const comma = await page.evaluate((cid) => {
      const out = {};
      try { window.NAC.edit_field(cid); out.threw = null; }
      catch (e) { out.threw = (e && e.name) || 'Error'; out.code = (e && e.code) || null; }
      const ta = document.querySelector('[data-nac-id="nac_editor.textarea"]');
      out.openedOn = ta ? ta.value : null;
      return out;
    }, COMMA_ID);
    red('PND-164 unescaped, the comma resolves an element nobody asked for',
      comma.openedOn === 'safe' || comma.openedOn === 'danger', comma);
    await page.close();
  }
} finally {
  await browser.close();
}

console.log('');
if (failures === 0) {
  console.log('INJECTION SURFACES PASS -- the editor title is text, ids are escaped, '
    + 'and both defects come back when their fix is reverted');
  process.exit(0);
}
console.error('INJECTION SURFACES FAIL -- ' + failures + ' assertion(s)');
process.exit(1);
