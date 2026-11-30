/* =====================================================================
   studioPlugin.js -- the SECOND plugin of this page.

   WHY A SECOND ONE. demos/v29-excalidraw-canvas/excalidraw-nac-plugin.js
   is the published receipt for SPEC 15.12.8 and it is not touched here
   (working agreement rule 7): it already routes the interior of the
   drawing -- create, connect, move, resize, style, label, select,
   delete, and the index that makes all of them addressable.

   What a HUMAN watching the screen needs on top of that is a different
   set of concerns, so they live in their own manifest under their own
   slug:

     object.stroke trace a PATH and give what it drew a name. This is
                   the verb that lets somebody who cannot hold a mouse
                   draw one: the sentence ("draw a mouse") is turned
                   into geometry by something OUTSIDE the protocol --
                   src/figures.js stands in for it here -- and what
                   arrives is a description, never an expression to
                   evaluate. What it traces stays addressable by name,
                   which is what a generated image can never offer
     tool.select   pick a tool in the editor's REAL toolbar, so the
                   watcher sees the agent reach for the brush before
                   it paints -- the thing a screenshot-driven agent
                   has to do by clicking a pixel
     object.name   give a durable name to an object that does not have
                   one yet (a stroke the HUMAN drew by hand), so an
                   agent can address it afterwards. The name goes into
                   customData, which is part of the drawing: that is
                   why it survives the round trip below
     scene.save    serialise the drawing to a named slot
     scene.open    bring a slot back
     scene.forget  drop a slot

   The save/open pair is the point of the whole studio: a drawing is
   saved, the board is WIPED, the drawing comes back, and the names the
   agent held still address the same objects. Identity came from the
   data and never from the screen -- which is a claim you can read in
   15.12.8 and watch happen here.

   It resolves names through the OTHER plugin's facade (glue.index()),
   so there is exactly one producer of object names on this page.

   Apache-2.0, like the runtime.
   ===================================================================== */

export const SLOT_PREFIX = 'nac3.canvas-studio.scene.';

export const TOOLS = [
  'selection', 'rectangle', 'diamond', 'ellipse',
  'arrow', 'line', 'freedraw', 'text', 'eraser'
];

/* The inks a stroke can be drawn with. A stroke is a LINE, so only
   the stroke colour is offered: a freehand path with a fill is a shape
   somebody else meant to draw. The names match the other plugin's
   palette, so object.style keeps working on anything drawn here. */
export const INKS = {
  ink: '#1e1e1e', blue: '#1971c2', green: '#2f9e44', amber: '#e8590c',
  violet: '#6741d9', red: '#c92a2a', grey: '#495057'
};

/* The five operations a path is made of, and the ceilings. The caps
   are not decoration: a path arrives from OUTSIDE this application --
   that is the whole point of object.stroke -- so the grammar refuses
   a composition that would hang the editor instead of trying it. */
export const PATH_OPS = ['line', 'polyline', 'arc', 'ellipse', 'wave'];
const MAX_OPS = 48;
const MAX_POINTS = 4000;
const LIMIT = 1e6;

function err(code, message) {
  const e = new Error(message);
  e._code = code;
  return e;
}

/* ---------------------------------------------------------------
   THE FLATTENER -- the only place a formula becomes points.

   It takes the declarative path (see src/figures.js for the grammar
   and for who writes one) and returns absolute scene coordinates. It
   evaluates nothing: every op is a fixed shape with numbers in it, so
   there is no expression to run and nothing to smuggle in. A path it
   does not understand is REFUSED by name, never drawn half way.
   --------------------------------------------------------------- */
function num(value, what) {
  const n = Number(value);
  if (!isFinite(n) || Math.abs(n) > LIMIT) {
    throw err('invalid', what + ' must be a finite number within +/-' + LIMIT + '; got ' + value);
  }
  return n;
}

function pointOf(value, what) {
  if (!Array.isArray(value) || value.length !== 2) {
    throw err('invalid', what + ' must be a pair [x, y]');
  }
  return [num(value[0], what + ' x'), num(value[1], what + ' y')];
}

/* How finely a curve is walked. Proportional to its size, so a small
   eye is not 180 points and a big body is not a hexagon. */
function steps(span, min, max) {
  return Math.max(min, Math.min(max, Math.round(Math.abs(span) / 5)));
}

/* A straight run is walked in small steps instead of being handed
   over as its two ends, and the reason is measured rather than
   stylistic: this editor draws a stroke the way a brush draws one,
   smoothing the path between the points it is given. A rectangle
   described by its four corners came back as a blob -- four points
   spread over nine hundred units is a spline, not a wall. Dense
   points along the run keep the run straight and leave the corner
   where the composition put it. */
function walk(from, to, out) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const n = Math.max(1, Math.min(400, Math.round(Math.sqrt(dx * dx + dy * dy) / 5)));
  for (let i = 1; i <= n; i++) out.push([from[0] + dx * (i / n), from[1] + dy * (i / n)]);
}

function flattenOp(op, index) {
  const where = 'path step ' + (index + 1);
  if (!op || typeof op !== 'object') throw err('invalid', where + ' is not an operation');
  const kind = String(op.op || '');
  if (PATH_OPS.indexOf(kind) === -1) {
    throw err('invalid', where + ': this application draws ' + PATH_OPS.join(', ')
      + '; it does not know "' + kind + '"');
  }
  const out = [];

  if (kind === 'line') {
    const from = pointOf(op.from, where + ' from');
    out.push(from);
    walk(from, pointOf(op.to, where + ' to'), out);
    return out;
  }

  if (kind === 'polyline') {
    const pts = op.points;
    if (!Array.isArray(pts) || pts.length < 2) {
      throw err('invalid', where + ': a polyline needs at least two points');
    }
    const corners = pts.map((p, i) => pointOf(p, where + ' point ' + (i + 1)));
    if (op.close) corners.push(corners[0].slice());
    out.push(corners[0]);
    for (let i = 1; i < corners.length; i++) walk(corners[i - 1], corners[i], out);
    return out;
  }

  if (kind === 'arc' || kind === 'ellipse') {
    const c = pointOf(op.center, where + ' center');
    let rx, ry;
    if (op.radii != null) {
      const r = pointOf(op.radii, where + ' radii');
      rx = r[0]; ry = r[1];
    } else {
      rx = ry = num(op.radius, where + ' radius');
    }
    if (rx <= 0 || ry <= 0) throw err('invalid', where + ': a radius must be positive');
    const from = kind === 'ellipse' ? 0 : num(op.from, where + ' from');
    const to = kind === 'ellipse' ? 360 : num(op.to, where + ' to');
    const n = steps((Math.abs(rx) + Math.abs(ry)) * Math.abs(to - from) / 90, 10, 180);
    for (let i = 0; i <= n; i++) {
      const t = (from + (to - from) * (i / n)) * Math.PI / 180;
      out.push([c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)]);
    }
    return out;
  }

  /* wave: the one op that is not a straight shape, and the reason the
     grammar has it -- a tail, a wisp of smoke, a wire. The line from
     "from" to "to" is the spine; the amplitude swings around it. */
  const a = pointOf(op.from, where + ' from');
  const b = pointOf(op.to, where + ' to');
  const amp = num(op.amplitude == null ? 20 : op.amplitude, where + ' amplitude');
  const cycles = num(op.cycles == null ? 1 : op.cycles, where + ' cycles');
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) throw err('invalid', where + ': a wave needs two different ends');
  const nx = -dy / len, ny = dx / len;
  const n = steps(len + Math.abs(amp) * 4, 24, 240);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const swing = amp * Math.sin(u * Math.PI * 2 * cycles);
    out.push([a[0] + dx * u + nx * swing, a[1] + dy * u + ny * swing]);
  }
  return out;
}

function flattenPath(path) {
  const ops = Array.isArray(path) ? path : [path];
  if (ops.length === 0) throw err('invalid', 'object.stroke needs a path with at least one step');
  if (ops.length > MAX_OPS) {
    throw err('plugin.path_too_long',
      'a stroke takes at most ' + MAX_OPS + ' steps; this one has ' + ops.length
      + ' -- split it into parts, which is what makes them addressable anyway');
  }
  let pts = [];
  ops.forEach((op, i) => { pts = pts.concat(flattenOp(op, i)); });
  if (pts.length > MAX_POINTS) {
    throw err('plugin.path_too_long',
      'this path walks to ' + pts.length + ' points and the ceiling is ' + MAX_POINTS);
  }
  const distinct = pts.filter((p, i) => i === 0
    || Math.abs(p[0] - pts[i - 1][0]) > 0.01 || Math.abs(p[1] - pts[i - 1][1]) > 0.01);
  if (distinct.length < 2) {
    throw err('invalid', 'this path does not move anywhere, so there is nothing to draw');
  }
  return pts;
}

function slotKey(slot) {
  return SLOT_PREFIX + String(slot);
}

function readSlot(slot) {
  let raw = null;
  try { raw = window.localStorage.getItem(slotKey(slot)); } catch (e) { raw = null; }
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function listSlots() {
  const out = [];
  let n = 0;
  try { n = window.localStorage.length; } catch (e) { return out; }
  for (let i = 0; i < n; i++) {
    const key = window.localStorage.key(i);
    if (!key || key.indexOf(SLOT_PREFIX) !== 0) continue;
    const slot = key.slice(SLOT_PREFIX.length);
    const payload = readSlot(slot);
    if (!payload) continue;
    out.push({
      slot,
      /* The count a human recognises is the number of ADDRESSABLE
         objects -- the same number objects.index answers with -- not
         the number of raw elements, which also carries every bound
         label. The names are stored with the drawing, so the drawer
         can report it without reopening anything. */
      objects: (payload.names || []).length,
      names: (payload.names || []).slice(0, 40),
      saved_at: payload.saved_at || null,
      bytes: (window.localStorage.getItem(key) || '').length
    });
  }
  return out.sort((a, b) => (a.slot < b.slot ? -1 : 1));
}

/* The glue of the studio: everything the editor does not expose as one
   call. Same shape as the other plugin's facade, for the same reason --
   the runtime reaches it as a registered handle and nothing more. */
function makeStudioGlue(api, lib, glue, counters) {
  function waitFor(predicate, what) {
    return new Promise((resolve, reject) => {
      let tries = 0;
      (function poll() {
        let st;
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

  function byName(name) {
    const hit = glue.index().filter((e) => e.name === String(name))[0];
    if (!hit) {
      throw err('plugin.object_not_found',
        'no object in this scene is named "' + name + '"');
    }
    return hit;
  }

  return {
    /* ---- states ---- */
    activeTool() {
      const st = api.getAppState();
      return (st.activeTool && st.activeTool.type) || 'selection';
    },
    saves() { return listSlots(); },
    /* How many times a HUMAN pointer went down on the drawing surface.
       The studio shows it so "the agent did this, not me" is a number
       on screen and not a promise in a README. */
    handPointerDowns() { return counters.handPointerDowns; },

    /* ---- verbs ---- */
    selectTool(args) {
      const tool = String((args && args.tool) || '');
      if (TOOLS.indexOf(tool) === -1) {
        return Promise.reject(err('invalid',
          'this application declares these tools: ' + TOOLS.join(', ')));
      }
      api.setActiveTool({ type: tool });
      return waitFor((st) => st.activeTool && st.activeTool.type === tool,
        'the tool change').then(() => ({ tool: tool }));
    },

    /* ---- object.stroke: a formula becomes a drawing ----------------

       The verb that lets somebody who cannot hold a mouse draw one.
       It receives the PATH -- never a sentence and never an
       expression -- traces it, and gives it a durable name, so the
       part it just drew can be recoloured, moved and resized
       afterwards by that name. Which is the thing no generated image
       can offer: a picture is a stamp, this is still a drawing.

       The element is built by the LIBRARY (restoreElements fills in
       every default a freehand stroke of this editor has), not by a
       literal written here: a hand-made element is a copy of a
       schema this project does not own. */
    stroke(args) {
      args = args || {};
      let pts, name, ink;
      try {
        name = String(args.name == null ? '' : args.name).trim();
        if (!/^[a-z0-9_]+$/.test(name)) {
          throw err('invalid',
            'a stroke needs a name of lower case letters, digits and underscores -- '
            + 'it travels in the drawing and is how the part is addressed afterwards');
        }
        ink = INKS[args.colour || args.color || 'ink'];
        if (!ink) {
          throw err('invalid', 'colour must be one of ' + Object.keys(INKS).join(', '));
        }
        const width = Number(args.width == null ? 2 : args.width);
        if (!(width >= 1 && width <= 6)) {
          throw err('invalid', 'width is a stroke width between 1 and 6');
        }
        if (glue.index().filter((e) => e.name === name)[0]) {
          throw err('plugin.name_taken', 'this scene already has an object named "' + name + '"');
        }
        pts = flattenPath(args.path);
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const ox = Math.min.apply(null, xs), oy = Math.min.apply(null, ys);
        const rel = pts.map((p) => [p[0] - ox, p[1] - oy]);
        const skeleton = {
          type: 'freedraw',
          x: ox, y: oy,
          width: Math.max.apply(null, xs) - ox,
          height: Math.max.apply(null, ys) - oy,
          points: rel,
          pressures: [],
          simulatePressure: true,
          lastCommittedPoint: rel[rel.length - 1],
          strokeColor: ink,
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: width,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          customData: { nac_name: name }
        };
        const built = lib.restoreElements([skeleton], null);
        if (!built || built.length !== 1) {
          throw err('plugin.not_applied', 'the editor did not accept the traced path');
        }
        api.updateScene({ elements: api.getSceneElements().concat(built) });
        /* Report a success only once the index carries it: a verb that
           returns before the drawing holds the stroke is the same lie
           as a select that beats the editor to it. */
        return waitFor(
          () => !!glue.index().filter((e) => e.name === name)[0],
          'the traced stroke'
        ).then(() => {
          const entry = glue.index().filter((e) => e.name === name)[0];
          return {
            name: name, id: entry.id, points: pts.length,
            steps: (Array.isArray(args.path) ? args.path : [args.path]).length,
            box: entry.box
          };
        });
      } catch (e) {
        return Promise.reject(e);
      }
    },

    nameObject(args) {
      const target = String((args && args.object) || '');
      const name = String((args && args.name) || '').trim();
      if (!name) return Promise.reject(err('invalid', 'object.name needs a name'));
      if (!/^[a-z0-9_]+$/.test(name)) {
        return Promise.reject(err('invalid',
          'a name is lower case letters, digits and underscores -- it travels in the drawing'));
      }
      let hit;
      try { hit = byName(target); } catch (e) { return Promise.reject(e); }
      const taken = glue.index().filter((e) => e.name === name && e.id !== hit.id)[0];
      if (taken) {
        return Promise.reject(err('plugin.name_taken',
          'another object already answers to "' + name + '"'));
      }
      const next = api.getSceneElements().map((el) => {
        if (el.id !== hit.id) return el;
        const cd = Object.assign({}, el.customData || {}, { nac_name: name });
        return lib.newElementWith(el, { customData: cd });
      });
      api.updateScene({ elements: next });
      return Promise.resolve({ was: target, name: name });
    },

    save(args) {
      const slot = String((args && args.slot) || '').trim();
      if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(slot)) {
        return Promise.reject(err('invalid',
          'a slot name is lower case letters, digits, dash and underscore (1..40)'));
      }
      const elements = api.getSceneElements().filter((e) => !e.isDeleted);
      if (elements.length === 0) {
        return Promise.reject(err('plugin.empty_scene',
          'there is nothing on the board to save'));
      }
      const st = api.getAppState();
      const payload = {
        format: 'nac3-canvas-studio/1',
        saved_at: new Date().toISOString(),
        names: glue.index().map((e) => e.name),
        appState: {
          viewBackgroundColor: st.viewBackgroundColor,
          scrollX: st.scrollX,
          scrollY: st.scrollY,
          zoom: st.zoom
        },
        elements: elements
      };
      let text;
      try { text = JSON.stringify(payload); } catch (e) {
        return Promise.reject(err('plugin.not_serialisable', 'the scene did not serialise'));
      }
      try { window.localStorage.setItem(slotKey(slot), text); } catch (e) {
        return Promise.reject(err('plugin.storage_refused',
          'the browser refused to store the drawing: ' + (e && e.message)));
      }
      /* Read it back before reporting a success: a write nobody
         confirmed is the same shape of lie as a select that returned
         before the editor applied it. */
      const back = readSlot(slot);
      if (!back || (back.elements || []).length !== elements.length) {
        return Promise.reject(err('plugin.storage_refused',
          'the slot did not read back with the ' + elements.length + ' objects just written'));
      }
      return Promise.resolve({
        slot: slot, objects: payload.names.length, elements: elements.length,
        bytes: text.length,
        names: payload.names, saved_at: payload.saved_at
      });
    },

    open(args) {
      const slot = String((args && args.slot) || '').trim();
      const payload = readSlot(slot);
      if (!payload) {
        return Promise.reject(err('plugin.slot_not_found',
          'no drawing is stored under "' + slot + '"'));
      }
      const elements = payload.elements || [];
      api.updateScene({
        elements: elements,
        appState: Object.assign({}, payload.appState || {}, {
          selectedElementIds: {}
        })
      });
      return waitFor(
        () => api.getSceneElements().filter((e) => !e.isDeleted).length === elements.length,
        'the restored drawing'
      ).then(() => ({
        slot: slot,
        objects: elements.length,
        names: glue.index().map((e) => e.name),
        saved_at: payload.saved_at || null
      }));
    },

    /* Deselect. It exists because the editor shows its properties
       island whenever something is selected or a shape tool is in
       hand, and an agent that finishes a job should be able to put
       the application back the way it found it. */
    clearSelection() {
      api.updateScene({ appState: { selectedElementIds: {} } });
      return waitFor(
        (st) => Object.keys(st.selectedElementIds || {}).length === 0,
        'the deselection'
      ).then(() => ({ selected: [] }));
    },

    forget(args) {
      const slot = String((args && args.slot) || '').trim();
      if (!readSlot(slot)) {
        return Promise.reject(err('plugin.slot_not_found',
          'no drawing is stored under "' + slot + '"'));
      }
      try { window.localStorage.removeItem(slotKey(slot)); } catch (e) {
        return Promise.reject(err('plugin.storage_refused', 'the browser refused to drop the slot'));
      }
      return Promise.resolve({ slot: slot, forgotten: true });
    }
  };
}

function buildManifest() {
  return {
    slug: 'studio.workbench',
    label: 'Canvas studio workbench',
    hint: 'The tool rack and the drawer of this studio: what the agent reaches for before it paints, '
        + 'and where a finished drawing is kept. The interior of the drawing itself is the other '
        + 'plugin (excalidraw.scene).',
    verbs: {
      'tool.select': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'selectTool', mode: 'invoke',
        label: 'Pick a tool in the editor toolbar',
        hint: 'The real toolbar of the application highlights it; nothing is clicked by coordinate',
        params: [{ name: 'tool', type: 'string', required: true, 'enum': TOOLS, label: 'Tool' }]
      },
      'object.stroke': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'stroke', mode: 'invoke',
        label: 'Trace a path and name what it drew',
        hint: 'The path is geometry -- line, polyline, arc, ellipse, wave -- never an '
            + 'expression to evaluate. Whoever decides WHAT to draw lives outside the '
            + 'protocol; this verb only draws it',
        params: [
          { name: 'name', type: 'string', required: true, label: 'The name the part answers to' },
          { name: 'path', type: 'array', required: true, label: 'The path, one entry per step' },
          { name: 'colour', type: 'string', required: false, label: 'Ink',
            'enum': Object.keys(INKS) },
          { name: 'width', type: 'number', required: false, label: 'Stroke width (1..6)' }
        ]
      },
      'object.name': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'nameObject', mode: 'invoke',
        label: 'Give an object a durable name',
        hint: 'The name goes into the drawing itself, so it survives a save and a reopen',
        params: [
          { name: 'object', type: 'string', required: true, label: 'Object as it is addressed now' },
          { name: 'name', type: 'string', required: true, label: 'The name it should answer to' }
        ]
      },
      'scene.save': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'save', mode: 'invoke',
        label: 'Save the drawing to a named slot',
        params: [{ name: 'slot', type: 'string', required: true, label: 'Slot' }]
      },
      'scene.open': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'open', mode: 'invoke',
        label: 'Bring a saved drawing back',
        hint: 'Refuses with plugin.slot_not_found when the slot is empty',
        params: [{ name: 'slot', type: 'string', required: true, label: 'Slot' }]
      },
      'selection.clear': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'clearSelection', mode: 'invoke',
        label: 'Deselect everything',
        hint: 'Puts the editor back the way it was found -- the properties island closes with it'
      },
      'scene.forget': {
        backend: 'sdk-call', handle: 'studio.glue', path: 'forget', mode: 'invoke',
        label: 'Drop a saved drawing',
        params: [{ name: 'slot', type: 'string', required: true, label: 'Slot' }]
      }
    },
    state: {
      'tool.active': [
        { backend: 'sdk-call', handle: 'studio.glue', path: 'activeTool', mode: 'invoke',
          label: 'The tool the editor has in hand' },
        { backend: 'dom-mirror', selector: '[data-mirror="tool"]', extract: 'attribute:data-value' }
      ],
      'saves.index': [
        { backend: 'sdk-call', handle: 'studio.glue', path: 'saves', mode: 'invoke',
          label: 'Every drawing stored in this browser, with its names' }
      ],
      'hand.pointer_downs': [
        { backend: 'sdk-call', handle: 'studio.glue', path: 'handPointerDowns', mode: 'invoke',
          label: 'How many times a human pointer went down on the drawing surface' }
      ]
    },
    events: {
      'tool.changed': {
        backend: 'synthetic-mutation',
        observe: ['tool.active'],
        root: '[data-grid="studio-mirror"]',
        throttle_ms: 50,
        label: 'The editor changed tool'
      }
    }
  };
}

export function installStudioPlugin(opts) {
  const studioGlue = makeStudioGlue(opts.api, opts.lib, opts.glue, opts.counters);
  opts.nac.registerApiHandle('studio.glue', studioGlue);
  opts.nac.registerPlugin('studio.workbench', buildManifest());
  return studioGlue;
}
