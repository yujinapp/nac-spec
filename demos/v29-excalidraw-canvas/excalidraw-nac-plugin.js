/* =====================================================================
   excalidraw-nac-plugin.js -- a NAC3 plugin for a REAL drawing editor
   (Excalidraw 0.17.6), written the way a plugin living in ANOTHER
   repository would be written.

   WHY THIS FILE EXISTS. Section 15 is called "canvas + API surfaces"
   and its motivation names Collabora, Figma, Excalidraw and Miro --
   and until v2.11 the table of 15.12 did not have a row for any of
   them. The row is there now (15.12.8), and a row without a receipt
   is a promise. This is the receipt: a drawing editor this project
   does not control, driven end to end through the published runtime
   surface and nothing else.

     NAC.registerApiHandle(name, obj)   -- hand the runtime the live
                                           Excalidraw API, which never
                                           lands on window
     NAC.registerPlugin(slug, manifest) -- declare the routing as JSON

   No NAC3 internal is touched, no runtime function is imported, no
   byte of Excalidraw is vendored here.

   WHAT IT DEMONSTRATES, piece by 15.12.8 piece:

     1. THE INDEX OF THE INTERIOR. `objects.index` answers with one
        entry per object in the scene graph: identity, name, class,
        label, box in SCENE coordinates, style and whether it is
        inside the viewport. Nothing in that entry is a pixel.
     2. IDENTITY COMES FROM THE DATA. Every object this plugin creates
        carries its name in `customData.nac_name` -- part of the scene
        graph, serialised with the drawing, stable across repaint, pan,
        zoom and reorder. Never a position on screen.
     3. COORDINATES ARE ARGUMENTS, NEVER NAMES (15.12.2). `object.move`
        takes x and y in scene units; no verb is addressed by pixel.
     4. THE TWO REFUSALS. An object the index does not carry is
        `plugin.object_not_found`; an object that IS in the scene but
        outside the viewport is `plugin.object_offscreen` -- the same
        distinction 15.12.1 draws for a row that exists and is not
        painted.
     5. THE RASTER STAYS OUT. Nothing here reads the bitmap, and the
        one thing an agent cannot ask for is what a pixel looks like.

   Excalidraw is MIT, loaded from unpkg with a pinned SRI hash. This
   file and the page around it are Apache-2.0, like the runtime.
   ===================================================================== */

(function (global) {
  'use strict';

  /* The classes this plugin routes. An adopter's facade declares the
     vocabulary of its own application; the runtime stays agnostic.
     An arrow is not in the list on purpose: it is made with
     object.connect, which knows the two objects it joins. */
  var CLASSES = ['rectangle', 'ellipse', 'diamond', 'text'];

  var PALETTE = {
    blue:   { stroke: '#1971c2', fill: '#a5d8ff' },
    green:  { stroke: '#2f9e44', fill: '#b2f2bb' },
    amber:  { stroke: '#e8590c', fill: '#ffd8a8' },
    violet: { stroke: '#6741d9', fill: '#d0bfff' },
    red:    { stroke: '#c92a2a', fill: '#ffc9c9' },
    grey:   { stroke: '#495057', fill: '#e9ecef' }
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

  /* ---------------------------------------------------------------
     The glue: the adopter's facade over Excalidraw. Everything the
     library does not expose as one call lives here. The runtime
     reaches it as a registered handle, exactly like the API itself.
     --------------------------------------------------------------- */
  function makeGlue(api, lib, container) {

    function live() {
      return api.getSceneElements().filter(function (e) { return !e.isDeleted; });
    }

    function boundTextOf(el) {
      var bound = (el.boundElements || []).filter(function (b) { return b.type === 'text'; })[0];
      if (!bound) return null;
      return live().filter(function (e) { return e.id === bound.id; })[0] || null;
    }

    /* The text of a label travels in TWO forms and they are not the
       same string. Excalidraw re-lays out the text of a bound label
       to the width of its container and stores the LAID-OUT form in
       `text`, keeping what the author typed in `originalText`: a
       label written as "Approved + notified" into a 200-unit-wide box
       reads back from `text` as the same words broken over two lines,
       with a newline where the second space was. Measured 2026-11-30
       while building the canvas studio (PND-179).

       Owner decision D-40 (2026-11-30): the index publishes BOTH.
       `label` is what was typed -- the DATA -- and `label_wrapped`
       appears only when the application laid it out differently,
       which is the one case where the second field is information
       rather than noise.

       Which of the two feeds the NAME is not a preference: 15.12.8
       rule 3 says identity comes from the data and never from the
       screen, so nameOf() reads the typed form. Reading the laid-out
       form instead would make an object's automatic name depend on
       the width of its own box the first time a single word is wider
       than the box -- the exact drift that rule forbids. */
    function textPairOf(el) {
      var src = el.type === 'text' ? el : boundTextOf(el);
      if (!src) return { typed: '', laid_out: '' };
      var laid = src.text || '';
      return {
        typed: src.originalText != null ? src.originalText : laid,
        laid_out: laid
      };
    }

    function labelOf(el) {
      return textPairOf(el).typed;
    }

    function nameOf(el) {
      var declared = el.customData && el.customData.nac_name;
      if (declared) return declared;
      var lbl = labelOf(el);
      return lbl ? slug(lbl) : el.type + '_' + el.id.slice(0, 4);
    }

    /* An element the plugin addresses. Bound text elements are NOT
       addressable on their own: they are the label of their container,
       and an agent that could move a label out of its box would be
       operating a thing the application does not consider an object. */
    function addressable() {
      var all = live();
      var boundIds = {};
      all.forEach(function (e) {
        (e.boundElements || []).forEach(function (b) {
          if (b.type === 'text') boundIds[b.id] = true;
        });
      });
      return all.filter(function (e) { return !boundIds[e.id]; });
    }

    /* Is the object inside what the user can see right now? Scene
       coordinates and the viewport both come from the library; this
       function reads no pixel. */
    function inViewport(el) {
      var st = api.getAppState();
      var zoom = (st.zoom && st.zoom.value) || 1;
      var w = container.clientWidth, h = container.clientHeight;
      var left = -st.scrollX, top = -st.scrollY;
      var right = left + w / zoom, bottom = top + h / zoom;
      return !(el.x > right || el.x + (el.width || 0) < left ||
               el.y > bottom || el.y + (el.height || 0) < top);
    }

    function entry(el) {
      var cd = el.customData || {};
      var tx = textPairOf(el);
      var e = {
        id: el.id,
        name: nameOf(el),
        class: el.type,
        label: tx.typed,
        box: {
          x: Math.round(el.x), y: Math.round(el.y),
          width: Math.round(el.width || 0), height: Math.round(el.height || 0)
        },
        stroke: el.strokeColor,
        fill: el.backgroundColor,
        angle: Math.round((el.angle || 0) * 1000) / 1000,
        selected: !!(api.getAppState().selectedElementIds || {})[el.id],
        in_viewport: inViewport(el)
      };
      /* An arrow is a relation: the index names both of its ends, so
         an agent can read the SHAPE of the diagram and not only its
         contents. The two ends are names, never coordinates. */
      if (cd.nac_from) e.from = cd.nac_from;
      if (cd.nac_to) e.to = cd.nac_to;
      /* Present only when the application laid the text out
         differently from the way it was typed (D-40). An index that
         repeats the same string in two fields for every object
         teaches its reader to ignore the second one. */
      if (tx.laid_out !== tx.typed) e.label_wrapped = tx.laid_out;
      return e;
    }

    function find(ref) {
      var want = String(ref == null ? '' : ref);
      var hit = addressable().filter(function (e) {
        return e.id === want || nameOf(e) === want;
      })[0];
      if (!hit) {
        throw err('plugin.object_not_found',
          'no object named "' + want + '" in this scene; read objects.index for what is here');
      }
      return hit;
    }

    /* Replace a set of elements in the scene, keeping every other
       element byte-identical. updateScene takes the whole list, so a
       verb that touched one object must hand back all of them. */
    function commit(changes) {
      var byId = {};
      changes.forEach(function (c) { byId[c.id] = c; });
      var next = api.getSceneElements().map(function (e) {
        return byId[e.id] ? byId[e.id] : e;
      });
      api.updateScene({ elements: next });
    }

    function appendElements(created) {
      api.updateScene({ elements: api.getSceneElements().concat(created) });
    }

    /* updateScene applies the SCENE synchronously but the APP STATE
       -- scroll and selection -- on the component's next render.
       Measured, not assumed: a select issued right after a scroll
       read the scroll the user had before. So the two verbs that
       touch app state return when the application has really applied
       the change, and a verb that cannot confirm fails instead of
       reporting a success nobody can see. */
    function waitForState(predicate, what) {
      return new Promise(function (resolve, reject) {
        var tries = 0;
        (function poll() {
          var st;
          try { st = api.getAppState(); } catch (e) { reject(e); return; }
          if (predicate(st)) { resolve(st); return; }
          if (++tries > 60) {
            reject(err('plugin.not_applied',
              'the editor did not apply ' + what + ' within a second'));
            return;
          }
          setTimeout(poll, 16);
        })();
      });
    }

    /* Arrows this plugin created declare the two objects they join in
       their own customData, so the facade can re-route them when an
       endpoint moves. The library binds arrows when a HUMAN drags; an
       adopter driving the scene programmatically does this itself,
       and doing it here is what keeps the picture honest. */
    function edgePoints(from, to) {
      var fc = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
      var tc = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
      var dx = tc.x - fc.x, dy = tc.y - fc.y;
      var start, end, gap = 8;
      if (Math.abs(dx) >= Math.abs(dy)) {
        var sx = dx >= 0 ? from.x + from.width + gap : from.x - gap;
        var ex = dx >= 0 ? to.x - gap : to.x + to.width + gap;
        start = { x: sx, y: fc.y }; end = { x: ex, y: tc.y };
      } else {
        var sy = dy >= 0 ? from.y + from.height + gap : from.y - gap;
        var ey = dy >= 0 ? to.y - gap : to.y + to.height + gap;
        start = { x: fc.x, y: sy }; end = { x: tc.x, y: ey };
      }
      return { start: start, end: end };
    }

    function rerouteArrows() {
      var all = live();
      var changed = [];
      all.forEach(function (a) {
        var cd = a.customData || {};
        if (a.type !== 'arrow' || !cd.nac_from || !cd.nac_to) return;
        var from = all.filter(function (e) { return nameOf(e) === cd.nac_from; })[0];
        var to   = all.filter(function (e) { return nameOf(e) === cd.nac_to; })[0];
        if (!from || !to) return;
        var p = edgePoints(from, to);
        changed.push(lib.newElementWith(a, {
          x: p.start.x, y: p.start.y,
          width: p.end.x - p.start.x, height: p.end.y - p.start.y,
          points: [[0, 0], [p.end.x - p.start.x, p.end.y - p.start.y]]
        }));
      });
      if (changed.length) commit(changed);
      return changed.length;
    }

    var glue = {
      classes: CLASSES,
      palette: Object.keys(PALETTE),

      /* ---- the index of the interior (15.12.8) ---- */
      index: function () {
        return addressable().map(entry);
      },
      count: function () {
        return addressable().length;
      },
      selection: function () {
        var sel = api.getAppState().selectedElementIds || {};
        return addressable().filter(function (e) { return sel[e.id]; }).map(nameOf);
      },
      sceneVersion: function () {
        return lib.getSceneVersion(api.getSceneElements());
      },

      /* ---- the verbs ---- */
      create: function (args) {
        args = args || {};
        var cls = args['class'];
        if (CLASSES.indexOf(cls) === -1) {
          throw err('invalid', 'class must be one of ' + CLASSES.join(', ') + '; got "' + cls + '"');
        }
        var name = slug(args.name || args.label || cls);
        if (!name) throw err('invalid', 'an object needs a name, or a label to derive one from');
        var clash = addressable().filter(function (e) { return nameOf(e) === name; })[0];
        if (clash) {
          throw err('plugin.name_taken', 'this scene already has an object named "' + name + '"');
        }
        var colour = PALETTE[args.colour || args.color || 'blue'] || PALETTE.blue;
        var skeleton = {
          type: cls,
          x: Number(args.x || 0),
          y: Number(args.y || 0),
          strokeColor: colour.stroke,
          backgroundColor: colour.fill,
          fillStyle: 'solid',
          strokeWidth: 2,
          roughness: 1,
          customData: { nac_name: name }
        };
        if (cls === 'text') {
          skeleton.text = String(args.label || name);
          skeleton.fontSize = Number(args.font_size || 20);
        } else {
          skeleton.width = Number(args.width || 200);
          skeleton.height = Number(args.height || 90);
          if (args.label) skeleton.label = { text: String(args.label), fontSize: 20 };
        }
        var created = lib.convertToExcalidrawElements([skeleton]);
        /* convertToExcalidrawElements returns the container AND its
           bound text; only the container carries the name. */
        appendElements(created);
        return { name: name, id: created[0].id, 'class': cls };
      },

      connect: function (args) {
        args = args || {};
        var from = find(args.from), to = find(args.to);
        var name = slug(args.name || (nameOf(from) + '_to_' + nameOf(to)));
        var p = edgePoints(from, to);
        var skeleton = {
          type: 'arrow',
          x: p.start.x, y: p.start.y,
          width: p.end.x - p.start.x, height: p.end.y - p.start.y,
          points: [[0, 0], [p.end.x - p.start.x, p.end.y - p.start.y]],
          strokeColor: '#343a40',
          strokeWidth: 2,
          customData: { nac_name: name, nac_from: nameOf(from), nac_to: nameOf(to) }
        };
        if (args.label) skeleton.label = { text: String(args.label), fontSize: 16 };
        var created = lib.convertToExcalidrawElements([skeleton]);
        appendElements(created);
        return { name: name, id: created[0].id, from: nameOf(from), to: nameOf(to) };
      },

      move: function (args) {
        args = args || {};
        var el = find(args.object);
        var x = args.x != null ? Number(args.x) : el.x + Number(args.dx || 0);
        var y = args.y != null ? Number(args.y) : el.y + Number(args.dy || 0);
        var dx = x - el.x, dy = y - el.y;
        var changes = [lib.newElementWith(el, { x: x, y: y })];
        var txt = boundTextOf(el);
        if (txt) changes.push(lib.newElementWith(txt, { x: txt.x + dx, y: txt.y + dy }));
        commit(changes);
        rerouteArrows();
        return { object: nameOf(el), x: x, y: y };
      },

      resize: function (args) {
        args = args || {};
        var el = find(args.object);
        var w = args.width != null ? Number(args.width) : el.width;
        var h = args.height != null ? Number(args.height) : el.height;
        commit([lib.newElementWith(el, { width: w, height: h })]);
        rerouteArrows();
        return { object: nameOf(el), width: w, height: h };
      },

      style: function (args) {
        args = args || {};
        var el = find(args.object);
        var patch = {};
        if (args.colour || args.color) {
          var colour = PALETTE[args.colour || args.color];
          if (!colour) {
            throw err('invalid', 'colour must be one of ' + Object.keys(PALETTE).join(', '));
          }
          patch.strokeColor = colour.stroke;
          patch.backgroundColor = colour.fill;
        }
        if (args.stroke_width != null) patch.strokeWidth = Number(args.stroke_width);
        if (args.angle != null) patch.angle = Number(args.angle);
        if (!Object.keys(patch).length) {
          throw err('invalid', 'object.style was called with nothing to change');
        }
        commit([lib.newElementWith(el, patch)]);
        return { object: nameOf(el), applied: Object.keys(patch) };
      },

      /* Rewriting a label is not "set a string": the text of a label
         is laid out by the application, and a longer word that keeps
         the old width spills out of its box. So the facade hands the
         work back to the library -- it rebuilds the object through
         convertToExcalidrawElements, which is the same layout the
         application uses when a human types. The library's handle
         (`id`) changes; the NAME does not, and the name is the
         identity 15.12.8 asks for. */
      relabel: function (args) {
        args = args || {};
        var el = find(args.object);
        var text = String(args.text == null ? '' : args.text);
        if (el.type !== 'text' && !boundTextOf(el) && el.type !== 'arrow') {
          throw err('plugin.object_has_no_label',
            'the object "' + nameOf(el) + '" carries no label to rewrite');
        }
        var skeleton = {
          type: el.type,
          x: el.x, y: el.y,
          strokeColor: el.strokeColor,
          backgroundColor: el.backgroundColor,
          fillStyle: el.fillStyle,
          strokeWidth: el.strokeWidth,
          roughness: el.roughness,
          angle: el.angle,
          customData: el.customData
        };
        if (el.type === 'text') {
          skeleton.text = text;
          skeleton.fontSize = el.fontSize;
        } else {
          skeleton.width = el.width;
          skeleton.height = el.height;
          if (el.type === 'arrow') skeleton.points = el.points;
          skeleton.label = { text: text, fontSize: 20 };
        }
        var drop = {};
        drop[el.id] = true;
        var old = boundTextOf(el);
        if (old) drop[old.id] = true;
        var rebuilt = lib.convertToExcalidrawElements([skeleton]);
        api.updateScene({
          elements: api.getSceneElements()
            .filter(function (e) { return !drop[e.id]; })
            .concat(rebuilt)
        });
        rerouteArrows();
        return { object: nameOf(el), label: text, id: rebuilt[0].id };
      },

      select: function (args) {
        args = args || {};
        var el = find(args.object);
        if (!inViewport(el)) {
          throw err('plugin.object_offscreen',
            'the object "' + nameOf(el) + '" is in the scene but outside the viewport; ' +
            'call view.fit first');
        }
        var ids = {};
        ids[el.id] = true;
        api.updateScene({ appState: { selectedElementIds: ids } });
        return waitForState(function (st) {
          return !!(st.selectedElementIds || {})[el.id];
        }, 'the selection').then(function () {
          return { object: nameOf(el), selected: true };
        });
      },

      remove: function (args) {
        args = args || {};
        var el = find(args.object);
        var drop = {};
        drop[el.id] = true;
        var txt = boundTextOf(el);
        if (txt) drop[txt.id] = true;
        api.updateScene({
          elements: api.getSceneElements().filter(function (e) { return !drop[e.id]; })
        });
        rerouteArrows();
        return { object: nameOf(el), removed: true };
      },

      clear: function () {
        var n = addressable().length;
        api.updateScene({ elements: [] });
        return { removed: n };
      },

      fit: function () {
        var n = live().length;
        api.scrollToContent(live(), { fitToContent: true });
        /* Same deferred app state as the scroll, and the same reason
           for waiting: a verb that returns before the viewport moved
           hands the agent a view it does not have yet. This one
           resolves either way -- "everything fits" is the editor's
           judgement, not a promise this facade can make. */
        return new Promise(function (resolve) {
          var tries = 0;
          (function poll() {
            var all = addressable();
            if (!all.length || all.every(inViewport) || ++tries > 40) {
              resolve({ fitted: n, visible: all.filter(inViewport).length });
              return;
            }
            setTimeout(poll, 16);
          })();
        });
      },

      scrollTo: function (args) {
        args = args || {};
        var x = Number(args.x || 0), y = Number(args.y || 0);
        api.updateScene({ appState: { scrollX: -x, scrollY: -y } });
        return waitForState(function (st) {
          return Math.abs(st.scrollX + x) < 1 && Math.abs(st.scrollY + y) < 1;
        }, 'the scroll').then(function () {
          return { x: x, y: y };
        });
      }
    };

    return glue;
  }

  /* ---------------------------------------------------------------
     The manifest. Pure JSON -- no function reference anywhere in it.
     --------------------------------------------------------------- */
  function buildManifest() {
    var colours = Object.keys(PALETTE);
    return {
      slug:  'excalidraw.scene',
      label: 'Excalidraw drawing',
      hint:  'A real Excalidraw 0.17.6 board. Its interior is a scene graph painted into a canvas: ' +
             'not one node of it is in the DOM, and none of it is reachable except through this contract.',
      verbs: {
        'object.create': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'create', mode: 'invoke',
          label: 'Draw an object',
          hint: 'Adds one object to the scene and gives it a name that travels with the drawing',
          params: [
            { name: 'name', type: 'string', required: false, label: 'Name',
              hint: 'How an agent will address it later; derived from the label when absent' },
            { name: 'class', type: 'string', required: true, 'enum': CLASSES, label: 'Class' },
            { name: 'label', type: 'string', required: false, label: 'Label' },
            { name: 'x', type: 'number', required: false, unit: 'scene units', label: 'X' },
            { name: 'y', type: 'number', required: false, unit: 'scene units', label: 'Y' },
            { name: 'width', type: 'number', required: false, unit: 'scene units', min: 1, max: 4000 },
            { name: 'height', type: 'number', required: false, unit: 'scene units', min: 1, max: 4000 },
            { name: 'colour', type: 'string', required: false, 'enum': colours, label: 'Colour' }
          ]
        },
        'object.connect': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'connect', mode: 'invoke',
          label: 'Join two objects with an arrow',
          hint: 'The arrow remembers both ends and is re-routed when either one moves',
          params: [
            { name: 'from', type: 'string', required: true, label: 'From' },
            { name: 'to', type: 'string', required: true, label: 'To' },
            { name: 'label', type: 'string', required: false, label: 'Label on the arrow' }
          ]
        },
        'object.move': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'move', mode: 'invoke',
          label: 'Move an object',
          hint: 'Coordinates are scene units and travel as arguments, never as a name (15.12.2)',
          params: [
            { name: 'object', type: 'string', required: true, label: 'Object' },
            { name: 'x', type: 'number', required: false, unit: 'scene units' },
            { name: 'y', type: 'number', required: false, unit: 'scene units' },
            { name: 'dx', type: 'number', required: false, unit: 'scene units' },
            { name: 'dy', type: 'number', required: false, unit: 'scene units' }
          ]
        },
        'object.resize': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'resize', mode: 'invoke',
          label: 'Resize an object',
          params: [
            { name: 'object', type: 'string', required: true },
            { name: 'width', type: 'number', required: false, unit: 'scene units', min: 1, max: 4000 },
            { name: 'height', type: 'number', required: false, unit: 'scene units', min: 1, max: 4000 }
          ]
        },
        'object.style': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'style', mode: 'invoke',
          label: 'Restyle an object',
          hint: 'Colour comes from the palette this application declares, never as a raw pixel value',
          params: [
            { name: 'object', type: 'string', required: true },
            { name: 'colour', type: 'string', required: false, 'enum': colours },
            { name: 'stroke_width', type: 'number', required: false, min: 1, max: 8 },
            { name: 'angle', type: 'number', required: false, unit: 'radians', min: -6.3, max: 6.3 }
          ]
        },
        'object.label': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'relabel', mode: 'invoke',
          label: 'Rewrite the label of an object',
          params: [
            { name: 'object', type: 'string', required: true },
            { name: 'text', type: 'string', required: true }
          ]
        },
        'object.select': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'select', mode: 'invoke',
          label: 'Select an object',
          hint: 'Refuses with plugin.object_offscreen when the object is in the scene but out of view',
          params: [{ name: 'object', type: 'string', required: true }]
        },
        'object.delete': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'remove', mode: 'invoke',
          label: 'Delete an object',
          params: [{ name: 'object', type: 'string', required: true }]
        },
        'scene.clear': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'clear', mode: 'invoke',
          label: 'Empty the board'
        },
        'view.fit': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'fit', mode: 'invoke',
          label: 'Fit the whole drawing in the viewport'
        },
        'view.scroll_to': {
          backend: 'sdk-call', handle: 'excalidraw.glue', path: 'scrollTo', mode: 'invoke',
          label: 'Scroll the viewport to a point of the scene',
          params: [
            { name: 'x', type: 'number', required: true, unit: 'scene units' },
            { name: 'y', type: 'number', required: true, unit: 'scene units' }
          ]
        }
      },
      state: {
        /* THE INDEX OF THE INTERIOR. One entry per object: identity,
           name, class, label, box in scene units, style, selection and
           whether it is inside the viewport. This is the whole of
           15.12.8 -- an agent enumerates a canvas by reading this, not
           by walking a tree that has no nodes to walk. */
        'objects.index': [
          { backend: 'sdk-call', handle: 'excalidraw.glue', path: 'index', mode: 'invoke',
            label: 'Every object in the scene, with its identity and its box' }
        ],
        'objects.count': [
          { backend: 'sdk-call', handle: 'excalidraw.glue', path: 'count', mode: 'invoke',
            label: 'How many objects the scene carries' },
          { backend: 'dom-mirror', selector: '[data-mirror="objects"]', extract: 'attribute:data-value' }
        ],
        'selection.names': [
          { backend: 'sdk-call', handle: 'excalidraw.glue', path: 'selection', mode: 'invoke',
            label: 'The objects the editor has selected' }
        ],
        'scene.version': [
          { backend: 'sdk-call', handle: 'excalidraw.glue', path: 'sceneVersion', mode: 'invoke',
            label: 'The version the library itself stamps on the scene' }
        ]
      },
      events: {
        /* Excalidraw publishes change as a PROP CALLBACK, not as an
           emitter -- measured, and declared here rather than hidden:
           the adopter's facade turns that callback into an EventTarget
           and the manifest listens to it declaratively. The event is
           still the application's own; what the facade supplies is the
           shape, which is exactly the work 15.3 expects of a plugin. */
        'scene.changed': {
          backend: 'emitter-listen',
          handle:  'excalidraw.bus',
          event:   'scene-changed',
          observe: ['objects.count', 'scene.version'],
          label:   'The drawing changed'
        },
        'objects.count.changed': {
          backend: 'synthetic-mutation',
          observe: ['objects.count'],
          root:    '[data-grid="scene-mirror"]',
          throttle_ms: 50,
          label:   'The number of objects on the board changed'
        }
      }
    };
  }

  global.ExcalidrawNacPlugin = {
    classes: CLASSES,
    palette: PALETTE,

    /* api: the excalidrawAPI handed over by the component.
       lib: the ExcalidrawLib UMD namespace.
       container: the element the editor is mounted into.
       bus: an EventTarget the page dispatches 'scene-changed' on. */
    install: function (api, lib, container, bus) {
      if (!global.NAC || typeof global.NAC.registerApiHandle !== 'function') {
        throw new Error('excalidraw-nac-plugin needs NAC3 >= 2.6 (NAC.registerApiHandle)');
      }
      var glue = makeGlue(api, lib, container);
      global.NAC.registerApiHandle('excalidraw.api', api);
      global.NAC.registerApiHandle('excalidraw.glue', glue);
      global.NAC.registerApiHandle('excalidraw.bus', bus);
      global.NAC.registerPlugin('excalidraw.scene', buildManifest());
      return glue;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
