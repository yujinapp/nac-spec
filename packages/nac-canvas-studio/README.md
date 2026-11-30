# nac-canvas-studio

**A React app you can watch.** An agent picks a tool in a real
Excalidraw toolbar, paints a twelve-object diagram, reads back the index
of what it drew, restyles and moves it, **saves it, wipes the board,
opens it again and keeps editing by the same names** -- and the counter
in the header says how many times a human pointer touched the canvas.

This is the human-facing half of `demos/v29-excalidraw-canvas/`. That one
is the receipt: it runs under Playwright, asserts 47 things about SPEC
15.12.8, and shows you nothing. This one is the same protocol calls,
paced so a person can follow them, with a sentence per step.

```bash
cd packages/nac-canvas-studio
npm install
npm run dev            # http://localhost:5174, opens by itself
```

or, from the repository root, `npm run studio` -- which installs if it
has to and then starts the same server.

It needs a network the first time: `npm install` pulls React, Excalidraw
and `@nac3/runtime`, and Excalidraw fetches its handwriting font from
unpkg at run time (without it the drawing renders in a system face and
nothing else changes).

---

## What to press

1. **Draw it.** Pick *draw a mouse* (or a cat, or a house) and press the
   button. The figure is traced part by part in front of you and nobody
   touches a brush -- the counter in the header stays at zero. This is
   the button for the reason the protocol exists: somebody who cannot
   hold a mouse says what they want and the drawing appears.

   The split underneath it is the whole point, and it is a split and not
   a layer: **what a mouse looks like is decided outside NAC3**. Here
   that job is done by `src/figures.js`, which is the stand-in for
   whatever really does it -- a language model, a library of shapes, a
   person typing numbers. What reaches the protocol is **geometry**: an
   arc, an ellipse, a wave, a polyline, with numbers in them. Never a
   sentence, and never an expression to evaluate -- a verb that ran a
   string a third party wrote would be the hole this project already
   paid for once.

   And then the part no generated image can give you: every piece is in
   the index **under its own name**, so you can recolour the left ear,
   move the tail, make the head bigger. A picture is a stamp; this is
   still a drawing.
2. **Run the autopilot.** Twenty-two steps in three acts, narrated in
   the caption bar: the agent reaches for tools, paints the flow chart,
   reads its own index, changes colour / position / size / label /
   selection, then saves, wipes and reopens. Set the speed to *slow* the
   first time.
3. **Save and reopen,** by hand. Press *Save the drawing*, then *Empty
   the board*, then *Open it*. Same drawing, same names.
4. **Draw something yourself,** pick it in the index on the right, type
   a name and press *Name it*. Now the agent can address your stroke --
   and it still can after a save and a reopen, because the name lives in
   the drawing and not in the session.
5. **The two refusals.** `not_found` and `offscreen` are different
   answers, and an agent needs them to tell *stop* from *fit the view
   and retry*.

## How it is wired

Two plugins, which is the honest shape of it:

| Plugin | What it routes | Where it lives |
|---|---|---|
| `excalidraw.scene` | the interior of the drawing: create, connect, move, resize, style, label, select, delete, the index | `demos/v29-excalidraw-canvas/excalidraw-nac-plugin.js`, **imported, not copied** |
| `studio.workbench` | the brush, the tool rack and the drawer: `object.stroke`, `tool.select`, `object.name`, `scene.save`, `scene.open`, `scene.forget`, `selection.clear` | `src/studioPlugin.js` |

The receipt plugin is imported from its own directory on purpose: a
second copy of that glue would be a second producer of the same object
names, and a fix would reach one of them. That is also why
`vite.config.js` has to allow the dev server to read the repository root.

The runtime is the **published package** -- this app declares
`@nac3/runtime` as a dependency and imports it like any adopter would.
What drives the canvas is the tarball `npm install @nac3/runtime` hands
anybody.

Everything the two side columns display comes back through `NAC.read`,
and every button goes out through `NAC.call`. The provenance log on the
right is `NAC.setEventSink` -- the non-DOM audit channel -- so what you
are reading is what a headless host would get.

And the chrome around the board carries the five `data-nac-*` attributes
itself, so the studio that drives a canvas is drivable by an agent. The
*Validate this page* button checks exactly that.

## Verifying it

```bash
npm run build
npm run smoke          # drives the built app in Chromium: 47 assertions
```

`smoke.mjs` clicks *Run the autopilot* like a person would, waits for the
caption to reach the last step, and then asks the protocol whether the
board holds what the captions promised -- including the save / wipe /
reopen round trip and both refusals. It then presses *Draw it* and asks
the same questions of the traced figure -- fourteen named parts, every
one of them a stroke, still addressable after a save and a reopen -- and
then tries nine paths that must be **refused**: an operation the grammar
does not know, one that tries to pass code, a coordinate that is not a
number, an infinity, a path that does not move, a name with spaces in
it, a name already on the board, a path over the ceiling and an ink that
does not exist. Each of those would be a half-made drawing if it went
through. Screenshots land in `evidence/canvas-studio/<date>/`.

It is **not** part of `npm run check:release`, deliberately: the release
chain must not depend on a second `node_modules` tree being installed.
The protocol claims it exercises are already guarded there by
`scripts/run-demo-v29-excalidraw-canvas.mjs`, which is in the chain.

## What this does not do

No pixel is read: no OCR, no clicking by coordinate, no "take a
screenshot and guess". If the interior of something exists *only* as a
bitmap it has no index to publish and it does not come in through this
door -- which is the line SPEC 15.12.8 draws, and the reason this is a
protocol and not a screen-scraper.

---

Excalidraw is MIT, React is MIT, `@nac3/runtime` is Apache-2.0. No byte
of any of them is vendored here: they are dependencies, and the build
output is not committed.
