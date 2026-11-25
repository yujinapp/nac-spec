/* =====================================================================
   virtual-grid-nac-plugin.js -- a NAC3 plugin for the surface SPEC
   section 15.12.1 assigns to the extension contract: a VIRTUALISED
   collection, where the row's identity outlives its node.

   WHY THIS DEMO EXISTS. It is the most common surface in business
   software and the one where this protocol most resembles its own
   enemy: the first twenty rows answer, row 4000 does not, because the
   virtualiser never mounted it. The name works until the user
   scrolls. That is silent damage, inside the protocol that exists to
   remove it.

   WHAT IT PROVES, and each one is asserted by
   scripts/run-demo-v27-virtual-grid.mjs against the APP's own state
   and not only against the protocol's bookkeeping:

     G-1  identity comes from the DATA. Every row id is derived from
          the invoice number, never from the position on screen, so
          scrolling never makes a name point at a different row.
     G-2  the DOM door keeps its meaning. With the row unmounted,
          NAC.find resolves nothing and NAC.click fails closed. The
          runtime does NOT scroll on its own to satisfy a lookup.
     G-3  the two failures are DISTINGUISHABLE, which is the whole
          point: `plugin.row_not_materialized` (exists, not mounted,
          retry after materialising) is not `plugin.row_not_found`
          (no such row, retrying will never work).
     G-4  materialisation is a declared verb of the plugin and the
          ADOPTER owns it: only this page knows which scroll
          container brings a row in. It is idempotent.
     G-5  a name taken while the row was visible still works after
          the row unmounts and is materialised again.
     G-6  a row-scoped subscription without `root` is REFUSED
          (backend_target_missing); with `root` it is accepted and
          fires when the row mounts. Section 15.4's fail-closed rule.

   It touches no NAC3 internal: registerApiHandle + registerPlugin and
   nothing else, the way a plugin living in its own repository would.
   No library is loaded from anywhere -- the virtualiser is written by
   hand in this file, so the demo needs no network and cannot report a
   green it did not measure.

   Apache-2.0, same as the runtime it attaches to.
   ===================================================================== */

(function (global) {
  'use strict';

  var ROW_COUNT = 10000;
  var ROW_H = 28;          /* px, fixed: a hand-written virtualiser */
  var OVERSCAN = 4;        /* rows above and below the viewport */

  var STATUSES = ['paid', 'open', 'overdue', 'draft'];
  var CUSTOMERS = ['Aurora SA', 'Belmonte Ltda', 'Cedro SRL', 'Dalia Coop',
                   'Enebro SA', 'Fresno Group', 'Gardenia SA', 'Hinojo SRL'];

  /* The data. Ten thousand rows that exist whether or not the DOM
     shows them -- which is the entire point of the surface. */
  function buildRows() {
    var rows = [];
    for (var i = 1; i <= ROW_COUNT; i++) {
      var num = 'INV-' + String(i).padStart(5, '0');
      rows.push({
        key: num,
        index: i - 1,
        customer: CUSTOMERS[i % CUSTOMERS.length],
        amount: ((i * 137) % 90000) / 100 + 10,
        status: STATUSES[i % STATUSES.length]
      });
    }
    return rows;
  }

  function idFor(key) { return 'grid.row.' + key; }

  /* ---------------------------------------------------------------
     The virtualiser + the plugin's glue API. One object, because
     that is what an adopter has: their own component, reached by the
     runtime as a registered handle.
     --------------------------------------------------------------- */
  function makeGrid(opts) {
    var rows = buildRows();
    var byKey = Object.create(null);
    rows.forEach(function (r) { byKey[r.key] = r; });

    var scroller = opts.scroller;      /* the element that scrolls */
    var spacer = opts.spacer;          /* height = rows * ROW_H */
    var body = opts.body;              /* where mounted rows live */
    var mirrors = opts.mirrors || {};  /* dom mirrors for state reads */

    var selected = null;
    var mounted = Object.create(null);
    var renders = 0;

    spacer.style.height = (rows.length * ROW_H) + 'px';

    function money(n) { return n.toFixed(2); }

    function mountRow(r) {
      var el = document.createElement('div');
      el.className = 'row';
      el.style.transform = 'translateY(' + (r.index * ROW_H) + 'px)';
      /* G-1: the id is the invoice number. Not the screen position. */
      el.setAttribute('data-nac-id', idFor(r.key));
      el.setAttribute('data-nac-role', 'action');
      el.setAttribute('data-nac-action', 'open');
      el.setAttribute('data-nac-label', 'Invoice ' + r.key + ', ' + r.customer);
      el.setAttribute('data-row-key', r.key);
      el.setAttribute('data-amount', money(r.amount));
      el.setAttribute('data-status', r.status);
      el.innerHTML =
        '<span class="c-key"></span><span class="c-cust"></span>' +
        '<span class="c-amt"></span><span class="c-st"></span>';
      el.querySelector('.c-key').textContent = r.key;
      el.querySelector('.c-cust').textContent = r.customer;
      el.querySelector('.c-amt').textContent = money(r.amount);
      el.querySelector('.c-st').textContent = r.status;
      /* SPEC 6.2: the host emits the success event after its own side
         effect. Without it NAC.click would wait five seconds for a
         lifecycle event nobody sends -- which is what a real adopter
         forgets, so the demo does it the way the contract asks. */
      el.addEventListener('click', function () {
        select(r.key);
        document.dispatchEvent(new CustomEvent('nac:action:succeeded', {
          detail: { plugin: 'virtual-grid-demo', action_id: idFor(r.key) }
        }));
      });
      body.appendChild(el);
      return el;
    }

    function render() {
      renders++;
      var top = scroller.scrollTop;
      var height = scroller.clientHeight || 1;
      var first = Math.max(0, Math.floor(top / ROW_H) - OVERSCAN);
      var last = Math.min(rows.length - 1, Math.ceil((top + height) / ROW_H) + OVERSCAN);

      var want = Object.create(null);
      for (var i = first; i <= last; i++) want[rows[i].key] = true;

      Object.keys(mounted).forEach(function (key) {
        if (!want[key]) {
          var el = mounted[key];
          if (el && el.parentNode) el.parentNode.removeChild(el);
          delete mounted[key];
        }
      });
      Object.keys(want).forEach(function (key) {
        if (!mounted[key]) mounted[key] = mountRow(byKey[key]);
      });
      Object.keys(mounted).forEach(function (key) {
        mounted[key].classList.toggle('sel', key === selected);
      });
      if (mirrors.mounted) mirrors.mounted.setAttribute('data-value', String(Object.keys(mounted).length));
      if (mirrors.range) mirrors.range.setAttribute('data-value', first + '-' + last);
    }

    function select(key) {
      if (!byKey[key]) return false;
      selected = key;
      if (mirrors.selected) mirrors.selected.setAttribute('data-value', key);
      render();
      if (typeof opts.onSelect === 'function') opts.onSelect(key);
      return true;
    }

    function isMounted(key) { return !!mounted[key]; }

    function failNotFound(key) {
      var e = new Error('no row with key "' + key + '" in this collection');
      e._code = 'plugin.row_not_found';
      throw e;
    }
    function failNotMaterialised(key) {
      var e = new Error('row "' + key + '" exists and is not mounted; materialise it first');
      e._code = 'plugin.row_not_materialized';
      throw e;
    }

    var api = {
      /* ---- verbs ---- */

      /* G-4: the adopter owns the scroll. Idempotent: a row already on
         screen is a success that moves nothing. */
      materialize: function (args) {
        var key = args && args.row_id;
        var r = byKey[key];
        if (!r) failNotFound(key);
        if (isMounted(key)) return { ok: true, row_id: key, index: r.index, scrolled: false };
        var before = scroller.scrollTop;
        /* centre it, so the row is comfortably inside the viewport */
        var target = Math.max(0, (r.index * ROW_H) - (scroller.clientHeight / 2) + (ROW_H / 2));
        scroller.scrollTop = target;
        render();
        if (!isMounted(key)) failNotMaterialised(key);   /* never observed; fail closed anyway */
        return { ok: true, row_id: key, index: r.index, scrolled: scroller.scrollTop !== before };
      },

      /* G-3: the two codes. This is the assertion that matters. */
      openRow: function (args) {
        var key = args && args.row_id;
        if (!byKey[key]) failNotFound(key);
        if (!isMounted(key)) failNotMaterialised(key);
        var el = mounted[key];
        el.click();                      /* the real node, the real click */
        return { ok: true, row_id: key };
      },

      scrollToTop: function () { scroller.scrollTop = 0; render(); return { ok: true }; },

      clearSelection: function () {
        selected = null;
        if (mirrors.selected) mirrors.selected.setAttribute('data-value', '');
        render();
        return { ok: true };
      },

      /* ---- state ---- */
      rowCount: function () { return rows.length; },
      mountedCount: function () { return Object.keys(mounted).length; },
      mountedIds: function () { return Object.keys(mounted).map(idFor).sort(); },
      selectedRow: function () { return selected; },
      renderCount: function () { return renders; },

      /* ---- for the page / the runner, not part of the manifest ---- */
      _render: render,
      _isMounted: isMounted,
      _rowId: idFor,
      _total: rows.length
    };

    scroller.addEventListener('scroll', render, { passive: true });
    render();
    return api;
  }

  /* ---------------------------------------------------------------
     The manifest. Pure JSON, no function reference anywhere.
     --------------------------------------------------------------- */
  function buildManifest(watchedKeys) {
    var m = {
      slug: 'grid.invoices',
      label: 'Virtualised invoice grid',
      hint: 'Ten thousand rows over a virtualiser: a row id is valid while its node may not exist.',
      verbs: {
        'rows.materialize': {
          backend: 'sdk-call', handle: 'virtualgrid', path: 'materialize', mode: 'invoke',
          label: 'Bring a row into view',
          hint: 'Scrolls the collection until the row is mounted. Idempotent.',
          params: [
            { name: 'row_id', type: 'string', required: true, label: 'Row key',
              hint: 'The invoice number, e.g. INV-04000' }
          ]
        },
        'rows.open': {
          backend: 'sdk-call', handle: 'virtualgrid', path: 'openRow', mode: 'invoke',
          label: 'Open a row',
          hint: 'Selects the row. Fails with plugin.row_not_materialized when the row is not mounted, and with plugin.row_not_found when it does not exist.',
          params: [
            { name: 'row_id', type: 'string', required: true, label: 'Row key' }
          ]
        },
        'rows.scroll_top': {
          backend: 'sdk-call', handle: 'virtualgrid', path: 'scrollToTop', mode: 'invoke',
          label: 'Back to the first row'
        },
        'rows.clear_selection': {
          backend: 'sdk-call', handle: 'virtualgrid', path: 'clearSelection', mode: 'invoke',
          label: 'Clear the selection'
        }
      },
      state: {
        'rows.total': [
          { backend: 'sdk-call', handle: 'virtualgrid', path: 'rowCount', mode: 'invoke',
            label: 'Rows in the collection', unit: 'rows' }
        ],
        'rows.mounted': [
          { backend: 'sdk-call', handle: 'virtualgrid', path: 'mountedCount', mode: 'invoke',
            label: 'Rows currently mounted', unit: 'rows' },
          { backend: 'dom-mirror', selector: '[data-mirror="mounted"]', extract: 'attribute:data-value' }
        ],
        'rows.visible_range': [
          { backend: 'dom-mirror', selector: '[data-mirror="range"]', extract: 'attribute:data-value',
            label: 'First and last mounted index' }
        ],
        'rows.selected': [
          { backend: 'sdk-call', handle: 'virtualgrid', path: 'selectedRow', mode: 'invoke',
            label: 'Selected row key' },
          { backend: 'dom-mirror', selector: '[data-mirror="selected"]', extract: 'attribute:data-value' }
        ]
      },
      events: {
        /* A real event source that is not postMessage: the scroll
           container itself. addEventListener is detected (15.4). */
        'rows.scrolled': {
          backend: 'emitter-listen', handle: 'virtualgrid.el', event: 'scroll',
          observe: ['rows.visible_range'],
          label: 'The collection scrolled'
        }
      }
    };

    /* The two rows the demo exercises, declared both ways on purpose:
       with `root` (survives the unmount) and without (refuses while
       the node is absent). That is G-6. */
    watchedKeys.forEach(function (key) {
      m.state['rows.row.' + key] = [
        { backend: 'dom-mirror', selector: '[data-row-key="' + key + '"]',
          extract: 'attribute:data-amount',
          label: 'Amount of invoice ' + key, unit: 'currency' }
      ];
      m.events['rows.row.' + key + '.changed'] = {
        backend: 'synthetic-mutation',
        observe: ['rows.row.' + key],
        root: '[data-grid="invoices"]',
        throttle_ms: 50,
        label: 'Invoice ' + key + ' mounted or changed'
      };
      m.events['rows.row.' + key + '.changed_unrooted'] = {
        backend: 'synthetic-mutation',
        observe: ['rows.row.' + key],
        throttle_ms: 50,
        label: 'Same, with no root -- refuses while the row is not mounted'
      };
    });

    return m;
  }

  global.VirtualGridNacPlugin = {
    ROW_COUNT: ROW_COUNT,
    ROW_H: ROW_H,

    install: function (opts) {
      if (!global.NAC || typeof global.NAC.registerApiHandle !== 'function') {
        throw new Error('virtual-grid-nac-plugin needs NAC3 >= 2.6 (NAC.registerApiHandle)');
      }
      var api = makeGrid(opts);
      global.NAC.registerApiHandle('virtualgrid', api);
      global.NAC.registerApiHandle('virtualgrid.el', opts.scroller);
      global.NAC.registerPlugin('grid.invoices',
        buildManifest(opts.watch || ['INV-00001', 'INV-04000']));
      return api;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
