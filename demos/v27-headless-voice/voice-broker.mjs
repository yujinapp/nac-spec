/**
 * voice-broker.mjs -- the INTERMEDIARY of SPEC section 11, wired for a
 * caller with no screen. This is the second half of decision D-26: the
 * door a screenless assistant enters by today, with nothing new added
 * to the protocol.
 *
 * WHERE THE FOUR PIECES OF SECTION 11 GO. A real deployment replaces
 * two of them and keeps two:
 *
 *   1. speech to text      -- replace. A recogniser hands this file an
 *                             utterance string. Here the runner hands
 *                             it the same strings a caller would say,
 *                             which is the only way to run this with no
 *                             microphone and no network.
 *   2. the intermediary    -- KEEP THE SHAPE, replace the brain. What
 *                             NAC3 standardises is this step's INPUT
 *                             and OUTPUT: in goes the capability
 *                             snapshot (here describePlugin() plus the
 *                             declared state, NOT describe(), because
 *                             there is no page), out comes a structured
 *                             intent {verb, args}. `plan()` below is a
 *                             deterministic matcher standing in for an
 *                             LLM so this demo has no provider key and
 *                             no spend. It is NOT evidence that a model
 *                             plans well -- see the README.
 *   3. the dispatcher      -- KEEP. It is NAC.call / NAC.read /
 *                             NAC.subscribe, unchanged. The difference
 *                             from the document-shaped path is the verb
 *                             used, not the contract: call() where a
 *                             page would have used click().
 *   4. text to speech      -- replace. `speak` is a sink; a deployment
 *                             passes a real synthesiser.
 *
 * WHAT THIS FILE DELIBERATELY DOES NOT DO: resolve a name against a
 * document. It never calls find, click, fill, describe, narrate, tree
 * or context -- the runner MEASURES that by reading these bytes, which
 * is why they are named here only inside this comment.
 *
 * ASCII only.
 */

export function createBroker(opts) {
  const NAC   = opts.NAC;
  const slug  = opts.slug;
  const speak = opts.speak || function () {};

  const spoken = [];
  const dispatched = [];

  function say(line) {
    spoken.push(line);
    speak(line);
  }

  /* The capability snapshot. In the DOM-shaped path this is
     NAC.describe(); with no document it is the manifest itself, which
     is the entire claim of section 19. */
  function capabilities() {
    const d = NAC.describePlugin(slug);
    return {
      label:    d.label,
      hint:     d.hint,
      headless: d.headless,
      verbs:    d.verbs.map(function (v) {
        return { verb: v.verb_path, label: v.label, hint: v.hint, params: v.params || [] };
      }),
      state:    d.state.map(function (s) {
        return { path: s.state_path, label: s.label, unit: s.unit };
      }),
      events:   d.events.map(function (e) { return { path: e.event_path, label: e.label }; }),
    };
  }

  /* Every declared state, read through the contract. A screenless
     assistant's "what is on screen" is this object. */
  function snapshot() {
    const caps = capabilities();
    return Promise.all(caps.state.map(function (s) {
      return NAC.read(slug, s.path).then(
        function (v) { return [s.path, v]; },
        function (e) { return [s.path, { unreadable: e.code }]; }
      );
    })).then(function (pairs) {
      const out = {};
      pairs.forEach(function (p) { out[p[0]] = p[1]; });
      return out;
    });
  }

  /* Spoken form of a slot id, so the matcher can compare what the
     caller said against what the APPLICATION offers. The vocabulary
     comes from the declared state, never from a list in this file. */
  function spokenForms(slotId) {
    const m = /^([a-z]+)-(\d{2}):(\d{2})$/.exec(String(slotId));
    if (!m) return [String(slotId).toLowerCase()];
    const days = { mon: 'monday', tue: 'tuesday', wed: 'wednesday',
      thu: 'thursday', fri: 'friday', sat: 'saturday', sun: 'sunday' };
    const hour = Number(m[2]);
    const min  = Number(m[3]);
    const h12  = ((hour + 11) % 12) + 1;
    const ampm = hour < 12 ? 'am' : 'pm';
    const forms = [
      slotId.toLowerCase(),
      (days[m[1]] || m[1]) + ' ' + h12 + (min ? ' ' + m[3] : '') + ' ' + ampm,
      (days[m[1]] || m[1]) + ' at ' + h12 + (min ? ' ' + m[3] : ''),
    ];
    return forms;
  }

  /* A caller says "eleven thirty", not "11:30". A recogniser hands over
     words; the slot ids are digits. Normalising here is the kind of
     work the intermediary owns in section 11 -- the protocol never sees
     it, which is exactly why it is this file's job and not the
     runtime's. A model does this better; the mapping is small on
     purpose so the demo needs no provider key. */
  const NUMBER_WORDS = {
    one: '1', two: '2', three: '3', four: '4', five: '5', six: '6',
    seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12',
    fifteen: '15', thirty: '30', forty: '40', 'forty-five': '45', 'fortyfive': '45',
    oh: '0', zero: '0',
  };

  function digits(utterance) {
    return utterance.toLowerCase()
      .replace(/[.,!?]/g, ' ')
      .replace(/\bo'clock\b/g, ' 00 ')
      .replace(/\b(quarter past)\b/g, ' 15 ')
      .split(/\s+/)
      .map(function (w) { return Object.prototype.hasOwnProperty.call(NUMBER_WORDS, w) ? NUMBER_WORDS[w] : w; })
      .join(' ');
  }

  function matchSlot(utterance, slots) {
    const said = ' ' + digits(utterance).replace(/\s+/g, ' ') + ' ';
    for (let i = 0; i < slots.length; i++) {
      const forms = spokenForms(slots[i]);
      for (let j = 0; j < forms.length; j++) {
        if (said.indexOf(forms[j]) >= 0) return slots[i];
      }
      /* "the eleven thirty one" -- the time alone is enough when it is
         unambiguous among what is on offer. */
      const m = /^[a-z]+-(\d{2}):(\d{2})$/.exec(slots[i]);
      if (m) {
        const h12 = ((Number(m[1]) + 11) % 12) + 1;
        const words = [h12 + ' ' + m[2], h12 + ':' + m[2], h12 + ' ' + Number(m[2])];
        for (let k = 0; k < words.length; k++) {
          if (said.indexOf(' ' + words[k] + ' ') >= 0) return slots[i];
        }
      }
    }
    return null;
  }

  /* The step NAC3 standardises: utterance + capability snapshot in,
     a structured intent out. Deterministic here, a model in a
     deployment -- the SHAPE is what the protocol fixes. */
  function plan(utterance, caps, snap) {
    const u = utterance.toLowerCase();
    const slots = Array.isArray(snap['appointment.open_slots']) ? snap['appointment.open_slots'] : [];

    if (/\b(what|which|when).*(time|slot|free|available|have)\b/.test(u) || /\bopen slots\b/.test(u)) {
      return { kind: 'read', state: 'appointment.open_slots' };
    }
    if (/\b(my name is|this is|i am|i'm)\b/.test(u)) {
      const m = /\b(?:my name is|this is|i am|i'm)\s+([a-z][a-z' -]*)/i.exec(utterance);
      return m
        ? { kind: 'call', verb: 'patient.set_name', args: { name: m[1].trim() } }
        : { kind: 'unclear', why: 'a name was announced but not heard' };
    }
    if (/\b(confirm|book it|go ahead|yes please|that one it is)\b/.test(u)) {
      return { kind: 'call', verb: 'appointment.confirm', args: {} };
    }
    if (/\b(cancel|never mind|let it go|release)\b/.test(u)) {
      return { kind: 'call', verb: 'appointment.release', args: {} };
    }
    if (/\b(take|book|hold|reserve|i'll have|give me)\b/.test(u)) {
      const slot = matchSlot(utterance, slots);
      return slot
        ? { kind: 'call', verb: 'appointment.hold', args: { slot: slot } }
        : { kind: 'unclear', why: 'no slot on offer matches what the caller said' };
    }
    return { kind: 'unclear', why: 'the utterance matches no declared capability' };
  }

  /* One turn of the conversation. Returns what it did, so a runner can
     assert on the OUTCOME in the application and not on this text. */
  function turn(utterance) {
    const caps = capabilities();
    return snapshot().then(function (snap) {
      const intent = plan(utterance, caps, snap);

      if (intent.kind === 'unclear') {
        const names = caps.verbs.map(function (v) { return v.label || v.verb; }).join(', ');
        say('Sorry, I did not catch that. I can: ' + names + '.');
        return { intent: intent, ok: false };
      }

      if (intent.kind === 'read') {
        const value = snap[intent.state];
        const label = (caps.state.filter(function (s) { return s.path === intent.state; })[0] || {}).label
          || intent.state;
        say(label + ': ' + (Array.isArray(value) ? value.map(humanSlot).join(', ') : String(value)) + '.');
        return { intent: intent, ok: true, value: value };
      }

      dispatched.push(intent);
      return NAC.call(slug, intent.verb, intent.args).then(function (result) {
        return confirm(intent).then(function (confirmation) {
          say(reply(intent, result, confirmation, caps));
          return { intent: intent, ok: true, result: result, confirmed: confirmation };
        });
      }, function (err) {
        /* A refusal is spoken as what the caller can do next, which is
           what the plugin's own code buys: "that slot is not on offer"
           is a different sentence from "something went wrong". */
        say(refusal(err, snap));
        return { intent: intent, ok: false, code: err.code, error: err.message };
      });
    });
  }

  /* The effect is confirmed against the APPLICATION's declared state,
     never against the fact that the call resolved (19.5). */
  function confirm(intent) {
    if (intent.verb === 'appointment.hold') {
      return NAC.expect(slug, 'appointment.held', intent.args.slot, { timeout_ms: 2000 });
    }
    if (intent.verb === 'appointment.confirm') {
      return NAC.expect(slug, 'appointment.confirmed', null, {
        timeout_ms: 2000,
        comparator: function (cur) { return !!(cur && cur.slot); },
      });
    }
    if (intent.verb === 'patient.set_name') {
      return NAC.expect(slug, 'patient.name', intent.args.name, { timeout_ms: 2000 });
    }
    return NAC.read(slug, 'appointment.held');
  }

  function humanSlot(id) {
    const forms = spokenForms(id);
    return forms.length > 1 ? forms[1] : id;
  }

  function reply(intent, result, confirmation, caps) {
    if (intent.verb === 'appointment.hold') {
      return 'Holding ' + humanSlot(confirmation) + '. Who is it for?';
    }
    if (intent.verb === 'patient.set_name') {
      return 'Thank you, ' + confirmation + '. Say confirm when you are ready.';
    }
    if (intent.verb === 'appointment.confirm') {
      return 'Booked: ' + humanSlot(confirmation.slot) + ' for ' + confirmation.patient + '.';
    }
    if (intent.verb === 'appointment.release') {
      return 'Let it go. ' + (caps.label || '') + ' is listening.';
    }
    return 'Done.';
  }

  function refusal(err, snap) {
    const slots = Array.isArray(snap['appointment.open_slots']) ? snap['appointment.open_slots'] : [];
    if (err.code === 'plugin.slot_not_offered') {
      return 'That one is not on offer. I have ' + slots.map(humanSlot).join(', ') + '.';
    }
    if (err.code === 'plugin.nothing_held') {
      return 'There is nothing to confirm yet. Tell me which slot you want first.';
    }
    if (err.code === 'plugin.patient_missing') {
      return 'I still need a name for the appointment.';
    }
    if (err.code === 'provenance_unobservable') {
      /* The one refusal that is about the PROFILE and not the clinic:
         with no document and no sink there is nobody to audit the call,
         so the runtime refuses before the effect (19.4). */
      return 'I cannot act without an audit trail. Nothing was changed.';
    }
    return 'I could not do that: ' + err.message;
  }

  return {
    turn:          turn,
    capabilities:  capabilities,
    snapshot:      snapshot,
    plan:          plan,
    transcript:    function () { return spoken.slice(); },
    dispatchedLog: function () { return dispatched.slice(); },
  };
}
