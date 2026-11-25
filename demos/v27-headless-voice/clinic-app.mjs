/**
 * clinic-app.mjs -- the application under the demo: an appointment line
 * with NO SCREEN. Pure state, a few async methods and its own event
 * emitter. There is no document, no element and no markup in this file,
 * and the runner measures that claim instead of asserting it.
 *
 * This is deliberately an ordinary object. Nothing here knows about
 * NAC3: the contract is declared OUTSIDE it, in clinic-manifest.json,
 * which is the whole point of SPEC section 19 -- the manifest is the
 * surface, so the application needs no cooperation beyond having an API.
 *
 * ASCII only.
 */

export function createClinic(opts) {
  const o = opts || {};
  const latency = o.latency_ms != null ? o.latency_ms : 4;

  const listeners = {};
  const calls = [];

  function emit(name, payload) {
    (listeners[name] || []).slice().forEach(function (fn) {
      try { fn(payload); } catch (_) { /* a listener's defect is not ours */ }
    });
  }

  function later(value) {
    /* Real work takes time. The surface is async, which is what makes
       the confirmation contract of 19.5 worth having. */
    return new Promise(function (resolve) { setTimeout(function () { resolve(value); }, latency); });
  }

  const app = {
    /* ---- state the manifest declares as readable ---- */
    open_slots: ['tue-09:00', 'tue-11:30', 'wed-16:00', 'thu-08:15'],
    held:       null,
    confirmed:  null,
    patient:    null,

    /* ---- what the manifest declares as verbs ---- */
    hold(args) {
      const slot = args && args.slot;
      calls.push({ verb: 'hold', slot: slot });
      if (!app.open_slots.includes(slot)) {
        /* A code of the plugin's own, under the reserved prefix of
           15.9 -- "there is no such slot" is not "the backend broke". */
        const e = new Error('slot "' + slot + '" is not on offer');
        e._code = 'plugin.slot_not_offered';
        return Promise.reject(e);
      }
      return later(null).then(function () {
        app.held = slot;
        emit('held', { slot: slot });
        return { ok: true, held: slot };
      });
    },

    confirm() {
      calls.push({ verb: 'confirm', slot: app.held });
      if (!app.held) {
        const e = new Error('nothing is being held, so there is nothing to confirm');
        e._code = 'plugin.nothing_held';
        return Promise.reject(e);
      }
      if (!app.patient) {
        const e = new Error('an appointment needs a patient name before it can be confirmed');
        e._code = 'plugin.patient_missing';
        return Promise.reject(e);
      }
      return later(null).then(function () {
        app.confirmed = { slot: app.held, patient: app.patient };
        app.open_slots = app.open_slots.filter(function (s) { return s !== app.held; });
        app.held = null;
        emit('confirmed', app.confirmed);
        return { ok: true, confirmed: app.confirmed };
      });
    },

    release() {
      calls.push({ verb: 'release', slot: app.held });
      return later(null).then(function () {
        const was = app.held;
        app.held = null;
        emit('released', { slot: was });
        return { ok: true, released: was };
      });
    },

    set_patient(args) {
      const name = args && args.name;
      calls.push({ verb: 'set_patient', name: name });
      if (typeof name !== 'string' || !name.trim()) {
        const e = new Error('a patient name is required');
        e._code = 'plugin.patient_missing';
        return Promise.reject(e);
      }
      return later(null).then(function () {
        app.patient = name.trim();
        return { ok: true, patient: app.patient };
      });
    },

    /* ---- the emitter the manifest listens to (backend emitter-listen) ---- */
    on(name, fn)  { (listeners[name] = listeners[name] || []).push(fn); },
    off(name, fn) { listeners[name] = (listeners[name] || []).filter(function (f) { return f !== fn; }); },

    /* ---- the ledger the runner checks its assertions against ---- */
    callLog() { return calls.slice(); },
  };

  return app;
}
