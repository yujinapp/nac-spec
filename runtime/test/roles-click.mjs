/**
 * roles-click.mjs -- click() against ALL TWENTY canonical roles, one at
 * a time.
 *
 * WHY IT EXISTS. Two findings of the 2026-11-24 list meet here, and
 * they are the same finding seen from two ends.
 *
 * TF-A14 -- _CLICK_EVENT_FAMILY knew 11 of the 20 canonical roles of
 * SPEC.md section 1, and click() on anything else took
 * `|| _CLICK_EVENT_FAMILY['action']`: it waited for
 * nac:action:succeeded, heard nothing, timed out after five seconds
 * and reported that the WIDGET had not acked. An agent doing exactly
 * what the protocol tells it to do paid five seconds per control and
 * got a message blaming the page.
 *
 * TF-D09 -- 12 of the 20 roles had no coverage anywhere in the
 * battery. That is not a coincidence, it is the mechanism: the long
 * tail with no test is where a role goes missing from a map and
 * nobody hears.
 *
 * And it is not hypothetical. The comments on the map record the same
 * shape happening twice already -- v1.6.4 for `field`, v1.6.6 for
 * `sort-control` -- both found by a human watching a click hang. This
 * suite is what makes a third time impossible: it drives EVERY role,
 * and it reads the canonical list from SPEC.md rather than carrying a
 * copy, so a role added to the table and forgotten in the runtime
 * fails here.
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { loadRuntime, el, HEvent } from './lib/dom-harness.mjs';
import { setLiteral, objectKeys } from '../../scripts/runtime-literals.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

/* The canonical roles, READ from the normative table. A copy here
   would be the same defect this suite exists to catch, one level up. */
function canonicalRoles() {
  const spec = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
  const start = spec.indexOf('\n## 1. Roles');
  const end = spec.indexOf('\n## ', start + 1);
  const body = spec.slice(start, end < 0 ? spec.length : end);
  const out = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^\|\s*`([a-z][a-z0-9-]*)`\s*\|/);
    if (m && out.indexOf(m[1]) < 0) out.push(m[1]);
  }
  return out;
}

const ROLES = canonicalRoles();
check('SPEC.md section 1 still declares at least 20 canonical roles',
  ROLES.length >= 20, 'found ' + ROLES.length);

/* How each role is expected to behave when clicked. Derived from the
   runtime's own two declarations, not typed: the point is that the two
   together must cover every canonical role. */
/* Read through scripts/runtime-literals.mjs, the ONE producer
   (PND-174). This function used to carry its own two regexes, and
   neither stripped comments. The cost was measured on 2026-11-28:
   the 2.10.0 comment inside _CLICK_NO_EVENT_ROLES said "The eighth,
   'menu-item', is in the family map above because it is operated",
   the quoted word was read as a member, and this suite reported
   three FAILs -- including "no role is declared both ways --
   menu-item" -- on a tree where menu-item is in exactly one map. It
   was unstuck by deleting the quotes from a sentence, which left the
   defect in place. The same blindness in the contract builder
   published 95 members of a 78-member Set. */
function runtimeRoleSets() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'nac.js'), 'utf8');
  const raw = objectKeys(src, '_CLICK_EVENT_FAMILY', 'js/nac.js',
    /'([a-z][a-z0-9-]*)'\s*:\s*\[([^\]]*)\]/g, { floor: 10 });
  const family = {};
  for (const [role, list] of Object.entries(raw)) {
    family[role] = [...list.matchAll(/'([^']+)'/g)].map((x) => x[1]);
  }
  const none = setLiteral(src, '_CLICK_NO_EVENT_ROLES', 'js/nac.js', { floor: 20 });
  return { family, none };
}

const { family, none } = runtimeRoleSets();

/* ------------------------------------------------------------------
   1. THE INVARIANT. Every canonical role is accounted for, in exactly
      one of the two declarations. This is the assertion that makes a
      third v1.6.4 impossible: a role added to SPEC.md section 1 and
      forgotten in js/nac.js fails right here, by name.
   ------------------------------------------------------------------ */
{
  const declared = new Set([...Object.keys(family), ...none]);
  const missing = ROLES.filter((r) => !declared.has(r));
  check('every canonical role has a declared click behaviour',
    missing.length === 0,
    'not in _CLICK_EVENT_FAMILY nor in _CLICK_NO_EVENT_ROLES: ' + missing.join(', '));

  const both = ROLES.filter((r) => family[r] && none.indexOf(r) >= 0);
  check('no role is declared both ways',
    both.length === 0, both.join(', '));

  const invented = [...declared].filter((r) => ROLES.indexOf(r) < 0);
  check('the runtime declares no role the specification does not have',
    invented.length === 0, invented.join(', '));

  /* `button` specifically: SPEC.md section 1 says the runtime treats
     it as `action`. It used to get that by falling through the `||`,
     which is indistinguishable from a role nobody thought about --
     and is how the other eight hid behind it. */
  check('button is declared explicitly as the action family',
    family.button && family.button[0] === 'nac:action:succeeded',
    JSON.stringify(family.button));
}

/* ------------------------------------------------------------------
   2. EVERY ROLE WITH A FAMILY resolves on its own event, fast. One
      harness per role, so a role that resolves for the wrong reason
      cannot be masked by another.
   ------------------------------------------------------------------ */
async function driveRole(role, emitEvent, extraAttrs) {
  const attrs = Object.assign({ 'data-nac-id': 'probe.one', 'data-nac-role': role }, extraAttrs || {});
  const h = loadRuntime({
    tree: [el('article', { 'data-nac-id': 'probe', 'data-nac-role': 'plugin', 'data-nac-plugin': 'probe' },
      [el('button', attrs)])],
  });
  h.NAC.STRICT_VERSIONING = false;
  const target = h.byId('probe.one');
  if (emitEvent) {
    target.addEventListener('click', () => {
      h.document._fire(new HEvent(emitEvent, {
        detail: { nac_id: 'probe.one', plugin: 'probe', action_id: 'probe.one' },
      }), true);
    });
  }
  const started = Date.now();
  try {
    const res = await h.NAC.click('probe.one', { timeout: 600 });
    return { ok: true, res, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, error: e, ms: Date.now() - started };
  }
}

for (const role of ROLES) {
  if (!family[role]) continue;
  const successEvent = family[role][0];
  /* A field only takes the synthesised path for the clickable types;
     a text field needs the host to emit. Give it the shape the
     runtime documents. */
  const extra = role === 'field' ? { type: 'checkbox' } : null;
  const out = await driveRole(role, successEvent, extra);
  check('click on role=' + role + ' resolves on ' + successEvent,
    out.ok, out.ok ? '' : out.error.message.slice(0, 160));
  if (out.ok) {
    check('click on role=' + role + ' resolves fast, not on a timeout',
      out.ms < 500, out.ms + 'ms');
  }
}

/* ------------------------------------------------------------------
   3. EVERY ROLE WITH NO FAMILY: the click still happens and the
      runtime still listens for the action family -- a host is free to
      make a region clickable, and that works -- but when nothing
      acks, the timeout says WHY instead of blaming the widget.

      This is the behaviour change that matters. Five seconds and a
      misattributed failure, per control, was the cost.
   ------------------------------------------------------------------ */
for (const role of none) {
  const out = await driveRole(role, null);
  check('click on role=' + role + ' (no completion event) rejects rather than hanging',
    !out.ok, 'resolved unexpectedly');
  if (!out.ok) {
    check('and the message names the role as having no completion event',
      /has no completion event in NAC3/.test(out.error.message)
      && out.error.message.indexOf('"' + role + '"') >= 0,
      out.error.message.slice(0, 200));
    check('and it tells the host what to emit instead',
      /nac:action:succeeded/.test(out.error.message)
      && /bindAction/.test(out.error.message),
      out.error.message.slice(0, 200));
  }

  /* The compatibility half, asserted so the improvement cannot turn
     into a refusal: a host that DOES emit on a structural role is
     still served. */
  const served = await driveRole(role, 'nac:action:succeeded');
  check('a host that emits nac:action:succeeded on role=' + role + ' is still served',
    served.ok, served.ok ? '' : served.error.message.slice(0, 140));
}

/* ------------------------------------------------------------------
   4. A role that is not canonical at all gets its own diagnosis,
      distinct from the one above -- otherwise the two causes a reader
      has to tell apart read identically, which is the defect this
      whole entry was about.
   ------------------------------------------------------------------ */
{
  const out = await driveRole('totalmente-inventado', null);
  check('click on a non-canonical role rejects', !out.ok);
  if (!out.ok) {
    check('and says the role is not canonical, not that it lacks an event',
      /is not one of the canonical roles/.test(out.error.message)
      && !/has no completion event/.test(out.error.message),
      out.error.message.slice(0, 200));
  }
}

/* ------------------------------------------------------------------
   5. The duplicated listener list. The timeout used to read
      "did not emit any of [nac:action:succeeded, nac:action:succeeded,
      nac:action:failed, nac:action:failed]" for any role that fell
      back to the action family -- which sends a reader looking for two
      contracts where there is one.
   ------------------------------------------------------------------ */
{
  const out = await driveRole('region', null);
  const listed = (/any of \[([^\]]*)\]/.exec(out.error.message) || [, ''])[1]
    .split(',').map((x) => x.trim()).filter(Boolean);
  check('the timeout lists each awaited event once',
    listed.length === new Set(listed).size, JSON.stringify(listed));
}

console.log('');
if (failures === 0) console.log('ROLES-CLICK PASS');
else console.error('ROLES-CLICK FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
