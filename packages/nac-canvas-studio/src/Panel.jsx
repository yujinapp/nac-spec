/* =====================================================================
   Panel.jsx -- the left column: everything a human can set off.

   Every control carries the five NAC3 attributes, so the studio that
   drives a canvas is itself drivable by an agent. That is not a flourish:
   it is the cheapest way to show what the plugin contract buys. The
   chrome around the board answers to NAC.click because it is marked up;
   the board answers to NAC.call because it is routed. Same protocol,
   two doors.

   Apache-2.0.
   ===================================================================== */

import React, { useState } from 'react';

const COLOURS = ['blue', 'green', 'amber', 'violet', 'red', 'grey'];

function Group(props) {
  return (
    <div className="group">
      <h3>{props.title}</h3>
      {props.hint ? <p className="hint">{props.hint}</p> : null}
      <div className="row">{props.children}</div>
    </div>
  );
}

function Btn(props) {
  return (
    <button
      type="button"
      className={props.kind || ''}
      disabled={props.disabled}
      onClick={() => { Promise.resolve(props.onClick()).catch(() => {}); }}
      data-nac-id={props.id}
      data-nac-role="button"
      data-nac-action={props.action}
      data-nac-label={props.label || props.children}
      data-nac-a11y-hint={props.hint}
    >
      {props.children}
    </button>
  );
}

export default function Panel(props) {
  const [text, setText] = useState('Reviewed by hand');
  const [name, setName] = useState('my_shape');
  const ops = props.ops;
  const off = !props.booted;
  const noTarget = off || !props.target;

  return (
    <aside className="panel left" data-nac-id="panel.controls" data-nac-role="panel"
           data-nac-label="Studio controls">

      <Group
        title="Say it, and watch it drawn"
        hint="This is the button for the reason the protocol exists. Somebody who cannot
              hold a mouse says what they want; something outside NAC3 turns the sentence
              into geometry; the protocol traces it. Nothing here reads a pixel, and every
              part it draws stays addressable by name afterwards -- which is what a
              generated image cannot give you."
      >
        <label className="target" data-nac-id="say.figure" data-nac-role="field"
               data-nac-label="What to ask for">
          <span>say</span>
          <select value={props.figure} onChange={(e) => props.setFigure(e.target.value)}>
            {props.figures.map((f) => (
              <option key={f} value={f}>draw a {f}</option>
            ))}
          </select>
        </label>
        <Btn id="say.draw" action="draw_figure" kind="primary"
             disabled={off || props.running}
             onClick={() => ops.sayIt(props.figure)}
             hint="Clears the board and traces the figure part by part">
          {props.drawing ? 'drawing...' : 'Draw it'}
        </Btn>
      </Group>

      <Group
        title="The autopilot"
        hint="Twenty-two steps, narrated. This is the one to press first."
      >
        <Btn id="auto.run" action="run_autopilot" kind="primary" disabled={off || props.running}
             onClick={props.onRun} hint="Run the whole choreography from the start">
          Run the autopilot
        </Btn>
        <Btn id="auto.pause" action="pause_autopilot" disabled={off || !props.running}
             onClick={props.onPause}>
          {props.paused ? 'Resume' : 'Pause'}
        </Btn>
        <Btn id="auto.step" action="step_autopilot" disabled={off || props.running}
             onClick={props.onStepOnce} hint="Advance one step and stop">
          One step
        </Btn>
        <Btn id="auto.continue" action="continue_autopilot" disabled={off || props.running}
             onClick={props.onResume} hint="Carry on from where the stepping left it">
          Continue
        </Btn>
        <Btn id="auto.stop" action="stop_autopilot" disabled={off || !props.running}
             onClick={props.onStop}>
          Stop
        </Btn>
        <Btn id="auto.reset" action="reset_board" disabled={off} onClick={props.onReset}
             hint="Empty the board and go back to step one">
          Reset
        </Btn>
        <label className="speed" data-nac-id="auto.speed" data-nac-role="field"
               data-nac-label="Autopilot speed">
          <span>speed</span>
          <select value={String(props.speed)} onChange={(e) => props.setSpeed(Number(e.target.value))}>
            <option value="0.5">slow, to read every step</option>
            <option value="1">normal</option>
            <option value="2">quick</option>
            <option value="4">no pauses</option>
          </select>
        </label>
      </Group>

      <Group
        title="Save and reopen"
        hint="The drawing goes to a named slot in this browser. Empty the board, open the
              slot again, and the names still address the same objects -- which is the
              whole claim of this studio, and the one worth trying by hand."
      >
        <label className="text" data-nac-id="save.slot" data-nac-role="field"
               data-nac-label="Slot name">
          <span>slot</span>
          <input value={props.slot} onChange={(e) => props.setSlot(e.target.value)} />
        </label>
        <Btn id="save.now" action="save_scene" kind="primary" disabled={off} onClick={ops.save}>
          Save the drawing
        </Btn>
        <Btn id="save.open" action="open_scene" disabled={off} onClick={() => ops.open()}>
          Open it
        </Btn>
        <Btn id="save.forget" action="forget_scene" disabled={off} onClick={() => ops.forget()}>
          Forget it
        </Btn>
        <ul className="saves" data-nac-id="save.index" data-nac-role="list"
            data-nac-label="Drawings stored in this browser">
          {props.saves.length === 0 ? <li className="empty">nothing saved yet</li> : null}
          {props.saves.map((s) => (
            <li key={s.slot}>
              <code>{s.slot}</code>
              <span>{s.objects} objects, {Math.round(s.bytes / 1024)} kB</span>
              <Btn id={'save.open.' + s.slot} action="open_scene_slot"
                   onClick={() => ops.open(s.slot)} label={'Open ' + s.slot}>open</Btn>
              <Btn id={'save.forget.' + s.slot} action="forget_scene_slot"
                   onClick={() => ops.forget(s.slot)} label={'Forget ' + s.slot}>drop</Btn>
            </li>
          ))}
        </ul>
      </Group>

      <Group
        title="Pick up a tool"
        hint="The editor's own toolbar reacts. An agent driving by screenshot has to find
              that icon and click it; here it is one dispatch."
      >
        {props.tools.map((t) => (
          <Btn key={t} id={'tool.' + t} action={'select_tool_' + t}
               kind={props.activeTool === t ? 'on' : ''}
               disabled={off} onClick={() => ops.selectTool(t)} label={'Pick the ' + t + ' tool'}>
            {t}
          </Btn>
        ))}
      </Group>

      <Group title="Paint" hint="No tool has to be picked first: object.create says what it wants.">
        <Btn id="draw.box" action="draw_box" disabled={off} onClick={ops.drawBox}>
          Draw a box
        </Btn>
        <Btn id="draw.index" action="read_index" disabled={off} onClick={ops.readIndex}>
          Read the index
        </Btn>
        <Btn id="draw.fit" action="fit_view" disabled={off} onClick={ops.fit}>
          Fit in view
        </Btn>
        <Btn id="draw.clear" action="clear_scene" disabled={off} onClick={ops.clear}>
          Empty the board
        </Btn>
      </Group>

      <Group
        title="Change one object"
        hint="Pick it by NAME, never by position. The list is the index the protocol just
              handed back."
      >
        <label className="target" data-nac-id="edit.target" data-nac-role="field"
               data-nac-label="The object every button below addresses">
          <span>object</span>
          <select value={props.target} onChange={(e) => props.setTarget(e.target.value)}>
            <option value="">-- pick one --</option>
            {props.objects.map((o) => (
              <option key={o.name} value={o.name}>{o.name} ({o['class']})</option>
            ))}
          </select>
        </label>
        <Btn id="edit.select" action="select_object" disabled={noTarget} onClick={ops.select}>
          Select it
        </Btn>
        <Btn id="edit.deselect" action="clear_selection" disabled={off} onClick={ops.deselect}
             hint="Closes the editor properties island as well">
          Deselect
        </Btn>
        {COLOURS.map((c) => (
          <Btn key={c} id={'edit.colour.' + c} action={'style_' + c} disabled={noTarget}
               onClick={() => ops.style(c)} label={'Recolour it ' + c}>
            {c}
          </Btn>
        ))}
        <Btn id="edit.left" action="move_left" disabled={noTarget} onClick={() => ops.move(-80, 0)}>
          move left
        </Btn>
        <Btn id="edit.right" action="move_right" disabled={noTarget} onClick={() => ops.move(80, 0)}>
          move right
        </Btn>
        <Btn id="edit.down" action="move_down" disabled={noTarget} onClick={() => ops.move(0, 70)}>
          move down
        </Btn>
        <Btn id="edit.bigger" action="grow_object" disabled={noTarget} onClick={() => ops.grow(50)}>
          bigger
        </Btn>
        <Btn id="edit.smaller" action="shrink_object" disabled={noTarget} onClick={() => ops.grow(-50)}>
          smaller
        </Btn>
        <Btn id="edit.delete" action="delete_object" disabled={noTarget} onClick={ops.remove}>
          delete it
        </Btn>
        <label className="text" data-nac-id="edit.text" data-nac-role="field"
               data-nac-label="New label">
          <span>label</span>
          <input value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <Btn id="edit.relabel" action="relabel_object" disabled={noTarget}
             onClick={() => ops.relabel(text)}>
          Rewrite the label
        </Btn>
      </Group>

      <Group
        title="Adopt something you drew"
        hint="Draw a stroke by hand, pick it above, and give it a name. The name goes into
              the drawing, so it still works after a save and a reopen."
      >
        <label className="text" data-nac-id="edit.name" data-nac-role="field"
               data-nac-label="Durable name">
          <span>name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <Btn id="edit.rename" action="name_object" disabled={noTarget}
             onClick={() => ops.rename(name)}>
          Name it
        </Btn>
      </Group>

      <Group
        title="The two refusals, and this page"
        hint="An object that is not there and an object that is there and not painted are
              different answers. An agent needs them to tell retry from stop."
      >
        <Btn id="refuse.missing" action="call_missing" disabled={off} onClick={ops.refuseMissing}>
          not_found
        </Btn>
        <Btn id="refuse.offscreen" action="call_offscreen" disabled={noTarget}
             onClick={ops.refuseOffscreen}
             hint="Scrolls the viewport away first, then addresses the object">
          offscreen
        </Btn>
        <Btn id="page.validate" action="validate_page" disabled={off} onClick={ops.validatePage}>
          Validate this page
        </Btn>
      </Group>
    </aside>
  );
}
