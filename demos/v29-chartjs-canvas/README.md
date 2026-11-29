# V29-02 -- the numbers inside a chart canvas, against Chart.js

The second receipt for **SPEC 15.12.8** (v2.11). The first one
(`demos/v29-excalidraw-canvas/`) is a drawing editor, which is the
surface 15.1 has named since v2.5. This one is the commonest canvas in
business software and the one with the least excuse: a figure whose
whole content is numbers a person is meant to read, painted into a
bitmap behind **one** DOM element.

The index of the interior was designed against both rather than
against one and hoped for.

---

## Files

```
demos/v29-chartjs-canvas/
  index.html               host page; builds the chart, installs the plugin, logs provenance
  chartjs-nac-plugin.js    the plugin: routing as JSON, a facade as an API handle
  README.md                this file

scripts/
  run-demo-v29-chartjs-canvas.mjs   Playwright runner: screenshots + run-log + 26 assertions
```

Run it: `node scripts/run-demo-v29-chartjs-canvas.mjs`
(or `npm run demo:v29-chartjs`).

---

## What it demonstrates

**One node, eighteen objects.** `#figure-box` contains exactly one
element -- the `<canvas>` -- and nothing addressable inside it. The
index carries three series and fifteen points, each with its label,
its number, its series and its box:

```js
await NAC.read('chartjs.figure', 'objects.index');
// [{ id:'series:0', name:'north', class:'chart-series', label:'North', points:5, ... },
//  { id:'point:0:2', name:'north_q3', class:'chart-point', label:'Q3',
//    series:'north', value:140, box:{...}, in_viewport:true }, ... ]
```

**The classes are the words the protocol already had.** `chart-series`
and `chart-point` are canonical roles of SPEC section 1 since v2.2. The
plugin reports the interior in the same vocabulary the DOM half uses
for the same concepts, and the runner asserts that against `SPEC.md`
rather than trusting it.

**The verbs operate the objects, through the library's own API.**
`point.highlight` goes through `setActiveElements` -- the path a hover
takes, with no pointer and no coordinate. `point.set_value` rewrites
the datum. `series.restyle` and `series.toggle` change the properties
of a series. Every one is verified twice: through `NAC.read`, and
against `chart.data` / `getActiveElements()` / `isDatasetVisible()`.

**Hidden is not missing.** A point whose series is toggled off is
`plugin.object_offscreen`, stays in the index, and is flagged
`in_viewport: false`. A point that does not exist is
`plugin.object_not_found`. A value that is not a number and a colour
the application does not declare are `invalid` -- contract errors from
the closed list of 15.9, not application state.

**The event is the library's own.** Chart.js publishes its lifecycle
through its plugin hooks; the page registers one that dispatches on an
`EventTarget`, and the manifest listens to it with `emitter-listen`.
No polling, no patch of the library.

---

Chart.js is MIT, loaded from unpkg with a pinned SRI hash; **no byte of
it is vendored here**. This page, the plugin and the runner are
Apache-2.0, like the runtime.
