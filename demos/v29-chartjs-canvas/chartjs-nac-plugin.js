/* =====================================================================
   chartjs-nac-plugin.js -- a NAC3 plugin for a chart painted into a
   <canvas> by a REAL third-party library (Chart.js 4.4.7).

   WHY THIS ONE AS WELL. The other receipt for SPEC 15.12.8 is a
   drawing editor (demos/v29-excalidraw-canvas). This one is the
   commonest canvas in business software and the one with the least
   excuse: a chart carries numbers a person is meant to read, and
   paints every one of them into a bitmap. Today an agent cannot read
   a bar chart at all -- there is nothing to query. The index of the
   interior is what turns it back into data.

   It also crosses the two halves of the protocol: the DOM vocabulary
   has had `chart`, `chart-series` and `chart-point` since v2.2 (SPEC
   section 1), so the classes this plugin reports in its index are the
   words the specification already declares for the same concepts.

   Everything it uses is the published runtime surface:
     NAC.registerApiHandle(name, obj)   -- the live Chart instance,
                                           which never lands on window
     NAC.registerPlugin(slug, manifest) -- routing as pure JSON

   Chart.js is MIT, loaded from unpkg with a pinned SRI hash; no byte
   of it is vendored here. This file is Apache-2.0, like the runtime.
   ===================================================================== */

(function (global) {
  'use strict';

  var PALETTE = {
    blue:   '#1971c2',
    green:  '#2f9e44',
    amber:  '#e8590c',
    violet: '#6741d9',
    red:    '#c92a2a',
    grey:   '#495057'
  };

  function err(code, message) {
    var e = new Error(message);
    e._code = code;
    return e;
  }

  function slug(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '').slice(0, 40);
  }

  function makeGlue(chart) {

    function seriesName(ds, i) {
      return slug(ds.label || ('series_' + i));
    }

    function pointName(ds, i, j) {
      return seriesName(ds, i) + '_' + slug(chart.data.labels[j] || j);
    }

    /* The index of the interior. One entry per series and one per
       point, with the CLASS taken from the vocabulary the DOM half of
       this protocol already declares: chart-series and chart-point.
       The box is in canvas units and is declared as such in the
       manifest; the identity never is. */
    function index() {
      var out = [];
      chart.data.datasets.forEach(function (ds, i) {
        var visible = chart.isDatasetVisible(i);
        out.push({
          id: 'series:' + i,
          name: seriesName(ds, i),
          'class': 'chart-series',
          label: ds.label || '',
          colour: ds.backgroundColor,
          points: ds.data.length,
          in_viewport: visible
        });
        var meta = chart.getDatasetMeta(i);
        ds.data.forEach(function (value, j) {
          var el = meta.data[j] || {};
          out.push({
            id: 'point:' + i + ':' + j,
            name: pointName(ds, i, j),
            'class': 'chart-point',
            label: String(chart.data.labels[j]),
            series: seriesName(ds, i),
            value: value,
            box: {
              x: Math.round(el.x || 0), y: Math.round(el.y || 0),
              width: Math.round(el.width || 0), height: Math.round(el.height || 0)
            },
            in_viewport: visible
          });
        });
      });
      return out;
    }

    function findSeries(ref) {
      var want = String(ref == null ? '' : ref);
      var hit = -1;
      chart.data.datasets.forEach(function (ds, i) {
        if (seriesName(ds, i) === want || ('series:' + i) === want) hit = i;
      });
      if (hit === -1) {
        throw err('plugin.object_not_found',
          'no series named "' + want + '" in this chart; read objects.index for what is here');
      }
      return hit;
    }

    function findPoint(ref) {
      var want = String(ref == null ? '' : ref);
      var found = null;
      chart.data.datasets.forEach(function (ds, i) {
        ds.data.forEach(function (v, j) {
          if (pointName(ds, i, j) === want || ('point:' + i + ':' + j) === want) {
            found = { d: i, p: j };
          }
        });
      });
      if (!found) {
        throw err('plugin.object_not_found',
          'no point named "' + want + '" in this chart; read objects.index for what is here');
      }
      return found;
    }

    return {
      index: index,
      count: function () { return index().length; },
      type: function () { return chart.config.type; },

      active: function () {
        return (chart.getActiveElements() || []).map(function (a) {
          var ds = chart.data.datasets[a.datasetIndex];
          return pointName(ds, a.datasetIndex, a.index);
        });
      },

      /* Highlight one datum through the chart's own activation API --
         the same path a hover takes, without a pointer and without a
         coordinate. */
      highlight: function (args) {
        var at = findPoint((args || {}).object);
        if (!chart.isDatasetVisible(at.d)) {
          throw err('plugin.object_offscreen',
            'the point is in the chart and its series is hidden; call series.toggle first');
        }
        chart.setActiveElements([{ datasetIndex: at.d, index: at.p }]);
        var el = chart.getDatasetMeta(at.d).data[at.p];
        chart.tooltip.setActiveElements([{ datasetIndex: at.d, index: at.p }],
          { x: el.x, y: el.y });
        chart.update();
        return { object: args.object, active: true };
      },

      setValue: function (args) {
        args = args || {};
        var at = findPoint(args.object);
        var value = Number(args.value);
        if (!isFinite(value)) {
          throw err('invalid', 'point.set_value needs a finite number; got "' + args.value + '"');
        }
        chart.data.datasets[at.d].data[at.p] = value;
        chart.update();
        return { object: args.object, value: value };
      },

      toggle: function (args) {
        args = args || {};
        var i = findSeries(args.series);
        var next = args.visible == null ? !chart.isDatasetVisible(i) : !!args.visible;
        chart.setDatasetVisibility(i, next);
        chart.update();
        return { series: args.series, visible: next };
      },

      restyle: function (args) {
        args = args || {};
        var i = findSeries(args.series);
        var colour = PALETTE[args.colour || args.color];
        if (!colour) {
          throw err('invalid', 'colour must be one of ' + Object.keys(PALETTE).join(', '));
        }
        chart.data.datasets[i].backgroundColor = colour;
        chart.data.datasets[i].borderColor = colour;
        chart.update();
        return { series: args.series, colour: colour };
      }
    };
  }

  function buildManifest() {
    var colours = Object.keys(PALETTE);
    return {
      slug:  'chartjs.figure',
      label: 'Chart.js figure',
      hint:  'A real Chart.js 4.4.7 bar chart. Every number in it is painted into a bitmap: ' +
             'the DOM carries one <canvas> element and nothing else.',
      verbs: {
        'point.highlight': {
          backend: 'sdk-call', handle: 'chartjs.glue', path: 'highlight', mode: 'invoke',
          label: 'Highlight a datum',
          hint: 'Activates the point through the chart own API -- no pointer, no coordinate',
          params: [{ name: 'object', type: 'string', required: true, label: 'Point' }]
        },
        'point.set_value': {
          backend: 'sdk-call', handle: 'chartjs.glue', path: 'setValue', mode: 'invoke',
          label: 'Change the value of a datum',
          params: [
            { name: 'object', type: 'string', required: true, label: 'Point' },
            { name: 'value', type: 'number', required: true, label: 'Value', unit: 'units sold' }
          ]
        },
        'series.toggle': {
          backend: 'sdk-call', handle: 'chartjs.glue', path: 'toggle', mode: 'invoke',
          label: 'Show or hide a series',
          params: [
            { name: 'series', type: 'string', required: true, label: 'Series' },
            { name: 'visible', type: 'boolean', required: false, label: 'Visible' }
          ]
        },
        'series.restyle': {
          backend: 'sdk-call', handle: 'chartjs.glue', path: 'restyle', mode: 'invoke',
          label: 'Recolour a series',
          params: [
            { name: 'series', type: 'string', required: true, label: 'Series' },
            { name: 'colour', type: 'string', required: true, 'enum': colours, label: 'Colour' }
          ]
        }
      },
      state: {
        'objects.index': [
          { backend: 'sdk-call', handle: 'chartjs.glue', path: 'index', mode: 'invoke',
            label: 'Every series and every point, with its value and its box',
            unit: 'canvas units for the box' }
        ],
        'objects.count': [
          { backend: 'sdk-call', handle: 'chartjs.glue', path: 'count', mode: 'invoke',
            label: 'How many objects the figure carries' },
          { backend: 'dom-mirror', selector: '[data-mirror="objects"]', extract: 'attribute:data-value' }
        ],
        'active.names': [
          { backend: 'sdk-call', handle: 'chartjs.glue', path: 'active', mode: 'invoke',
            label: 'The points the chart has activated' }
        ],
        'chart.type': [
          { backend: 'sdk-call', handle: 'chartjs.glue', path: 'type', mode: 'invoke',
            label: 'The kind of figure this is' }
        ]
      },
      events: {
        /* Chart.js publishes its lifecycle through its own plugin
           hooks; the page registers one that dispatches on an
           EventTarget, and the manifest listens to it declaratively. */
        'figure.updated': {
          backend: 'emitter-listen',
          handle:  'chartjs.bus',
          event:   'figure-updated',
          observe: ['objects.count', 'active.names'],
          label:   'The figure was repainted'
        }
      }
    };
  }

  global.ChartJsNacPlugin = {
    palette: PALETTE,
    install: function (chart, bus) {
      if (!global.NAC || typeof global.NAC.registerApiHandle !== 'function') {
        throw new Error('chartjs-nac-plugin needs NAC3 >= 2.6 (NAC.registerApiHandle)');
      }
      var glue = makeGlue(chart);
      global.NAC.registerApiHandle('chartjs.chart', chart);
      global.NAC.registerApiHandle('chartjs.glue', glue);
      global.NAC.registerApiHandle('chartjs.bus', bus);
      global.NAC.registerPlugin('chartjs.figure', buildManifest());
      return glue;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
