/**
 * battery-coverage.mjs -- refuse a test directory with a suite in it
 * that the battery does not run.
 *
 * WHY IT EXISTS. Measured 2026-11-24: test/ held 20 suites and the
 * `test` script named 15. The five it did not name --
 * stage1-audio, stage3-backend, stage4-calls, stage6-ack,
 * stage6b-longtail -- were 96 assertions that nothing executed, and
 * they were the only coverage in the project of half a dozen verbs.
 * Run by hand that day, four of them passed and one could not start at
 * all, which is the whole problem: nobody knew either way.
 *
 * The risk is not the missing coverage, it is the SHAPE of it. An
 * unnamed suite looks like dead code. Someone tidying up deletes it,
 * the battery stays green, and the verbs it covered have no witness
 * left. That is a one-way door, so the gate goes here rather than in
 * anyone's memory.
 *
 * It also checks the reverse: a suite the battery names that no longer
 * exists would make `npm test` die on a missing file halfway through,
 * with the suites behind it never running -- which is exactly how the
 * demos/ dependency used to take fourteen suites down with it.
 *
 * A suite can legitimately sit out, but it has to SAY SO here, in
 * writing, with a reason. The empty map below is the honest state
 * today: nothing is excluded.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const PKG_DIR   = path.resolve(__dirname, '..');

/* Suites deliberately left out of `npm test`, each with the reason it
   is out. A name in here is a decision on the record, not an
   oversight. Keep it empty if you can. */
const EXCLUDED = {
  // 'example.mjs': 'why this one does not belong in the battery',
};

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

const pkg = JSON.parse(fs.readFileSync(path.join(PKG_DIR, 'package.json'), 'utf8'));
const testScript = pkg.scripts && pkg.scripts.test ? pkg.scripts.test : '';

/* What the battery runs, read out of the script rather than assumed. */
const named = [...testScript.matchAll(/\.\/test\/([A-Za-z0-9._-]+\.mjs)/g)].map((m) => m[1]);
/* What is on disk. Directories (fixtures/) are not suites. */
const onDisk = fs.readdirSync(__dirname, { withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.mjs'))
  .map((e) => e.name)
  .sort();

console.log('battery coverage -- ' + onDisk.length + ' suite(s) on disk, '
  + named.length + ' named by `npm test`');

const orphans = onDisk.filter((f) => named.indexOf(f) < 0 && !(f in EXCLUDED));
check('every suite on disk is run by the battery or declared excluded',
  orphans.length === 0,
  'not run and not declared: ' + orphans.join(', '));

const ghosts = named.filter((f) => onDisk.indexOf(f) < 0);
check('every suite the battery names exists on disk',
  ghosts.length === 0,
  'named but missing: ' + ghosts.join(', '));

const dupes = named.filter((f, i) => named.indexOf(f) !== i);
check('no suite is run twice in the same battery',
  dupes.length === 0, dupes.join(', '));

/* Every suite also reachable on its own, which is how anyone debugs
   one: a battery you can only run whole is a battery people skip. */
const shortcutTargets = Object.entries(pkg.scripts || {})
  .filter(([k]) => k.startsWith('test:'))
  .map(([, v]) => {
    const m = /\.\/test\/([A-Za-z0-9._-]+\.mjs)/.exec(v);
    return m ? m[1] : null;
  })
  .filter(Boolean);
const noShortcut = named.filter((f) => shortcutTargets.indexOf(f) < 0);
check('every suite in the battery has its own npm shortcut',
  noShortcut.length === 0,
  'no test:<name> script for: ' + noShortcut.join(', '));

/* And the excluded map cannot name something that is gone, or the
   reason outlives the file it was about. */
const staleExclusions = Object.keys(EXCLUDED).filter((f) => onDisk.indexOf(f) < 0);
check('no exclusion names a suite that no longer exists',
  staleExclusions.length === 0, staleExclusions.join(', '));

for (const [f, why] of Object.entries(EXCLUDED)) {
  check('exclusion of ' + f + ' carries a real reason',
    typeof why === 'string' && why.trim().length >= 15, JSON.stringify(why));
}

console.log('');
if (failures === 0) console.log('BATTERY-COVERAGE PASS');
else console.error('BATTERY-COVERAGE FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
