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

function err(code, message) {
  const e = new Error(message);
  e._code = code;
  return e;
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
