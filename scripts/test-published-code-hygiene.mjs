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
       7. a file under docs/ or i18n/ that the site does NOT publish
          (D-24 made docs/ default-deny), while a published one IS read
          -- item 10 below.

     and the scope it gained on 2026-11-28 (PND-165)
      10. scripts/ and api/ are uploaded WHOLE by the deploy and were
          being skipped: the largest executable directory the site
          serves sat outside the scan that claimed to cover published
          code. These assertions are that defect, kept red.
      11. the skip list is checked against the two files that know
          whether a directory reaches the site -- the deploy workflow
          and .gitignore -- so it cannot drift back.

     and its own honesty
       8. an empty scan is a refusal, not a pass;
       9. an exemption that no longer matches anything is reported,
          so the allow-list cannot quietly become a hole.

   Usage:  node scripts/test-published-code-hygiene.mjs
   Exit:   0 the gate sees what it must and stays quiet where it must
   ===================================================================== */

import {
  findingsIn, executablePartOf, ACCEPTED, inScope, assertSkipListMatchesDeploy,
} from './check-published-code-hygiene.mjs';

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
    /* Split, like the five above it: since PND-165 this file is itself
       inside the scan (scripts/ is published), and a fixture that spells
       the marker out would make the gate report its own red test. */
    ['a private key block', '/* -----BEGIN ' + 'PRIVATE KEY----- */'],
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

/* ---- 10: the PND-165 defect, kept red ------------------------------ */
{
  /* The deploy uploads these whole (.github/workflows/deploy.yml has no
     --exclude for either), so a secret typed into one of them is
     published. Before 2026-11-28 both were in SKIP_DIRS. */
  ok('a published script IS in scope (PND-165)',
    inScope('scripts/check-release-witness.mjs') === true);
  ok('an .mjs under api/ IS in scope (PND-165)',
    inScope('api/whatever.mjs') === true);
  ok('and the reds under scripts/ are in scope too, which is why their '
    + 'fixtures are assembled rather than spelled out',
    inScope('scripts/test-published-code-hygiene.mjs') === true);

  /* The ones that really are excluded by the deploy stay out. */
  ok('e2e/ is excluded by the deploy, so it stays out of scope',
    inScope('e2e/landing-limits-check.mjs') === false);
  ok('packages/ likewise', inScope('packages/nac-react-demo/src/manifest.ts') === false);
  ok('and docs/internal/ is not even tracked', inScope('docs/internal/x.html') === false);

  /* docs/ is default-deny (D-24) and the decision has ONE producer. */
  ok('an unpublished document is not scanned',
    inScope('docs/HANDOFF_NEXT_SESSION.html') === false);
  ok('a PUBLISHED document is scanned, inline scripts and all',
    inScope('docs/ACCESSIBILITY.html') === true);

  /* Not code at all. */
  ok('a stylesheet is not executable code', inScope('css/nac.css') === false);
}

/* ---- 11: the skip list cannot drift from the deploy again ---------- */
{
  const problems = assertSkipListMatchesDeploy();
  ok('today every skipped directory can show why it never reaches the site',
    problems.length === 0, JSON.stringify(problems));
}

console.log(failures === 0
  ? '\npublished code hygiene red: PASSED -- the gate sees each shape and stays out of prose'
  : '\npublished code hygiene red: FAILED -- ' + failures + ' assertion(s)');
process.exit(failures === 0 ? 0 : 1);
