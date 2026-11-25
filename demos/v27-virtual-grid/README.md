# V27-01 -- a virtualised grid, where the row id outlives the row node

The reference plugin for the surface **SPEC section 15.12.1** assigns to the
extension contract: a collection of 10,000 rows over a virtualiser, where about
twenty rows exist in the DOM at any moment.

This is the most common surface in business software and the one where this
protocol most resembles its own enemy: the first twenty rows answer, row 4000
does not, and nothing says why. That is the silent damage NAC3 exists to remove,
so it cannot be left undefined inside NAC3 itself.

## Run it

```
node scripts/run-demo-v27-virtual-grid.mjs
```

No network is needed: the virtualiser is written by hand in
`virtual-grid-nac-plugin.js`, so there is no library to fetch and no CDN that can
make the run report a green it did not measure. The runner serves this
repository itself, drives Chromium, and writes screenshots plus
`run-log.{json,txt}` under `evidence/v27-virtual-grid/<date>/`.

Last measured: **29 of 29 assertions** (2026-11-25, runtime 2.7.0).

## What the receipt covers

| | What it proves |
|---|---|
| **G-1** | Identity comes from the DATA. Every row id is the invoice number, never the position on screen, so a scroll never makes a name point at a different row. |
| **G-2** | The DOM door keeps its meaning. With the row unmounted `NAC.click` fails closed, and the runtime does NOT scroll on the user's behalf to satisfy a lookup. |
| **G-3** | The two failures are DISTINGUISHABLE: `plugin.row_not_materialized` (exists, not painted, retry after materialising) is not `plugin.row_not_found` (no such row, retrying never works). |
| **G-4** | Materialisation is a declared verb of the plugin and the ADOPTER owns it, because only the page knows which container scrolls. It is idempotent. |
| **G-5** | A name taken while the row was visible still works after the row unmounts and comes back. |
| **G-6** | A row-scoped observer declared without `root` is REFUSED (`backend_target_missing`); the same observer WITH a root is accepted while the row is absent and fires when it mounts. |

Every assertion is checked against the application's own state -- the grid's
selected row, the real `scrollTop`, the real DOM -- and not only against the
protocol's bookkeeping, so a pass means the effect happened in the app.

## Files

| File | What it is |
|---|---|
| `index.html` | the page: the grid, the two doors side by side, and a log of what the protocol answered |
| `virtual-grid-nac-plugin.js` | the plugin: a hand-written virtualiser plus the manifest, touching no NAC3 internal |
| `../../scripts/run-demo-v27-virtual-grid.mjs` | the receipt |

Apache-2.0, same as the runtime it attaches to.
