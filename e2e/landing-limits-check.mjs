/*
 * landing-limits-check.mjs -- regression lock for the public limits section
 * of the landing page (D-04 / N-09, owner-approved 2026-10-26).
 *
 * It asserts, in a real browser:
 *   1. index.html loads with zero console errors.
 *   2. the limits section is present in the DOM.
 *   3. the owner-approved checkbox greps hold on the SERVED html:
 *      "does not cover" > 0 (block item 3) and "urazuke" > 0 (item 4).
 *   4. every data-nac-id painted inside the limits section is also DECLARED
 *      in the registered manifest (producer/consumer symmetry, SQ 14).
 *      N-31 is the same gap for the rest of the page and is tracked apart;
 *      this gate only refuses a REGRESSION inside the new section.
 *   5. the three licenses / three natures paragraph names both licenses.
 *
 * ASCII-only. Run: node e2e/landing-limits-check.mjs
 *
 * It serves the repository itself over an ephemeral local server, the same way
 * scripts/test-integrity-load.mjs does, so it needs nothing running. Point it
 * at the real site to verify the SERVER instead of the repository:
 *   node e2e/landing-limits-check.mjs --base https://yujin.app/nac-spec/
 *   N0_BASE=https://yujin.app/nac-spec node e2e/landing-limits-check.mjs
 * That is the form that turns items 3 and 4 of the owner verification block
 * green, because that block measures the server and not this tree.
 *
 * The --base flag exists because the env-var form is not portable: on Windows
 * cmd.exe `set N0_BASE=... && node ...` does not reach the process, and the
 * gate then falls back to its local server and reports GREEN about the
 * repository while the operator believes it measured the site. A receipt that
 * names the wrong subject is worse than no receipt, so the base is now also
 * an argument that every shell passes the same way.
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../node_modules/playwright/index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

let server = null;
const baseFlag = (() => {
  const i = process.argv.indexOf('--base');
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  const inline = process.argv.find((a) => a.startsWith('--base='));
  return inline ? inline.slice('--base='.length) : null;
})();
let BASE = baseFlag || process.env.N0_BASE || null;
if (!BASE) {
  server = createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    let file = join(ROOT, urlPath);
    if (urlPath.endsWith('/')) file = join(file, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + server.address().port;
}
console.log('base: ' + BASE + (server ? ' (served from this repository)' : ' (external)'));

const EXPECTED_IDS = [
  'nac_landing.section.limits',
  'nac_landing.limit.canvas',
  'nac_landing.limit.shadow',
  'nac_landing.limit.cross_origin',
  'nac_landing.limit.native',
  'nac_landing.limit.permissions',
  'nac_landing.limit.schema',
  'nac_landing.limit.stability',
  'nac_landing.limit.correctness',
  /* D-25, 2026-11-25: the two surfaces the owner sent out of scope by
     their own name, the three that enter through the extension contract,
     and the measured comparison against pixel agents. The reparto itself
     is checked statically by scripts/check-surface-doors.mjs; what this
     gate adds is that a BROWSER really paints them and the manifest
     really declares them, in two locales. */
  'nac_landing.limit.pdf',
  'nac_landing.limit.xr',
  'nac_landing.surface.grid',
  'nac_landing.surface.map',
  'nac_landing.surface.player',
  /* D-26, same day: the fourth surface -- a voice line with no document
     at all -- and the link to the normative section that answers it. */
  'nac_landing.surface.voice',
  'nac_landing.surface.spec',
  'nac_landing.surface.spec19',
  'nac_landing.compare.screenshot',
  'nac_landing.compare.data',
  'nac_landing.limits.license_nac3',
  'nac_landing.limits.urazuke',
  'nac_landing.limits.forge',
  'nac_landing.limits.governance'
];

const failures = [];
function check(name, ok, detail) {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? ' -- ' + detail : ''));
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
}

const browser = await chromium.launch();
/* The locale is PINNED, and that is not a detail.
   The landing now ships ten catalogues and i18n.js rewrites the page from the
   one that matches the reader's browser -- English included. So the rendered
   text this gate asserts on is whatever language the MACHINE running it
   happens to be in: on the maintainer's Windows the page came up in Spanish
   and the English-prose checks below went red over a page that was perfectly
   correct. A gate whose verdict depends on the operator's system locale
   measures the operator, not the page. The second pass further down covers
   the other half: that the ids do not depend on the locale at all. */
const page = await browser.newPage({ locale: 'en-US' });
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

const url = BASE + '/index.html';
const resp = await page.goto(url, { waitUntil: 'load' });
check('index.html responds 200', resp && resp.status() === 200, resp ? String(resp.status()) : 'no response');

/* The manifest registers after the runtime boots; wait for the registry. */
await page.waitForFunction(
  () => window.NAC && typeof window.NAC.manifest === 'function' &&
        window.NAC.manifest('nac_landing') !== null,
  null,
  { timeout: 10000 }
).catch(() => {});

const html = await page.content();
/* The owner's block measures a curl piped into grep -c, which an HTML
   comment or a manifest label would satisfy on its own. So assert on what a
   READER sees -- the rendered text of the section -- and keep the raw
   grep only as the weaker mirror of the owner's own command. */
const rendered = await page.evaluate(() => {
  const sec = document.querySelector('[data-nac-id="nac_landing.section.limits"]');
  return sec ? sec.innerText : '';
});
check('block item 3: "does not cover" is VISIBLE text in the section',
  /does not cover/i.test(rendered));
check('block item 4: "urazuke" is VISIBLE text in the section',
  /urazuke/i.test(rendered));
check('block item 3+4 also hold on the raw html (owner command mirror)',
  /does not cover/i.test(html) && /urazuke/i.test(html));

const SECTION_SELECTOR =
  '[data-nac-id^="nac_landing.limit"], [data-nac-id^="nac_landing.surface"], [data-nac-id^="nac_landing.compare"]';
const sectionPainted = await page.$$eval(SECTION_SELECTOR, (els) =>
  els.map((e) => e.getAttribute('data-nac-id')));
check('limits section painted in the DOM', sectionPainted.length >= 20,
  sectionPainted.length + ' elements with a limit / surface / compare id');

const declared = await page.evaluate(() => {
  const m = window.NAC.manifest('nac_landing');
  return m ? (m.elements || []).map((e) => e.id) : [];
});
check('manifest registered', declared.length > 0, declared.length + ' declared elements');

const missing = EXPECTED_IDS.filter((id) => !declared.includes(id));
check('every limits id is declared in the manifest', missing.length === 0,
  missing.length ? 'undeclared: ' + missing.join(', ') : EXPECTED_IDS.length + ' ids declared');

const paintedMissing = EXPECTED_IDS
  .filter((id) => id !== 'nac_landing.section.limits')
  .filter((id) => !sectionPainted.includes(id));
check('every declared limits id is painted', paintedMissing.length === 0,
  paintedMissing.length ? 'not in the DOM: ' + paintedMissing.join(', ') : 'all painted');

/* D-25: the point of the reparto is that an evaluator arriving with
   their own surface FINDS AN ANSWER -- in the covered list or in the
   limits -- by searching the word they would actually use. So the words
   are asserted on the rendered text, in English here and in Spanish in
   the second locale pass below. A card that stopped saying "PDF" would
   still paint its id and would still be useless to the person looking
   for it. */
const READER_WORDS_EN = [
  ['virtualised grid', /virtualised grid/i],
  ['row 4000', /row 4000/i],
  ['map', /map canvas/i],
  ['video and audio', /video and audio/i],
  ['PDF', /PDF/],
  ['XR and 3D', /XR and 3D/i],
  ['pixels / screenshot agents', /look at pixels|screenshot/i],
  /* D-26: a reader who arrives with a voice line and no page at all. */
  ['voice-only', /voice-only/i],
  ['no page', /with no page|no page, no node/i],
];
for (const [word, re] of READER_WORDS_EN) {
  check('a reader searching "' + word + '" finds an answer in the section', re.test(rendered));
}

check('both licenses are named together',
  /Apache-2\.0/.test(html) && /Creative Commons BY-SA 4\.0/.test(html));

/* N-15: the link back to Urazuke also lives in the footer, where the finding
   asked for it, and it is declared like every other footer link. */
const footer = await page.evaluate(() => {
  const a = document.querySelector('[data-nac-id="nac_landing.footer.urazuke"]');
  const m = window.NAC.manifest('nac_landing');
  const ids = m ? (m.elements || []).map((e) => e.id) : [];
  return {
    painted: !!a,
    href: a ? a.getAttribute('href') : null,
    declared: ids.includes('nac_landing.footer.urazuke')
  };
});
check('N-15: footer links back to Urazuke', footer.painted && /urazuke/i.test(footer.href || ''),
  footer.href || 'no link');
check('N-15: the footer link is declared in the manifest', footer.declared);

check('zero console errors on load', consoleErrors.length === 0,
  consoleErrors.slice(0, 3).join(' | '));

/* A second reader, in another language. The ids are the contract and the prose
   is the translation: a limit must stay addressable by the same name whatever
   the reader's locale, and the section must still say something. This is the
   case that would catch a catalogue carrying the markup -- and therefore the
   ids -- inside a translated value, which is how a declared element can go
   missing in one language only. */
{
  const es = await browser.newPage({ locale: 'es-ES' });
  const errs = [];
  es.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  es.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await es.goto(url, { waitUntil: 'load' });
  await es.waitForFunction(
    () => window.NAC && typeof window.NAC.manifest === 'function' &&
          window.NAC.manifest('nac_landing') !== null,
    null, { timeout: 10000 }
  ).catch(() => {});
  /* give the switcher its fetch */
  await es.waitForFunction(() => document.documentElement.lang === 'es', null, { timeout: 5000 })
    .catch(() => {});
  const other = await es.evaluate(() => {
    const sec = document.querySelector('[data-nac-id="nac_landing.section.limits"]');
    return {
      lang: document.documentElement.lang,
      text: sec ? sec.innerText.trim().length : 0,
      painted: [...document.querySelectorAll(
        '[data-nac-id^="nac_landing.limit"], [data-nac-id^="nac_landing.surface"], [data-nac-id^="nac_landing.compare"]')]
        .map((e) => e.getAttribute('data-nac-id')),
      urazuke: sec ? /urazuke/i.test(sec.innerText) : false,
    };
  });
  check('another locale renders the section', other.lang === 'es' && other.text > 200,
    'lang=' + other.lang + ' rendered ' + other.text + ' chars');
  const lost = EXPECTED_IDS
    .filter((id) => id !== 'nac_landing.section.limits')
    .filter((id) => !other.painted.includes(id));
  check('every limits id survives a change of locale', lost.length === 0,
    lost.length ? 'missing in es: ' + lost.join(', ') : other.painted.length + ' ids painted in es');
  const renderedEs = await es.evaluate(() => {
    const sec = document.querySelector('[data-nac-id="nac_landing.section.limits"]');
    return sec ? sec.innerText : '';
  });
  const READER_WORDS_ES = [
    ['grilla', /grilla/i],
    ['mapa', /mapa/i],
    ['video', /video/i],
    ['PDF', /PDF/],
    ['XR', /XR/],
    ['pixeles', /p.xel/i],
    ['solo voz', /s.lo voz/i],
  ];
  for (const [word, re] of READER_WORDS_ES) {
    check('a Spanish reader searching "' + word + '" finds an answer', re.test(renderedEs));
  }

  check('block item 4 holds in the other locale too', other.urazuke);
  check('zero console errors in the other locale', errs.length === 0, errs.slice(0, 3).join(' | '));
  await es.close();
}

await browser.close();
if (server) server.close();

console.log('');
if (failures.length) {
  console.log('RED -- ' + failures.length + ' failing check(s)');
  process.exit(1);
}
console.log('GREEN -- limits section is published, declared and addressable');
