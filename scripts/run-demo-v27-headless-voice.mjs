#!/usr/bin/env node
/**
 * Layer 2 demo runner: V27-03 -- the surface SPEC 15.12.7 sends through
 * section 19 and section 11.1. A VOICE-ONLY interface: there is no
 * document anywhere in this process, so the manifest is the surface and
 * the intermediary is the way in.
 *
 * WHY IT EXISTS. Decision D-26 (2026-11-25) answered the seventh
 * surface of the 15.12 table by doing BOTH things the owner was offered:
 * documenting the broker path that already existed, and declaring the
 * manifest as a sufficient surface in its own right. A claim that the
 * protocol can drive an application with no page is worth exactly as
 * much as a run that does it, so this is that run -- and it is also the
 * receipt for the acceptance criterion of PND-103: "a demo that is
 * operated with the eyes closed and completes a task end to end".
 *
 * WHAT IS DIFFERENT FROM THE OTHER THREE REFERENCE PLUGINS. No browser.
 * The grid, the map and the player need Chromium because the surface
 * they reach is painted; here the absence of a screen IS the surface,
 * so a browser would defeat the point. The evidence of a screenless run
 * is a TRANSCRIPT and an audit trail, not a screenshot.
 *
 * It loads the runtime from the PUBLISHED package entry
 * (runtime/dist/nac.mjs) rather than from js/nac.js, so what is
 * measured is the artifact an adopter installs.
 *
 * Evidence: evidence/v27-headless-voice/<YYYY-MM-DD>/
 *             transcript.txt   what the assistant said, in order
 *             provenance.json  every nac:plugin:* row of the session
 *             run-log.{json,txt}
 *
 * Exit codes:
 *   0 -- every assertion passed
 *   1 -- one or more assertions failed
 *   2 -- harness error
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DEMO_DIR  = path.join(REPO_ROOT, 'demos', 'v27-headless-voice');
const RUN_DATE  = new Date().toISOString().slice(0, 10);
const EVID_DIR  = path.join(REPO_ROOT, 'evidence', 'v27-headless-voice', RUN_DATE);

fs.mkdirSync(EVID_DIR, { recursive: true });

const log_lines = [];
function log(...args) {
  const line = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  console.log(line);
  log_lines.push(new Date().toISOString().slice(11, 23) + ' ' + line);
}

let failures = 0;
const results = [];
function assert(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: ok ? undefined : detail });
  if (ok) { log('  PASS  ' + name); return; }
  failures++;
  log('  FAIL  ' + name + '  -- ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)));
}

async function main() {
  log('V27-03 headless voice -- SPEC 19 (the profile) + 11.1 (the broker)');
  log('');

  /* ---------------------------------------------------------------
     0. The premise: this process has no document. If it had one, every
        assertion below would be worth nothing.
     --------------------------------------------------------------- */
  assert('this process has no document at all',
    typeof document === 'undefined' && typeof window === 'undefined');

  const mod = await import(url.pathToFileURL(path.join(REPO_ROOT, 'runtime', 'dist', 'nac.mjs')).href);
  const NAC = mod.NAC || mod.default;
  assert('the PUBLISHED package entry loads with no document',
    !!NAC && typeof NAC.call === 'function', typeof NAC);
  assert('and it is the version this tree declares',
    NAC.version === readVersion(), NAC.version + ' vs ' + readVersion());
  assert('the v2.7 headless surface is on the published artifact',
    typeof NAC.profile === 'function' && typeof NAC.setEventSink === 'function'
    && typeof NAC.eventSink === 'function' && typeof NAC.provenanceStatus === 'function');

  const { createClinic } = await import(url.pathToFileURL(path.join(DEMO_DIR, 'clinic-app.mjs')).href);
  const { createBroker } = await import(url.pathToFileURL(path.join(DEMO_DIR, 'voice-broker.mjs')).href);
  const manifest = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'clinic-manifest.json'), 'utf8'));

  /* ---------------------------------------------------------------
     1. The manifest is DATA. It travels to a device as JSON, which is
        what lets a screenless host carry a contract at all.
     --------------------------------------------------------------- */
  assert('the manifest is pure JSON -- no callback, no closure',
    JSON.stringify(JSON.parse(JSON.stringify(manifest))) === JSON.stringify(manifest)
    && manifest.headless === true);

  const app = createClinic();
  NAC.registerApiHandle('clinic', app);
  NAC.registerPlugin('clinic', manifest);

  const prof = NAC.profile('clinic');
  assert('profile() measures the manifest as headless, with nothing needing a page',
    prof.headless === true && prof.declared_headless === true && prof.dom_required.length === 0,
    JSON.stringify(prof));

  /* ---------------------------------------------------------------
     2. The adopter's bench check: a manifest that DECLARES the profile
        and reaches for a page is refused at register time, not on the
        device.
     --------------------------------------------------------------- */
  let regErr = null;
  try {
    NAC.registerPlugin('clinic-with-a-page', Object.assign({}, manifest, {
      slug: 'clinic-with-a-page',
      state: Object.assign({}, manifest.state, {
        'waiting.room': [{ backend: 'dom-mirror', selector: '#queue', extract: 'text' }],
      }),
    }));
  } catch (e) { regErr = e; }
  assert('a declared-headless manifest with a DOM binding is refused on the bench',
    regErr && regErr.code === 'invalid' && /dom-mirror/.test(regErr.message),
    regErr ? regErr.message : 'it was accepted');

  /* ---------------------------------------------------------------
     3. 19.4 -- no audit trail, no call. Measured BEFORE the sink is
        installed, and the application is checked to be untouched.
     --------------------------------------------------------------- */
  assert('provenance starts unobservable: no document and no sink',
    NAC.provenanceStatus().observable === false, JSON.stringify(NAC.provenanceStatus()));

  const mute = createBroker({ NAC, slug: 'clinic', speak: () => {} });
  let gated = null;
  try { await NAC.call('clinic', 'appointment.hold', { slot: 'tue-09:00' }); }
  catch (e) { gated = e; }
  assert('a call on a headless plugin with nobody auditing is refused',
    gated && gated.code === 'provenance_unobservable', gated ? gated.code : 'it resolved');
  assert('and the refusal landed before the effect: the clinic was not touched',
    app.callLog().length === 0 && app.held === null, JSON.stringify(app.callLog()));
  void mute;

  /* ---------------------------------------------------------------
     4. The session. One sink, one broker, a caller who cannot see.
     --------------------------------------------------------------- */
  const audit = [];
  NAC.setEventSink((row) => audit.push(row));
  assert('installing a sink makes provenance observable with no document',
    NAC.provenanceStatus().observable === true && NAC.eventSink() !== null);

  const heard = [];
  const broker = createBroker({ NAC, slug: 'clinic', speak: (line) => heard.push(line) });

  const caps = broker.capabilities();
  assert('the agent discovers the capability from the manifest, not from a page',
    caps.headless === true && caps.verbs.length === 4 && caps.state.length === 4
    && caps.verbs.some((v) => v.verb === 'appointment.hold' && v.params[0].name === 'slot'),
    JSON.stringify(caps.verbs.map((v) => v.verb)));
  assert('and the words it will speak come from the declaration',
    caps.verbs.every((v) => typeof v.label === 'string' && v.label.length > 0),
    JSON.stringify(caps.verbs.map((v) => v.label)));

  const events = [];
  const sub = NAC.subscribe('clinic', 'appointment.confirmed', (p) => events.push(p));

  const script = [
    'hello, what times do you have on tuesday',
    'i will take the eleven thirty one',
    'my name is Ada Lovelace',
    'go ahead and confirm',
  ];
  for (const utterance of script) {
    log('  caller: ' + utterance);
    const r = await broker.turn(utterance);
    log('  line  : ' + broker.transcript()[broker.transcript().length - 1]);
    if (r.intent.kind === 'unclear') {
      assert('every utterance of the script mapped to a declared capability',
        false, utterance + ' -> ' + r.intent.why);
    }
  }

  assert('the appointment is really booked in the application state',
    app.confirmed && app.confirmed.slot === 'tue-11:30'
    && app.confirmed.patient === 'Ada Lovelace',
    JSON.stringify(app.confirmed));
  assert('the slot left the offer, so the next caller cannot take it twice',
    !app.open_slots.includes('tue-11:30') && app.open_slots.length === 3,
    JSON.stringify(app.open_slots));
  assert('the confirmation came through the APPLICATION event, not a DOM event',
    events.length === 1 && events[0].slot === 'tue-11:30', JSON.stringify(events));
  assert('what the caller heard names the slot and the patient',
    /tuesday 11 30 am/.test(heard.join(' | ')) && /Ada Lovelace/.test(heard.join(' | ')),
    heard.join(' | '));
  assert('the clinic was driven only through declared verbs, in order',
    JSON.stringify(app.callLog().map((c) => c.verb))
      === JSON.stringify(['hold', 'set_patient', 'confirm']),
    JSON.stringify(app.callLog()));

  /* ---------------------------------------------------------------
     5. The refusals a caller can act on -- the plugin's own codes.
     --------------------------------------------------------------- */
  const before = JSON.stringify({ held: app.held, confirmed: app.confirmed, slots: app.open_slots });
  const bad = await broker.turn('i will take the three in the morning');
  assert('an utterance naming no offered slot is not dispatched at all',
    bad.ok === false && bad.intent.kind === 'unclear', JSON.stringify(bad.intent));

  let codeErr = null;
  try { await NAC.call('clinic', 'appointment.hold', { slot: 'sat-03:00' }); }
  catch (e) { codeErr = e; }
  assert('a slot the application does not offer answers with the plugin own code',
    codeErr && codeErr.code === 'plugin.slot_not_offered', codeErr ? codeErr.code : 'it resolved');

  let nothingHeld = null;
  try { await NAC.call('clinic', 'appointment.confirm', {}); }
  catch (e) { nothingHeld = e; }
  assert('confirming with nothing held is refused by code, not by silence',
    nothingHeld && nothingHeld.code === 'plugin.nothing_held',
    nothingHeld ? nothingHeld.code : 'it resolved');
  assert('and none of the three refusals changed the application',
    JSON.stringify({ held: app.held, confirmed: app.confirmed, slots: app.open_slots }) === before);

  /* ---------------------------------------------------------------
     6. 19.3 -- an agent that assumes a page gets a refusal, not a crash
     --------------------------------------------------------------- */
  const domVerbs = [
    ['find', () => NAC.find('appointment.hold')],
    ['describe', () => NAC.describe()],
    ['validate_global', () => NAC.validate_global()],
    ['narrate', () => NAC.narrate('clinic', 'x')],
    ['tree', () => NAC.tree('clinic')],
    ['context', () => NAC.context('clinic')],
  ];
  for (const [name, fn] of domVerbs) {
    let e = null;
    try { fn(); } catch (err) { e = err; }
    assert('NAC.' + name + ' refuses with no_document instead of a ReferenceError',
      e && e.code === 'no_document' && e.name === 'NacError',
      e ? (e.name + ':' + e.code) : 'it returned a value');
  }
  let clickErr = null;
  try { await NAC.click('appointment.hold'); } catch (e) { clickErr = e; }
  assert('NAC.click rejects with no_document',
    clickErr && clickErr.code === 'no_document', clickErr ? clickErr.code : 'it resolved');

  /* ---------------------------------------------------------------
     7. The audit trail of a session nobody could see.
     --------------------------------------------------------------- */
  const invoked = audit.filter((r) => r.type === 'nac:plugin:invoked');
  const reads   = audit.filter((r) => r.type === 'nac:plugin:read');
  const evts    = audit.filter((r) => r.type === 'nac:plugin:event');
  assert('every dispatched verb left a provenance row on the non-DOM bus',
    invoked.length === 5 && reads.length > 0 && evts.length === 1,
    'invoked=' + invoked.length + ' read=' + reads.length + ' event=' + evts.length);
  assert('every row carries the 15.7 shape -- request id, source, outcome',
    audit.every((r) => typeof r.detail.request_id === 'string'
      && r.detail.source === 'agent' && typeof r.detail.ok === 'boolean'
      && typeof r.detail.duration_ms === 'number'));
  assert('the failures are in the trail too, with their message',
    invoked.filter((r) => r.detail.ok === false).length === 2
    && invoked.some((r) => /not on offer/.test(String(r.detail.error))),
    JSON.stringify(invoked.filter((r) => !r.detail.ok).map((r) => r.detail.error)));
  const st = NAC.provenanceStatus();
  assert('not one row was dropped once the sink was installed',
    st.dropped === 0 && st.sink_errors === 0 && st.to_sink === audit.length
    && st.to_document === 0, JSON.stringify(st));

  NAC.unsubscribe(sub);

  /* ---------------------------------------------------------------
     8. The claim about these files, measured instead of asserted.
     --------------------------------------------------------------- */
  /* Measured over the CODE, with the comments stripped: these files
     talk about the DOM at length in prose, and a measurement that
     counted the prose would be measuring the wrong thing. */
  const stripComments = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
  const sources = ['clinic-app.mjs', 'voice-broker.mjs', 'clinic-manifest.json']
    .map((f) => ({ f, src: stripComments(fs.readFileSync(path.join(DEMO_DIR, f), 'utf8')) }));
  const domApi = /\b(document|window)\s*\./;
  const offenders = sources.filter((s) => domApi.test(s.src)).map((s) => s.f);
  assert('no file of this demo touches a document or a window',
    offenders.length === 0, offenders.join(', '));
  const domVerbUse = /NAC\.(find|click|fill|describe|narrate|tree|context|validate_global)\s*\(/;
  const verbOffenders = sources.filter((s) => domVerbUse.test(s.src)).map((s) => s.f);
  assert('and the broker reaches the surface only through call / read / subscribe',
    verbOffenders.length === 0, verbOffenders.join(', '));

  /* ---------------------------------------------------------------
     evidence
     --------------------------------------------------------------- */
  const summary = {
    demo: 'V27-03 headless voice (SPEC 19 + 11.1 + 15.12.7)',
    run_at: new Date().toISOString(),
    runtime: NAC.version,
    runtime_entry: 'runtime/dist/nac.mjs',
    document_present: typeof document !== 'undefined',
    passed: results.filter((r) => r.ok).length,
    failed: failures,
    total: results.length,
    results,
    transcript: broker.transcript(),
    application_final_state: {
      confirmed: app.confirmed, held: app.held, patient: app.patient,
      open_slots: app.open_slots, calls: app.callLog(),
    },
    provenance_status: NAC.provenanceStatus(),
  };
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.json'), JSON.stringify(summary, null, 2));
  fs.writeFileSync(path.join(EVID_DIR, 'run-log.txt'), log_lines.join('\n') + '\n');
  fs.writeFileSync(path.join(EVID_DIR, 'transcript.txt'),
    script.map((u, i) => 'caller: ' + u + '\nline  : ' + broker.transcript()[i])
      .join('\n') + '\n');
  fs.writeFileSync(path.join(EVID_DIR, 'provenance.json'), JSON.stringify(audit, null, 2));

  log('');
  log(failures === 0 ? 'GREEN' : 'RED', summary.passed + ' of ' + summary.total + ' assertions passed');
  log('  evidence: ' + EVID_DIR);
  process.exit(failures === 0 ? 0 : 1);
}

function readVersion() {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'js', 'nac.js'), 'utf8');
  const m = /version:\s*'([^']+)'/.exec(src);
  return m ? m[1] : '?';
}

main().catch((e) => {
  log('CRITICAL harness error: ' + (e && e.stack ? e.stack : e));
  process.exit(2);
});
