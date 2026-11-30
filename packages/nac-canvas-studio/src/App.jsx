/* =====================================================================
   App.jsx -- the studio.

   The layout is three columns: what the agent can do, what the
   application looks like, and what came back. Everything in the two
   side columns is fed through NAC.read -- not through React state the
   page kept on the side -- so what you are reading is what an agent
   would read.

   Apache-2.0.
   ===================================================================== */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NAC } from '@nac3/runtime';
import * as ExcalidrawLib from '@excalidraw/excalidraw';

import Board from './Board.jsx';
import Panel from './Panel.jsx';
import IndexTable from './IndexTable.jsx';
import LogView from './LogView.jsx';
import { installStudioPlugin, TOOLS } from './studioPlugin.js';
import { buildAutopilot, AUTOPILOT_SLOT } from './autopilot.js';
import { FIGURES, FIGURE_KEYS, figureCost } from './figures.js';

const SCENE = 'excalidraw.scene';
const STUDIO = 'studio.workbench';
const STEPS = buildAutopilot();

const IDLE_CAPTION = {
  say: 'Nothing has happened yet',
  note: 'Press "Draw it" to watch a figure traced from a formula, or "Run the autopilot" '
      + 'for the whole choreography -- or drive it yourself with the buttons on the left. '
      + 'Either way every change on that board arrives as a NAC3 dispatch.',
  verb: null
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const containerRef = useRef(null);
  const busRef = useRef(null);
  const apiRef = useRef(null);
  const bootedRef = useRef(false);
  const countersRef = useRef({ handPointerDowns: 0 });
  const autoRef = useRef({ cancel: false, paused: false, running: false });
  const drawRef = useRef({ cancel: false, running: false });
  const refreshTimerRef = useRef(null);

  const [booted, setBooted] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [caption, setCaption] = useState(IDLE_CAPTION);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [log, setLog] = useState([]);
  const [objects, setObjects] = useState([]);
  const [mirror, setMirror] = useState({
    count: 0, selection: [], version: 0, tool: 'selection', hand: 0
  });
  const [saves, setSaves] = useState([]);
  const [target, setTarget] = useState('');
  const [slot, setSlot] = useState(AUTOPILOT_SLOT);
  const [figure, setFigure] = useState('mouse');
  const [drawing, setDrawing] = useState(false);

  if (!busRef.current && typeof window !== 'undefined') {
    busRef.current = new EventTarget();
  }

  /* ---- the provenance log -------------------------------------------
     NAC.setEventSink (2.10) is the non-DOM provenance channel. Using it
     instead of a document listener means this panel is reading the same
     rows a headless host would get, and the page does not have to care
     that the runtime also dispatches them on the document. */
  const pushLog = useCallback((row) => {
    setLog((prev) => {
      const next = prev.concat([row]);
      return next.length > 240 ? next.slice(next.length - 240) : next;
    });
  }, []);

  /* ---- everything the side columns show comes back through the
          protocol, one read per state path ------------------------- */
  const refresh = useCallback(async () => {
    if (!bootedRef.current) return null;
    const [index, count, selection, version, tool, savesIndex, hand] = await Promise.all([
      NAC.read(SCENE, 'objects.index'),
      NAC.read(SCENE, 'objects.count'),
      NAC.read(SCENE, 'selection.names'),
      NAC.read(SCENE, 'scene.version'),
      NAC.read(STUDIO, 'tool.active'),
      NAC.read(STUDIO, 'saves.index'),
      NAC.read(STUDIO, 'hand.pointer_downs')
    ]);
    setObjects(Array.isArray(index) ? index : []);
    setMirror({
      count: Number(count) || 0,
      selection: Array.isArray(selection) ? selection : [],
      version: Number(version) || 0,
      tool: String(tool || 'selection'),
      hand: Number(hand) || 0
    });
    setSaves(Array.isArray(savesIndex) ? savesIndex : []);
    return index;
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refresh().catch(() => { /* a read that failed is already in the log */ });
    }, 120);
  }, [refresh]);

  /* ---- one dispatch, logged and reported ----------------------------
     Every button on the left and every autopilot step goes through
     here, so there is exactly one path from an intention to a verb. */
  const call = useCallback(async (plugin, verb, args) => {
    try {
      const value = await NAC.call(plugin, verb, args || {});
      scheduleRefresh();
      return value;
    } catch (e) {
      const code = (e && e.code) || 'error';
      pushLog({
        at: new Date().toISOString().slice(11, 19),
        kind: 'refused', text: plugin + ' / ' + verb + ' -> ' + code + ': ' + (e && e.message),
        ok: false
      });
      throw e;
    }
  }, [pushLog, scheduleRefresh]);

  const read = useCallback(async (plugin, state) => {
    const value = await NAC.read(plugin, state);
    return value;
  }, []);

  /* ---- boot: install both plugins once the editor hands us its API -- */
  const onApi = useCallback((api) => {
    apiRef.current = api;
    if (bootedRef.current) return;
    try {
      NAC.setEventSink((row) => {
        const d = (row && row.detail) || {};
        const path = d.verb_path || d.state_path || d.event_path || '';
        pushLog({
          at: new Date().toISOString().slice(11, 19),
          kind: String(row.type || '').replace('nac:plugin:', ''),
          text: d.plugin + ' / ' + path + (d.ok ? '' : ' -- ' + (d.error || 'failed'))
              + ' (' + d.duration_ms + 'ms, source ' + d.source + ')',
          ok: !!d.ok
        });
      });
      const glue = window.ExcalidrawNacPlugin.install(
        api, ExcalidrawLib, containerRef.current, busRef.current
      );
      installStudioPlugin({
        nac: NAC, api, lib: ExcalidrawLib, glue, counters: countersRef.current
      });
      bootedRef.current = true;
      setBooted(true);
      pushLog({
        at: new Date().toISOString().slice(11, 19), kind: 'boot', ok: true,
        text: 'NAC3 ' + NAC.version + ' from @nac3/runtime; plugins: '
            + NAC.plugins().map((p) => p.slug).join(', ')
      });
      refresh().catch(() => {});
    } catch (e) {
      setBootError((e && e.message) || String(e));
    }
  }, [pushLog, refresh]);

  const onSceneChange = useCallback(() => {
    if (busRef.current) busRef.current.dispatchEvent(new Event('scene-changed'));
    scheduleRefresh();
  }, [scheduleRefresh]);

  /* A pointer going down on the drawing surface is a HUMAN: nothing in
     this app synthesises one. The counter is on screen so "the agent
     did this" is a number and not a claim. */
  const onHandPointerDown = useCallback((event) => {
    const el = event.target;
    if (!event.isTrusted) return;
    if (!el || String(el.tagName).toUpperCase() !== 'CANVAS') return;
    countersRef.current.handPointerDowns += 1;
    scheduleRefresh();
  }, [scheduleRefresh]);

  useEffect(() => () => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    autoRef.current.cancel = true;
    try { NAC.setEventSink(null); } catch (e) { /* nothing to undo */ }
  }, []);

  /* ---- the autopilot ------------------------------------------------ */
  const runOne = useCallback(async (i) => {
    const s = STEPS[i];
    if (!s) return;
    setCaption({ say: s.say, note: s.note || null, verb: s.verb || null, act: s.act });
    if (typeof s.run === 'function') {
      try { await s.run({ call, read, refresh }); }
      catch (e) {
        setCaption({
          say: s.say, act: s.act, verb: s.verb || null,
          note: 'This step did not go through: ' + ((e && e.message) || String(e))
        });
      }
    }
  }, [call, read, refresh]);

  const stepOnce = useCallback(async () => {
    const i = step;
    if (i >= STEPS.length) return;
    await runOne(i);
    setStep(i + 1);
  }, [step, runOne]);

  const runAll = useCallback(async (from) => {
    if (autoRef.current.running) return;
    autoRef.current = { cancel: false, paused: false, running: true };
    setRunning(true);
    setPaused(false);
    let i = typeof from === 'number' ? from : 0;
    for (; i < STEPS.length; i++) {
      if (autoRef.current.cancel) break;
      while (autoRef.current.paused && !autoRef.current.cancel) await sleep(120);
      if (autoRef.current.cancel) break;
      setStep(i);
      await runOne(i);
      const hold = (STEPS[i].hold || 1100) / speed;
      await sleep(hold);
    }
    setStep(Math.min(i, STEPS.length));
    autoRef.current.running = false;
    setRunning(false);
    if (!autoRef.current.cancel) {
      setCaption((c) => Object.assign({}, c, { done: true }));
    }
  }, [runOne, speed]);

  const pause = useCallback(() => {
    autoRef.current.paused = !autoRef.current.paused;
    setPaused(autoRef.current.paused);
  }, []);

  const stop = useCallback(() => {
    drawRef.current.cancel = true;
    autoRef.current.cancel = true;
    autoRef.current.paused = false;
    setPaused(false);
  }, []);

  const resetAll = useCallback(async () => {
    stop();
    await sleep(60);
    setStep(0);
    setCaption(IDLE_CAPTION);
    try { await call(SCENE, 'scene.clear', {}); } catch (e) { /* already empty */ }
    await refresh().catch(() => {});
  }, [call, refresh, stop]);

  /* ---- what the hand-driven buttons do ------------------------------ */
  const ops = {
    /* ---- the button this studio is really for -----------------------
       Somebody says "draw a mouse". The composition comes from
       src/figures.js, which stands in for whatever decides WHAT a
       mouse looks like -- a model, a library, a person typing
       numbers. None of that is in NAC3, and none of it is in this
       function: all that happens here is one dispatch per part, in
       the open, each one carrying geometry.

       It draws part by part on purpose. A single dispatch would be
       faster and would show nothing: the point is to WATCH a drawing
       appear without a hand, and to end with every piece of it
       addressable by name. */
    sayIt: async (key) => {
      const fig = FIGURES[key];
      if (!fig) {
        return Promise.reject(new Error('this studio has no composition for "' + key + '"'));
      }
      if (drawRef.current.running) return null;
      drawRef.current = { cancel: false, running: true };
      setDrawing(true);
      const cost = figureCost(key);
      try {
        setCaption({
          act: 'voice', verb: STUDIO + ' / object.stroke',
          say: '"' + fig.say + '" -- and nothing in the protocol knows what '
             + fig.word + ' is',
          note: 'Something outside NAC3 turned that sentence into ' + cost.parts
              + ' named parts and ' + cost.ops + ' path steps. What arrives at the verb is '
              + 'geometry -- an arc, an ellipse, a wave -- never an expression to evaluate '
              + 'and never a pixel to read. The board is cleared first so the names are free.'
        });
        await call(SCENE, 'scene.clear', {}).catch(() => { /* already empty */ });
        await sleep(300 / speed);
        let points = 0;
        let drawn = 0;
        for (let i = 0; i < fig.parts.length; i++) {
          if (drawRef.current.cancel) break;
          const p = fig.parts[i];
          const r = await call(STUDIO, 'object.stroke', {
            name: p.name, path: p.path, colour: p.colour, width: p.width
          });
          points += (r && r.points) || 0;
          drawn += 1;
          setCaption({
            act: 'voice', verb: STUDIO + ' / object.stroke',
            say: 'tracing ' + p.name.replace(/_/g, ' '),
            note: drawn + ' of ' + cost.parts + ' parts on the board, ' + points
                + ' points traced so far. Every one of them is already in the index '
                + 'under its own name.'
          });
          await sleep(170 / speed);
        }
        /* Put the editor back the way it was found before the last look:
           a tool still in hand keeps the properties island open, and the
           island sits on top of the drawing the watcher came to see. */
        await call(STUDIO, 'tool.select', { tool: 'selection' }).catch(() => {});
        await call(STUDIO, 'selection.clear', {}).catch(() => {});
        await call(SCENE, 'view.fit', {}).catch(() => { /* nothing to fit */ });
        const ix = await refresh();
        setCaption({
          act: 'voice', done: true, verb: SCENE + ' / objects.index',
          say: drawRef.current.cancel
            ? 'stopped after ' + drawn + ' of ' + cost.parts + ' parts'
            : 'There is ' + fig.word + ' on the board, and no hand drew it',
          note: 'objects.index answers with ' + ((ix && ix.length) || 0) + ' parts and the '
              + 'drawing cost ' + points + ' traced points. Pick one in the list on the '
              + 'right and recolour it or move it: that is the part no generated image can '
              + 'do -- a picture is a stamp, this is still a drawing.'
        });
        return ix;
      } finally {
        drawRef.current.running = false;
        setDrawing(false);
      }
    },
    selectTool: (tool) => call(STUDIO, 'tool.select', { tool }),
    drawBox: () => {
      const n = objects.length + 1;
      return call(SCENE, 'object.create', {
        name: 'box_' + n, 'class': 'rectangle', label: 'Box ' + n,
        x: 120 + (n % 5) * 60, y: 90 + (n % 4) * 70,
        width: 180, height: 80, colour: 'blue'
      });
    },
    clear: () => call(SCENE, 'scene.clear', {}),
    fit: () => call(SCENE, 'view.fit', {}),
    readIndex: async () => {
      const ix = await refresh();
      setCaption({
        say: 'The index of the interior, read through the protocol',
        note: 'objects.index answered with ' + ((ix && ix.length) || 0)
            + ' entries. Every one of them carries a name, a class and a box in scene '
            + 'units -- and none of them is a DOM node.',
        verb: SCENE + ' / objects.index'
      });
      return ix;
    },
    style: (colour) => call(SCENE, 'object.style', { object: target, colour }),
    move: (dx, dy) => call(SCENE, 'object.move', { object: target, dx, dy }),
    grow: (by) => {
      const o = objects.filter((e) => e.name === target)[0];
      if (!o || !o.box) return Promise.reject(new Error('pick an object first'));
      return call(SCENE, 'object.resize', {
        object: target,
        width: Math.max(20, Math.round(o.box.width + by)),
        height: Math.max(20, Math.round(o.box.height + by * 0.6))
      });
    },
    relabel: (text) => call(SCENE, 'object.label', { object: target, text }),
    select: () => call(SCENE, 'object.select', { object: target }),
    deselect: () => call(STUDIO, 'selection.clear', {}),
    remove: () => call(SCENE, 'object.delete', { object: target }),
    rename: (name) => call(STUDIO, 'object.name', { object: target, name })
      .then((r) => { setTarget(r.name); return r; }),
    connect: (from, to) => call(SCENE, 'object.connect', { from, to }),
    save: () => call(STUDIO, 'scene.save', { slot }),
    open: (which) => call(STUDIO, 'scene.open', { slot: which || slot }),
    forget: (which) => call(STUDIO, 'scene.forget', { slot: which || slot }),
    refuseMissing: () => call(SCENE, 'object.select', { object: 'a_box_nobody_drew' }),
    refuseOffscreen: async () => {
      await call(SCENE, 'view.scroll_to', { x: 6000, y: 6000 });
      return call(SCENE, 'object.select', { object: target || (objects[0] && objects[0].name) });
    },
    validatePage: async () => {
      const r = NAC.validate_global ? NAC.validate_global({ probe: true }) : null;
      const problems = (r && (r.problems || r.issues)) || [];
      setCaption({
        say: 'This page checked against its own protocol',
        note: 'validate_global reported ' + problems.length + ' problem(s) on the chrome '
            + 'around the board. The board itself has nothing to validate, which is the '
            + 'whole reason the plugin contract exists.',
        verb: 'NAC.validate_global({probe:true})'
      });
      pushLog({
        at: new Date().toISOString().slice(11, 19), kind: 'validate', ok: problems.length === 0,
        text: 'validate_global: ' + problems.length + ' problem(s)'
      });
      return r;
    }
  };

  const total = STEPS.length;
  const shown = Math.min(step + (running ? 1 : 0), total);

  return (
    <div className="studio">
      <header className="top" data-nac-id="studio.header" data-nac-role="region"
              data-nac-label="Studio header">
        <div className="brand">
          <span className="eyebrow">NAC3 canvas studio</span>
          <h1>An agent paints, saves and repaints a drawing it cannot see</h1>
        </div>
        <dl className="strip" data-nac-id="studio.status" data-nac-role="status"
            data-nac-label="Live state, read through NAC.read">
          <div><dt>runtime</dt><dd>{booted ? NAC.version : '--'}</dd></div>
          <div><dt>objects</dt><dd data-nac-id="state.objects" data-nac-role="status">{mirror.count}</dd></div>
          <div><dt>selected</dt><dd data-nac-id="state.selection" data-nac-role="status">{mirror.selection.join(', ') || '--'}</dd></div>
          <div><dt>tool in hand</dt><dd data-nac-id="state.tool" data-nac-role="status">{mirror.tool}</dd></div>
          <div><dt>scene version</dt><dd data-nac-id="state.version" data-nac-role="status">{mirror.version}</dd></div>
          <div className={mirror.hand > 0 ? 'hand warn' : 'hand'}>
            <dt>strokes by hand</dt>
            <dd data-nac-id="state.hand" data-nac-role="status">{mirror.hand}</dd>
          </div>
        </dl>
        {/* The two dom-mirror bindings the manifests declare as the
            second link of their read chains. Hidden, never the source
            of truth -- the sdk-call answers first. */}
        <div className="mirrors" data-grid="scene-mirror">
          <span data-mirror="objects" data-value={String(mirror.count)} />
        </div>
        <div className="mirrors" data-grid="studio-mirror">
          <span data-mirror="tool" data-value={mirror.tool} />
        </div>
      </header>

      <section className={'caption' + (caption.done ? ' done' : '')}
               data-nac-id="studio.caption" data-nac-role="status"
               data-nac-label="What the agent is doing right now">
        <div className="caption-head">
          <span className="act">{caption.act ? 'Act ' + caption.act : 'Idle'}</span>
          <span className="count">{shown} / {total}</span>
          {caption.verb ? <code>{caption.verb}</code> : null}
        </div>
        <p className="say">{caption.say}</p>
        {caption.note ? <p className="note">{caption.note}</p> : null}
      </section>

      <main className="layout">
        <Panel
          booted={booted}
          running={running || drawing}
          drawing={drawing}
          figures={FIGURE_KEYS}
          figure={figure}
          setFigure={setFigure}
          paused={paused}
          speed={speed}
          setSpeed={setSpeed}
          onRun={() => runAll(0)}
          onResume={() => runAll(step)}
          onPause={pause}
          onStop={stop}
          onStepOnce={stepOnce}
          onReset={resetAll}
          tools={TOOLS}
          activeTool={mirror.tool}
          objects={objects}
          target={target}
          setTarget={setTarget}
          slot={slot}
          setSlot={setSlot}
          saves={saves}
          ops={ops}
        />

        <div className="centre">
          <Board
            containerRef={containerRef}
            onApi={onApi}
            onChange={onSceneChange}
            onHandPointerDown={onHandPointerDown}
          />
          {bootError ? (
            <p className="boot-error" data-nac-id="studio.boot_error" data-nac-role="feedback">
              The studio did not boot: {bootError}
            </p>
          ) : null}
          <p className="under">
            That board is a real Excalidraw 0.17.6 with its own toolbar, and you can draw on
            it by hand -- the counter in the header will say so. What the agent does goes
            through <code>NAC.call</code> on two plugins; what this page displays comes back
            through <code>NAC.read</code>. Nothing here reads a pixel.
          </p>
        </div>

        <div className="right">
          <IndexTable objects={objects} target={target} setTarget={setTarget} />
          <LogView rows={log} />
        </div>
      </main>
    </div>
  );
}
