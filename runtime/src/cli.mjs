#!/usr/bin/env node
/* =====================================================================
   NAC CLI v__NAC_CLI_VERSION__ -- the entry point.

   Two modes, and they do not pretend to be each other:

     URL        loads the page in a real browser, asks the runtime what
                it registered, and REPORTS A CONFORMANCE LEVEL against
                the identifiers published in levels.json. Needs
                Playwright, which is optional and resolved at call
                time. Add --drive to let it click, which is what
                decides the two behavioural requirements of level 1.

     directory  static lint of HTML/PHP files for data-nac-id /
                data-nac-role coherence. It CANNOT decide a level --
                not one requirement of section 8 is decidable from
                files on disk -- and it says so instead of printing a
                number nobody measured.

   Audit N-18: before 2.5.0 the URL mode aborted with exit 2 and no
   mode ever printed a level, while SPEC.md section 8 promised this
   command "reports the highest level a page reaches".

   The version in the banner is substituted by runtime/build.mjs from
   the authoritative constant in js/nac.js. Do not type it here: that
   is audit N-17, and scripts/check-version-coherence.mjs refuses it.

   ASCII only.
   ===================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { staticLint, manifestInventory } from './cli-lint.mjs';

const VERSION = '__NAC_CLI_VERSION__';
const SPEC_VERSION = '__NAC_SPEC_VERSION__';

const args = process.argv.slice(2);
const cmd = args[0];

function flag(name) {
  return args.indexOf('--' + name) >= 0;
}
function opt(name, dflt) {
  const hit = args.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.slice(name.length + 3) : dflt;
}

function showHelp() {
  console.log('NAC CLI v' + VERSION);
  console.log('');
  console.log('Usage:');
  console.log('  nac validate <url> [options]      load the page and report a conformance level');
  console.log('  nac validate <dir> [options]      static lint of files (cannot decide a level)');
  console.log('  nac plugins <dir> [--json]        list the plugins, ids and roles the files declare');
  console.log('  nac --version');
  console.log('  nac --help');
  console.log('');
  console.log('Options:');
  console.log('  --severity=error|warn|info  lowest severity that fails the exit code (default error)');
  console.log('  --drive                     CLICK the advertised controls. Decides the two');
  console.log('                              behavioural requirements of level 1. NOT read-only:');
  console.log('                              never point it at a production page you care about.');
  console.log('  --drive-roles=a,b | all     which roles to click (default action)');
  console.log('  --drive-limit=N             click at most N ids (default 0 = all)');
  console.log('  --timeout=MS                page load / settle budget (default 30000)');
  console.log('  --json                      emit the whole report as JSON instead of prose');
  console.log('                              (both modes of validate, and plugins)');
  console.log('');
  console.log('URL mode needs Playwright, which is NOT a dependency of this package:');
  console.log('  npm i -D playwright && npx playwright install chromium');
}

function showVersion() {
  console.log('@nac3/runtime CLI ' + VERSION + ' (Native Agent Contract v' + SPEC_VERSION + ')');
}

if (!cmd || cmd === '--help' || cmd === '-h') { showHelp(); process.exit(0); }
if (cmd === '--version' || cmd === '-v') { showVersion(); process.exit(0); }

const COMMANDS = ['validate', 'plugins'];
if (COMMANDS.indexOf(cmd) < 0) {
  console.error('error: unknown command: ' + cmd);
  showHelp();
  process.exit(2);
}

const target = args[1];
if (!target || target.startsWith('--')) {
  console.error('error: ' + cmd + ' requires a URL or directory argument');
  process.exit(2);
}

const sevRank = { info: 0, warn: 1, error: 2 };
const minSev = opt('severity', 'error');
if (!(minSev in sevRank)) {
  console.error('error: --severity must be one of error, warn, info (got "' + minSev + '")');
  process.exit(2);
}

/* ---- URL mode ------------------------------------------------------- */

function verdictTag(v) {
  if (v === 'pass') return 'PASS';
  if (v === 'fail') return 'FAIL';
  return 'UNVERIFIED';
}

async function runUrl(url) {
  const mod = await import('./cli-url.mjs');
  let report;
  try {
    report = await mod.validateUrl(url, {
      drive: flag('drive'),
      driveRoles: opt('drive-roles', 'action').split(',').map((s) => s.trim()).filter(Boolean),
      driveLimit: Number(opt('drive-limit', '0')) || 0,
      timeoutMs: Number(opt('timeout', '30000')) || 30000,
      onProgress: (m) => { if (!flag('json')) console.error('  ... ' + m); },
    });
  } catch (e) {
    if (e instanceof mod.PlaywrightMissing) {
      console.error('error: URL mode needs a Playwright chromium launcher and none resolved.');
      for (const t of (e.tried || [])) console.error('  tried ' + t);
      console.error('');
      console.error('Playwright is deliberately NOT a dependency of @nac3/runtime: a runtime that');
      console.error('pulled a browser into every install would charge every adopter for a tool most');
      console.error('of them never run. Install it where you need it:');
      console.error('  npm i -D playwright');
      console.error('  npx playwright install chromium');
      console.error('');
      console.error('Static lint of a directory needs nothing and works now:  nac validate <dir>');
      process.exit(3);
    }
    console.error('error: ' + ((e && e.message) || e));
    process.exit(2);
  }

  if (flag('json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printUrlReport(report);
  }

  if (!report.nac) process.exit(1);
  /* What the exit code means, stated once so nobody has to infer it:
     a page AT level N necessarily fails something at level N+1 -- that
     is what "level N" means. So a failing requirement above the level
     reported is the expected shape of a pass, not an error. Exit 1 is
     for a page that reaches no level at all, for a requirement failing
     at or below the level claimed, and for findings at or above the
     severity threshold the caller asked about. */
  const level = report.report.level;
  const failing = report.findings.filter(
    (f) => (sevRank[f.severity] === undefined ? 2 : sevRank[f.severity]) >= sevRank[minSev]);
  const failedAtOrBelow = report.verdicts.filter(
    (v) => v.verdict === 'fail' && level !== null && v.level <= level);
  process.exit(level === null || failing.length > 0 || failedAtOrBelow.length > 0 ? 1 : 0);
}

function printUrlReport(r) {
  console.log('');
  console.log('NAC3 validation -- ' + r.url);
  if (!r.nac) {
    console.log('  ' + r.error);
    if (r.console_errors.length) {
      console.log('  console errors: ' + r.console_errors.length);
      for (const c of r.console_errors.slice(0, 5)) console.log('    ' + c);
    }
    return;
  }
  console.log('  runtime on the page   ' + r.runtime_version + '  (spec v' + r.spec_version + ')');
  console.log('  validator             ' + r.validator_version + '  (spec v' + r.validator_spec_version + ')');
  /* A tier is not a level, and the only way a reader stops conflating
     them is to see them labelled differently in the same breath
     (audit N-29). */
  console.log('  conformance_tier      ' + r.conformance_tier + '   [tier != level: the tier is what the RUNTIME implements]');
  console.log('  manifests registered  ' + r.plugin_count
    + ' | ids declared ' + r.declared_ids + ' | ids in the DOM ' + r.dom_ids);
  if (r.console_errors.length) {
    console.log('  console errors        ' + r.console_errors.length + ' (first: ' + r.console_errors[0] + ')');
  }

  if (r.warnings && r.warnings.length) {
    console.log('');
    for (const w of r.warnings) {
      console.log('WARNING: ' + w);
    }
  }

  console.log('');
  console.log('Requirements (SPEC.md section 8, as published in levels.json)');
  let lastLevel = null;
  for (const v of r.verdicts) {
    if (v.level !== lastLevel) {
      lastLevel = v.level;
      console.log('  -- nac3-conformance-level-' + v.level + ' --');
    }
    console.log('  [' + verdictTag(v.verdict).padEnd(10) + '] ' + v.requirement_id
      + (v.machine_checkable ? '' : ' (human)'));
    console.log('               ' + v.text);
    console.log('               ' + v.detail);
  }

  console.log('');
  const rep = r.report;
  if (rep.level === null) {
    console.log('Conformance level: NONE ASSERTED');
    if (rep.blocked_by.length) {
      console.log('  measured and failing: ' + rep.blocked_by.join(', '));
    }
    if (rep.blocked_by_unverified.length) {
      console.log('  not measured: ' + rep.blocked_by_unverified.join(', ')
        + (r.drive ? '' : '  (add --drive to decide the behavioural ones)'));
    }
  } else {
    console.log('Conformance level: ' + rep.level_id);
    console.log('  display name: ' + rep.display_name
      + '  (pre-2.5.0 alias: ' + rep.legacy_display_name + ')');
    console.log('  asserted on ' + rep.decided + ' of ' + rep.total + ' requirements at this level');
    if (rep.undecided.length) {
      console.log('  NOT decided by this tool: ' + rep.undecided.join(', '));
    }
    console.log('  This is a MEASUREMENT, not a certification. ' + rep.undecided.length
      + ' requirement(s) at this level were not decided by any tool.');
  }
  if (!r.drive) {
    console.log('');
    console.log('  Read-only run: nothing on the page was clicked. The two behavioural');
    console.log('  requirements of level 1 stay unverified until you add --drive.');
  } else {
    console.log('');
    console.log('  Driven run: ' + r.drive_results.length + ' id(s) clicked.');
  }
}

/* ---- directory mode ------------------------------------------------- */

function runDir(dir) {
  if (!fs.existsSync(dir)) { console.error('error: not found: ' + dir); process.exit(2); }
  const findings = staticLint(dir);
  const min = sevRank[minSev];
  const failing = findings.filter((f) => (sevRank[f.severity] ?? 2) >= min);

  /* --json, in THIS mode too (TF-B03 / H-11).

     The option is declared in the general `Options:` block of the
     help, which covers both modes, and it was only ever read inside
     runUrl. So a consumer who followed the help and piped
     `nac validate ./src --json` into jq got prose, and learned about
     it from a parse error inside their own tool instead of from the
     CLI -- which is the worst place for a contract to break, because
     the error arrives wearing somebody else name.

     Same envelope shape as URL mode, plus a `mode` field so a reader
     can tell the two reports apart, and `level: null` because a
     static lint cannot decide one -- stated as DATA here, not only in
     the prose below. */
  if (flag('json')) {
    console.log(JSON.stringify({
      mode: 'dir',
      target: dir,
      cli_version: VERSION,
      spec_version: SPEC_VERSION,
      severity_threshold: minSev,
      total: findings.length,
      failing: failing.length,
      findings: findings,
      level: null,
      level_undecidable_because:
        'a static lint reads files; every requirement of SPEC.md section 8 is about what the runtime registered and what the page does',
    }, null, 2));
    process.exit(failing.length > 0 ? 1 : 0);
  }

  for (const f of findings) {
    console.log('[' + f.severity.toUpperCase() + ']', f.code, '--', f.message, f.file ? '(' + f.file + ')' : '');
  }
  console.log('');
  console.log('Total findings:', findings.length, '|', 'Failing at severity >=', minSev + ':', failing.length);
  console.log('');
  /* Saying this out loud is the point. The old CLI printed a finding
     count and stopped, and a reader could reasonably take a clean lint
     for a conformance result. Not one requirement of section 8 is
     decidable from files on disk: three of the eleven need the page
     driven, and the rest need the runtime's own view of what it
     registered. */
  console.log('Conformance level: NOT DECIDABLE IN THIS MODE');
  console.log('  A static lint reads files; every requirement of SPEC.md section 8 is about');
  console.log('  what the RUNTIME registered and what the page DOES. Point this at a URL to');
  console.log('  get a level:   nac validate <url> --drive');
  process.exit(failing.length > 0 ? 1 : 0);
}

/* ---- plugins: enumerate what the protocol made discoverable --------- */

/* TF-B09 / H-11. The CLI had exactly one subcommand, so anything but
   `validate` exited 2 -- and a protocol whose whole argument is that a
   UI becomes DISCOVERABLE shipped no way to ask a tree what it
   declares. Half the work already existed: the lint extracts the
   plugin, the id and the role of every manifest element, and that is
   what its four manifest rules read.

   Read-only: no browser, no network. It lints nothing and says nothing
   about conformance. It answers "what is in here". */
function runPlugins(dir) {
  if (!fs.existsSync(dir)) { console.error('error: not found: ' + dir); process.exit(2); }
  const entries = manifestInventory(dir);

  const byPlugin = new Map();
  for (const e of entries) {
    if (!byPlugin.has(e.plugin)) byPlugin.set(e.plugin, []);
    byPlugin.get(e.plugin).push(e);
  }
  const sorted = [...byPlugin].sort((a, b) => a[0].localeCompare(b[0]));

  if (flag('json')) {
    console.log(JSON.stringify({
      mode: 'plugins',
      target: dir,
      cli_version: VERSION,
      spec_version: SPEC_VERSION,
      plugin_count: byPlugin.size,
      element_count: entries.length,
      plugins: sorted.map(([plugin, els]) => ({
        plugin,
        files: [...new Set(els.map((e) => e.file))].sort(),
        element_count: els.length,
        roles: [...new Set(els.map((e) => e.role))].sort(),
        elements: els.slice().sort((a, b) => a.id.localeCompare(b.id))
          .map((e) => ({ id: e.id, role: e.role, file: e.file })),
      })),
    }, null, 2));
    process.exit(0);
  }

  if (byPlugin.size === 0) {
    console.log('No NAC.register call was found under ' + dir + '.');
    console.log('');
    console.log('That is a fact about the tree, not an error: a page can be marked up with');
    console.log('data-nac-* attributes and never register a manifest. `nac validate` reads');
    console.log('the attributes; this command reads the manifests.');
    process.exit(0);
  }

  for (const [plugin, els] of sorted) {
    console.log(plugin + '   (' + els.length + ' element' + (els.length === 1 ? '' : 's') + ')');
    const width = Math.max.apply(null, els.map((e) => e.id.length));
    for (const e of els.slice().sort((a, b) => a.id.localeCompare(b.id))) {
      console.log('  ' + e.id.padEnd(width) + '  ' + e.role);
    }
    console.log('');
  }
  console.log(byPlugin.size + ' plugin' + (byPlugin.size === 1 ? '' : 's') + ', '
    + entries.length + ' element' + (entries.length === 1 ? '' : 's') + '.');
  process.exit(0);
}

/* ---- dispatch ------------------------------------------------------- */

const IS_URL = /^https?:\/\//.test(target);

if (cmd === 'plugins') {
  if (IS_URL) {
    console.error('error: plugins reads files; point it at a directory, not a URL');
    console.error('       (what a LIVE page registered is NAC.plugins() in the browser)');
    process.exit(2);
  }
  runPlugins(path.resolve(target));
} else if (IS_URL) {
  runUrl(target);
} else {
  runDir(path.resolve(target));
}
