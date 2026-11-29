# V29-01 -- the interior of a drawing canvas, against Excalidraw

Live demo of **SPEC 15.12.8** (v2.11): the row the doors table did not
have, and the index of the interior that makes it reachable.

The board is a real **Excalidraw 0.17.6**, loaded from unpkg with a
pinned SRI hash. An agent draws a twelve-object diagram into it, reads
back what is there, and changes the properties of the objects it
created -- colour, size, position, label, selection -- **without
reading one pixel and without clicking one coordinate**.

This is the receipt for the surface that gives section 15 its name.
`demos/v25-canvas-api/` drives a canvas+API target we wrote; this one
drives an editor we do not control.

---

## Files

```
demos/v29-excalidraw-canvas/
  index.html                 host page; mounts Excalidraw, installs the plugin, logs provenance
  excalidraw-nac-plugin.js   the plugin: routing as JSON, a facade as an API handle
  README.md                  this file

scripts/
  run-demo-v29-excalidraw-canvas.mjs   Playwright runner: screenshots + run-log + 47 assertions

evidence/v29-excalidraw-canvas/<YYYY-MM-DD>/
  01-empty-board.png ... 06-final.png
  run-log.txt / run-log.json
```

Run it: `node scripts/run-demo-v29-excalidraw-canvas.mjs`
(or `npm run demo:v29-excalidraw`). It serves the repository itself, so
nothing has to be started first. It needs a network for the library.

---

## What it demonstrates

### 1. The interior is not in the DOM, and the index is the way in

While twelve objects are on the board, `#board [data-nac-id]` resolves
**zero** nodes and `NAC.tree()` -- which queries the document -- finds
none of the twelve ids. Both are asserted on every run. The only way
in is:

```js
await NAC.read('excalidraw.scene', 'objects.index');
// [{ id, name, class: 'diamond', label: 'Eligible?',
//    box: { x: 330, y: 220, width: 190, height: 120 },
//    stroke, fill, angle, selected, in_viewport }, ...]
```

### 2. Identity comes from the data, never from the screen

Every object carries its name in `customData.nac_name` -- part of the
scene graph, serialised with the drawing, stable across repaint, pan,
zoom and reorder. The load-bearing assertion: `object.label` makes the
application **rebuild** the object, so the library's own handle (`id`)
changes, and the name an agent holds does not.

### 3. The agent draws, then edits what it drew

Twelve `object.create` / `object.connect` calls build the diagram; then
`object.style`, `object.move`, `object.resize`, `object.label`,
`object.select` and `object.delete` change its objects. Every effect is
checked twice: once through `NAC.read`, once against
`getSceneElements()` / `getAppState()`, so a pass means the change
happened in the application and not in our bookkeeping.

### 4. The two refusals of 15.12.8

| What the agent did | What it gets back |
|---|---|
| addressed an object the index does not carry | `plugin.object_not_found` |
| addressed an object that exists and is scrolled out of view | `plugin.object_offscreen` |
| asked for a class the application does not have | `invalid` (the closed list of 15.9) |
| asked for a name already taken | `plugin.name_taken` |
| called `object.style` with nothing to change | `invalid` |

The first two are the distinction 15.12.1 drew for virtualised rows,
applied to an object that never had a node: *not there* and *there and
not painted* are different answers, and an agent needs them to tell
`view.fit` from stop.

### 5. What this door does NOT give, measured rather than claimed

* **No pixel is read.** No verb points by screen coordinate, no state
  returns the raster. That is the line between this and an agent
  working off screenshots.
* **`narrate()`, `tree()` and `context()` stay blind to the interior.**
  They resolve against the document, and the interior has no nodes.
  An agent enumerates a canvas by reading `objects.index`, and the
  runner asserts the blindness instead of leaving it implicit.

---

## Two things the measurement corrected, worth keeping

**Excalidraw publishes change as a prop callback, not as an emitter.**
`emitter-listen` needs an object with `on` / `addEventListener`, so the
adopter's facade turns `onChange` into an `EventTarget` and the
manifest listens to that declaratively. The event is still the
application's own; the facade supplies the shape, which is the work
15.3 expects of a plugin. This is written down rather than hidden.

**`updateScene` applies the scene synchronously and the app state --
scroll and selection -- on the component's next render.** Measured: a
`select` issued right after a `scroll_to` read the scroll the user had
*before*, and reported a success nobody could see. So `object.select`,
`view.scroll_to` and `view.fit` return when the application has really
applied the change, and refuse when it does not.

---

Excalidraw is MIT and React is MIT; both are loaded from unpkg with
pinned SRI hashes and **no byte of either is vendored here**. This
page, the plugin and the runner are Apache-2.0, like the runtime.
