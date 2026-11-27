/* =====================================================================
   gantt-nac-plugin.js -- a widget whose role the protocol does not
   have, registering its own vocabulary (SPEC.md 1.4, v2.8.0).

   WHY THIS DEMO EXISTS. The v2.8 release declared 65 roles because 52
   were in use and declared nowhere, and the reason they existed at all
   is that adding a role used to mean editing the protocol: six layers,
   two of them published, one in nine languages. Somebody needed a
   word, the only door open was writing it into the HTML and hoping
   nobody looked, and for four years nobody did.

   NAC.register_role() is that door. This file is the receipt that it
   works end to end on a real page, which was the only part of the
   release that shipped as an API with no demo behind it (PND-132).

   WHAT THIS WIDGET IS. A tiny Gantt chart: three bars on a timeline,
   each draggable by one day with the keyboard or by a click. A Gantt
   bar is genuinely not in the protocol's vocabulary, and should not be
   -- it is a widget of this application, and the protocol being closed
   is what makes `action` mean the same thing everywhere.

   SO IT DECLARES ITS OWN, TWICE, which is the whole point:
     1. at runtime, NAC.register_role('gantt-bar', { events: [...] }),
        so click() waits for THIS widget's completion event instead of
        falling back to the action family and blaming the widget after
        five seconds;
     2. on disk, nac3.roles.json next to this file, so the STATIC lint
        -- which runs with no page and cannot see a role declared in
        JavaScript -- knows the word is declared instead of reporting
        every element carrying it as unknown.

   Two declarations of one fact is the asymmetry the release spent its
   length removing, so neither is left to good intentions: the lint
   reports role_registration_undeclared when the page registers a role
   the JSON does not carry, and role_registration_orphan the other way
   round.

   ASCII-only.
   ===================================================================== */
(function (global) {
  'use strict';

  var TASKS = [
    { slug: 'design', label: 'Design', start: 1, days: 4 },
    { slug: 'build', label: 'Build', start: 4, days: 6 },
    { slug: 'ship', label: 'Ship', start: 9, days: 2 }
  ];

  var state = {};
  TASKS.forEach(function (t) { state[t.slug] = { start: t.start, days: t.days }; });

  var host = null;

  function render() {
    if (!host) return;
    host.innerHTML = '';
    TASKS.forEach(function (t) {
      var row = document.createElement('div');
      row.className = 'gantt-row';

      var name = document.createElement('span');
      name.className = 'gantt-name';
      name.textContent = t.label;
      row.appendChild(name);

      var track = document.createElement('div');
      track.className = 'gantt-track';

      var bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'gantt-bar';
      /* The role this page DECLARED. Before 2.8.0 a word like this one
         was simply written here and nothing compared it against
         anything. */
      bar.setAttribute('data-nac-id', 'gantt.bar.' + t.slug);
      bar.setAttribute('data-nac-role', 'gantt-bar');
      bar.setAttribute('data-nac-action', 'shift_right');
      bar.setAttribute('aria-label', t.label + ' bar');
      bar.style.marginLeft = (state[t.slug].start * 28) + 'px';
      bar.style.width = (state[t.slug].days * 28) + 'px';
      bar.setAttribute('data-value', String(state[t.slug].start));
      bar.textContent = t.label;

      /* The completion event this widget answers with, which is what
         register_role told the runtime to wait for. A page that
         emitted nothing here would make click() time out -- and that
         is exactly the failure the 52 undeclared roles produced. */
      bar.addEventListener('click', function () {
        state[t.slug].start = state[t.slug].start + 1;
        render();
        document.dispatchEvent(new CustomEvent('nac:gantt:bar_moved', {
          detail: { plugin: 'gantt', nac_id: 'gantt.bar.' + t.slug,
                    start: state[t.slug].start },
          bubbles: true
        }));
      });

      track.appendChild(bar);
      row.appendChild(track);
      host.appendChild(row);
    });
  }

  function install() {
    host = document.getElementById('gantt');
    if (!host || !global.NAC) return;

    /* 1. THE VOCABULARY, declared at runtime. Two events: the one the
          widget answers with and the one it refuses with. The runtime
          keeps at most two and waits for either. */
    var reg = global.NAC.register_role('gantt-bar', {
      events: ['nac:gantt:bar_moved', 'nac:gantt:bar_blocked'],
      describes: 'A bar on a Gantt timeline: a task with a start day and a duration.',
      plugin: 'gantt'
    });

    /* Registering the SAME role with the SAME spec again is
       idempotent, because a page that registers on every render must
       not fail on the second render. Done here on purpose so the demo
       exercises it rather than describing it. */
    var again = global.NAC.register_role('gantt-bar', {
      events: ['nac:gantt:bar_moved', 'nac:gantt:bar_blocked'],
      describes: 'A bar on a Gantt timeline: a task with a start day and a duration.',
      plugin: 'gantt'
    });

    render();

    /* 2. The manifest. The elements carry the registered role, and
          the manifest validator accepts it BECAUSE the role was
          registered -- before 2.8.0 it reported manifest_role_unknown
          for exactly this page. */
    function li(s) {
      return { es: s, en: s, pt: s, fr: s, it: s, de: s, ja: s, zh: s, hi: s, ar: s };
    }
    global.NAC.register({
      plugin_slug: 'gantt',
      version: '1.0.0',
      nac_version: '2.8',
      elements: TASKS.map(function (t) {
        return {
          id: 'gantt.bar.' + t.slug,
          role: 'gantt-bar',
          actions: [{ verb: 'shift_right', label_i18n: li('Shift ' + t.label + ' one day') }],
          label_i18n: li(t.label + ' bar')
        };
      })
    });

    global.__demo = {
      state: state,
      registration: reg,
      reregistration: again,
      startOf: function (slug) { return state[slug].start; }
    };
    global.__demo_ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install);
  } else {
    install();
  }
})(window);
