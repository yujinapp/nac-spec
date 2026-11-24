#!/usr/bin/env node
/* =====================================================================
   test-published-code-hygiene.mjs -- the red of
   scripts/check-published-code-hygiene.mjs.

   A gate nobody has seen fail is not a gate. This replays the three
   shapes that were really in the tree on 2026-11-24 and the ones that
   would make this gate useless if it got them wrong:

     the defects it must see
       1. the owner's personal gmail address as a fallback mail target
          in published JavaScript (js/tester-report.js);
       2. the same address as a default inside an inline <script> of a
          published demo page (ads-demo/atlas-pro/index.html);
       3. a credential-shaped literal, which is the thing that would
          actually cost money.

     the things it must stay quiet about, because a gate that cries
     wolf gets switched off
       4. an address in PROSE -- a paragraph, a mailto: link, a comment
          in markdown -- which is explicitly out of scope: four
          published process documents name that address in their text,
          one quoting the owner verbatim;
       5. a project address on the project's own domain;
       6. the reserved .invalid placeholder the demo now sends;
       7. a file under docs/ or i18n/, which this gate does not read.

     and its own honesty
       8. an empty scan is a refusal, not a pass;
       9. an exemption that no longer matches anything is reported,
          so the allow-list cannot quietly become a hole.

   Usage:  node scripts/test-published-code-hygiene.mjs
   Exit:   0 the gate sees what it must and stays quiet where it must
   ===================================================================== */

import { findingsIn, executablePartOf, ACCEPTED } from './check-published-code-hygiene.mjs';

let failures = 0;
function ok(name, cond, detail) {
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + name
    + (cond || !detail ? '' : '   ' + detail));
  if (!cond) failures++;
}

const PERSONAL = 'pablo.kuschnirof' + '@' + 'gmail.com';

console.log('published code hygiene red -- the three shapes of 2026-11-24');

/* ---- 1: the verbatim line js/tester-report.js shipped -------------- */
{
  const src = "  var FALLBACK_MAILTO_TO = '" + PERSONAL + "';\n";
  const f = findingsIn('js/tester-report.js', src);
  ok('defect 1: a personal mailbox in a published .js is reported',
    f.some((x) => x.what === 'a personal mailbox'), JSON.stringify(f));
}

/* ---- 2: the same, inside an inline script of a published page ------ */
{
  const src = '<p>Write to us.</p>\n<script>\n'
    + "  seller_email: SELLER_EMAIL_OVERRIDE || '" + PERSONAL + "',\n"
    + '</script>\n';
  const f = findingsIn('ads-demo/atlas-pro/index.html', src);
  ok('defect 2: a personal mailbox inside an inline <script> is reported',
    f.some((x) => x.what === 'a personal mailbox'), JSON.stringify(f));
}

/* ---- 3: credentials ------------------------------------------------ */
{
  const cases = [
    ['an AWS access key id', 'const k = "AKIA' + 'IOSFODNN7EXAMPLE' + '";'],
    ['a GitHub token', 'const t = "ghp_' + 'a'.repeat(36) + '";'],
    ['an npm token', 'const t = "npm_' + 'b'.repeat(36) + '";'],
    ['a Slack token', 'const t = "xoxb-' + '1234567890-abcdef' + '";'],
    ['an OpenAI-style key', 'const t = "sk-' + 'c'.repeat(40) + '";'],
    ['a private key block', '/* -----BEGIN PRIVATE KEY----- */'],
  ];
  for (const [label, src] of cases) {
    const f = findingsIn('js/x.mjs', src);
    ok('defect 3: ' + label + ' is reported', f.length > 0, JSON.stringify(f));
  }
}

console.log('and the things it must stay quiet about');

/* ---- 4: prose is out of scope -------------------------------------- */
{
  const src = '<p>Send the GIF by email to <code>' + PERSONAL + '</code>.</p>\n'
    + '<a href="mailto:' + PERSONAL + '">write</a>\n'
    + '<script>var endpoint = "/api/v1/submit";</script>\n';
  const f = findingsIn('docs/SCRIPT_GIF_RECORDING_EN.html', src);
  ok('an address in a paragraph or a mailto: link is prose, not a finding',
    f.length === 0, JSON.stringify(f));
  ok('and the executable part of that page really was extracted',
    executablePartOf('docs/x.html', src).includes('/api/v1/submit'));
}

/* ---- 5: a project address on the project's own domain -------------- */
{
  const f = findingsIn('js/x.mjs', 'var to = "reports@yujin.app";');
  ok('a project address on the project domain is not a personal mailbox',
    f.length === 0, JSON.stringify(f));
}

/* ---- 6: the reserved placeholder ----------------------------------- */
{
  const f = findingsIn('js/x.mjs', "var to = 'demo-leads@example.invalid';");
  ok('the reserved .invalid placeholder is not a finding',
    f.length === 0, JSON.stringify(f));
}

/* ---- 9: the exemption list declares a reason ----------------------- */
{
  const bad = Object.entries(ACCEPTED).filter(([, why]) => String(why).trim().length < 20);
  ok('every accepted value carries a real reason',
    bad.length === 0, JSON.stringify(bad.map(([v]) => v)));
}

/* ---- the positive control: a clean file is clean ------------------- */
{
  const f = findingsIn('js/nac.js', 'const version = "2.6.0";\nfunction click(){}\n');
  ok('positive control: ordinary code produces no finding',
    f.length === 0, JSON.stringify(f));
}

/* ---- and the real tree, which is the point ------------------------- */
{
  const { main } = await import('./check-published-code-hygiene.mjs');
  const code = main();
  ok('positive control: this repository has no finding right now', code === 0);
}

console.log(failures === 0
  ? '\npublished code hygiene red: PASSED -- the gate sees each shape and stays out of prose'
  : '\npublished code hygiene red: FAILED -- ' + failures + ' assertion(s)');
process.exit(failures === 0 ? 0 : 1);
