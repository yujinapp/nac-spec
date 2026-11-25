#!/usr/bin/env node
/* =====================================================================
   page-ids-browser-parity.mjs -- measure, page by page, whether the
   text scanner of scripts/check-page-ids.mjs sees what a real browser
   PAINTS.

   WHY THIS EXISTS. check-page-ids.mjs reads the markup with a regex,
   because it has to run in CI where there is no browser (PND-049: the
   two browser gates do not run there). A regex over HTML is an
   approximation of a DOM, and on 2026-11-25 the approximation was
   wrong in both directions at once:

     * docs/MANUAL_NAC3_FEATURES.html scanned as 24 ids with three
       duplicates and PAINTS ZERO. Every one of them is an escaped code
       sample teaching the attribute. The page sat on the gate's
       exemption list for a defect it does not have.
     * demos/v24-04-snapshot-versioning/index.html scanned as 6 with two
       duplicates and paints 3: a querySelector string inside <script>
       looks exactly like an attribute to a regex.

   The scanner was corrected (it strips <pre>, <code>, <script>,
   <style>, <textarea> and comments first). THIS script is the half
   that keeps the correction honest, because the claim "the regex agrees
   with the DOM" is not something a unit test on a fixture can settle --
   only loading the page can.

   WHAT IT CHECKS, for every page in the tree that carries an id:
     1. no id the scanner counts is absent from the painted DOM
        (overcounting: prose read as markup)
     2. no duplicate the scanner reports is absent from the DOM
        (a false accusation, which is how an exemption list rots)
     3. no duplicate the DOM has is missed by the scanner
        (undercounting: the gate blind to a real ambiguity)
     4. the same three, for duplicated HTML anchor ids on headings

   Ids a page's own script ADDS after load are reported, not refused:
   the static gate cannot see them by construction, and the number
   belongs in the receipt rather than in a failure.

   This is a BROWSER gate. Like e2e/landing-limits-check.mjs it does not
   run in CI (PND-049) -- it runs before a release and when the scanner
   is touched.

   Usage:  node e2e/page-ids-browser-parity.mjs [--limit N] [--quiet]
   Exit:   0 the scanner and the browser agree everywhere
           1 they disagree on at least one page
   ===================================================================== */

import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { chromium } from '../node_modules/playwright/index.mjs';
import { pagesOf, scanPage } from '../scripts/check-page-ids.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MOUNT = '/nac-spec/';
const PORT = 8907;

const argv = process.argv.slice(2);
const LIMIT = argv.includes('--limit')
  ? Number(argv[argv.indexOf('--limit') + 1]) : Infinity;
const QUIET = argv.includes('--quiet');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.php': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith(MOUNT)) p = p.slice(MOUNT.length - 1);
  const abs = path.join(ROOT, p);
  if (!abs.startsWith(ROOT) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
    res.statusCode = 404; return res.end('not found');
  }
  res.setHeader('content-type', TYPES[path.extname(abs)] || 'application/octet-stream');
  res.end(fs.readFileSync(abs));
});

/* What the DOM says, read the way NAC.find() reads it. */
const READ_DOM = () => {
  const count = (list) => {
    const m = new Map();
    for (const x of list) m.set(x, (m.get(x) || 0) + 1);
    return [...m.entries()];
  };
  const ids = [...document.querySelectorAll('[data-nac-id]')]
    .map((e) => e.getAttribute('data-nac-id'));
  const anchors = [...document.querySelectorAll('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]')]
    .map((e) => e.getAttribute('id'));
  return { ids: count(ids), anchors: count(anchors), total: ids.length };
};

const pages = pagesOf(ROOT).filter((rel) => {
  if (!/\.html$/.test(rel)) return false;          /* .php needs a server */
  return scanPage(fs.readFileSync(path.join(ROOT, rel), 'utf8')).id_count > 0;
}).sort().slice(0, LIMIT === Infinity ? undefined : LIMIT);

await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch();
const page = await browser.newPage();

let failures = 0;
let dynamic = 0;
let checked = 0;
let painted = 0;

for (const rel of pages) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const scanned = scanPage(src);
  await page.goto('http://localhost:' + PORT + MOUNT + rel, { waitUntil: 'load' });
  const dom = await page.evaluate(READ_DOM);
  checked++;
  painted += dom.total;

  const domIds = new Map(dom.ids);
  const domAnchors = new Map(dom.anchors);
  const say = (what) => { failures++; console.log('FAIL  ' + rel + ': ' + what); };

  /* 1. Overcounting: ids the scanner read that the DOM never got. */
  if (scanned.id_count > dom.total) {
    say('scanner counts ' + scanned.id_count + ' ids, the DOM paints '
      + dom.total + ' -- the scanner is reading prose as markup');
  } else if (dom.total > scanned.id_count) {
    dynamic += dom.total - scanned.id_count;
    if (!QUIET) {
      console.log('note  ' + rel + ': the page adds '
        + (dom.total - scanned.id_count) + ' id(s) after load');
    }
  }

  /* 2 + 3. The duplicates, in both directions. */
  for (const [id, n] of scanned.duplicate_ids) {
    const inDom = domIds.get(id) || 0;
    if (inDom < 2) {
      say('scanner reports "' + id + '" x' + n + ' and the DOM has it x'
        + inDom + ' -- a false accusation');
    }
  }
  for (const [id, n] of dom.ids) {
    if (n < 2) continue;
    if (!scanned.duplicate_ids.some(([x]) => x === id)) {
      say('the DOM paints "' + id + '" on ' + n + ' elements and the scanner '
        + 'did not see it -- the gate is blind to a real ambiguity');
    }
  }

  /* 4. The same, for heading anchors. */
  for (const [id, n] of scanned.duplicate_anchors) {
    const inDom = domAnchors.get(id) || 0;
    if (inDom < 2) {
      say('scanner reports anchor "' + id + '" x' + n + ' and the DOM has x'
        + inDom);
    }
  }
  for (const [id, n] of dom.anchors) {
    if (n < 2) continue;
    if (!scanned.duplicate_anchors.some(([x]) => x === id)) {
      say('the DOM duplicates anchor "' + id + '" x' + n
        + ' and the scanner did not see it');
    }
  }
}

await browser.close();
server.close();

console.log('');
console.log('checked   ' + checked + ' page(s) in a real browser, '
  + painted + ' painted data-nac-id(s)');
console.log('dynamic   ' + dynamic + ' id(s) added after load (reported, not refused)');
if (failures) {
  console.error('');
  console.error('Browser parity FAILED: ' + failures + ' disagreement(s) between the');
  console.error('text scanner and the DOM. A gate that reads markup with a regex has');
  console.error('to be measured against the thing it approximates, or it accuses a');
  console.error('page that documents the protocol of violating it.');
  process.exit(1);
}
console.log('');
console.log('Browser parity PASSED: every ambiguity the scanner reports is in the DOM,');
console.log('and every ambiguity the DOM has is reported by the scanner.');
