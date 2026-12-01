# Changelog

## 2.11.2 -- 2026-12-01

A PATCH release that adds, removes and renames **nothing**: not a
primitive, not a role, not an event, not an attribute, not a manifest
field, not a finding code. What it changes is where the published code
sends a reader who follows one of its section references -- and for
three findings of `NAC.validate_global()`, where it sends an adopter.

### The four messages an adopter actually reads (D-41, PND-181)

`validate_global()` emits human text beside every machine code, and
four of those messages cited the normative text by a section number
the document does not have. Measured 2026-12-01: they ship in all
three entries of the package and in **every version published since
2.5.0**, so an adopter running the validator has been pointed at a
section that does not exist for six releases.

| finding | before | now |
|---|---|---|
| `duplicate_plugin_no_instance_id` | *"Per SPEC sec 7.4, ..."* | *"... MUST carry a unique data-nac-plugin-id -- SPEC "Attributes the runtime reads" (2.5.1)."* |
| `drag_type_unknown` (two sites) | *"... is not in the v1.9 registry (sec 13.4.1)."* | *"... is not in the runtime drag-type registry (SPEC does not declare one)."* |
| `skip_without_reason` | *"... attribute (sec 3.1, v1.9)."* | *"... attribute -- SPEC "Attributes the runtime reads" (2.5.1)."* |

**The `code` of each finding is untouched.** The code is the part with
a stability promise (section 12, promise 4) and the part a CI
integration gates on; the message is prose, and it was wrong. A
consumer that matched on the message string rather than the code will
see different text -- that is the whole of what this release can break,
and it is the reason it is a PATCH with an entry instead of a silent
fix.

### The same correction in the comments, and the rule behind it

The 51 live section references of `js/nac.js`, one in a companion file
and two of `SPEC.md` citing itself were rewritten the same way. The
rule the owner chose (**D-41**, option b2) is one sentence:

> A live citation names its section by **title**, and the number
> accompanies it -- `SPEC "Event detail shape" (6.1)`. Where the
> normative text has no such section, the citation **says so** instead
> of pointing at a number.

The number is the part that rots: it is renumbered every time the
document grows. The measurement that settled it is that the two dead
self-references of `SPEC.md` were **born with the attribute vocabulary
of 2.10**, a month before they were found -- so renumbering produces a
correct tree today and a seventeenth dead reference at the next bump.

**Twenty-one of the 54 sites turned out to name something the
specification does not declare at all**, and those now say that in
place of a number: the event replay buffer, the drag-type registry,
`recommended_remediation`, the `undoable` flag, the ARIA preflight,
the test-harness utilities, the plugin reset primitive and
`system_map_layers()`. None of them changed. A citation that declares
a gap is a true statement where a dead number was a false one, and it
makes the eight capabilities **countable** -- which is the same move
15.12.8 makes when it declares what `narrate`, `tree` and `context`
cannot see inside a plugin.

Two of the destinations were corrected **by measuring instead of
reasoning**, and both had been proposed wrong: `sec 7.4` does not
belong to 15.3 (the plugin manifest of the extension contract is a
different concept from the v1.x slug; what SPEC declares is the
attribute, in 2.5.1, and the finding, in 10.1), and the hint priority
ordering does not belong to 17 -- the priority order section 17
declares is `narrate()`'s label tiers, which is a different thing.

### `SPEC.md` 2.5.1: two rows corrected, no behaviour moved

The attribute table pointed at sections 3.1 and 7.4, which the
document does not have. `data-nac-a11y-hint` now says that this table
declares the attribute and that the tag vocabulary and its priority
order are runtime-only; `data-nac-plugin-id` now names the finding it
raises and points at 10.1. This is the same correction D-37 made when
`data-nac-hint` turned out never to have existed in any version of the
runtime: **the document is what gets corrected** -- working agreement
rule 10 applied, not an exception to it.

### And the gate stopped being a ratchet

`scripts/check-changelog-references.mjs` accepted N references that do
not resolve and refused the N+1. Three of its eight populations are
now recorded at **zero**, so it refuses the first. Its new part F is
the half that makes the pair form hold: every
`SPEC "<title>" (<number>)` is confronted in **both** directions --
the number must be a heading and that heading's title must be the one
cited -- so a future renumbering that moves 6.1 lands red here instead
of silently sending a reader somewhere else. 31 pairs confronted, with
a floor under the population: a scanner that stopped matching would
find nothing, confront nothing and report that everything agrees.

Its red test goes from 13 behaviours to **16**, and the three new ones
were each confirmed red against the gate with that half of part F
reverted: with the title comparison removed, exactly the title case
fails; with the floor removed, exactly the floor case fails.

What this release does **not** do: declare any of the eight
runtime-only capabilities in the normative text. That grows the
specification and is a minor bump with nine translations behind it;
it is a separate question, now measured and listed.

## 2.11.1 -- 2026-11-30

A PATCH release that **changes no behaviour at all**. One document is
corrected and one reference plugin reports a field it was reporting
wrong. No primitive, no role, no event, no attribute and no manifest
field is added, removed or renamed; a page written against 2.11.0
behaves identically here.

### The changelog of the runtime declares its own numbering (PND-176)

The header of `js/nac.js` carries the v1.x changelog, and its entries
cite the normative text by section number -- `(sec 3.1)`,
`(sec 6.2.32)`. Nothing in this project had ever confronted those
numbers against the headings `SPEC.md` has. Measured on 2026-11-30:
**18 of the 19** name a heading the document no longer carries.

`sec 3.1` is the case that decided the outcome. It is cited five
times, and what the v1.9.0 entry called 3.1 -- the accessibility
hints, the braille label, the skip reason -- lives today in section 17
and, since 2.10, in section 2.5: **one old reference pointing at two
current ones**. Renumbering that is not correcting an index, it is
rewriting a historical record, which is what the errata of D-28
decided this project does not do.

Owner decision **D-39** (2026-11-30): the entries stay, and the
changelog says so at its entrance. That declaration ships in this
release, so an adopter reading the header of the runtime they
installed is told why a reference does not resolve instead of
discovering it against the document.

It is locked rather than left to goodwill
(`scripts/check-changelog-references.mjs`, red in
`scripts/test-changelog-references.mjs`, 8 cases). The lock holds two
populations apart on purpose: the changelog is frozen -- it stops at
v1.9.0 -- and must not move, while the **57** references in live code
comments below the header are *ratcheted*. Those are not historical
and are registered as PND-181 for the owner; the gate refuses the
58th rather than demanding the 57.

### `objects.index` reports a label as it was typed (PND-179)

In the Excalidraw reference plugin of SPEC 15.12.8
(`demos/v29-excalidraw-canvas/`), `object.label` wrote a label and
`objects.index` read it back **different**. Excalidraw re-lays out the
text of a bound label to the width of its container and keeps the
laid-out form in `text`, the typed one in `originalText`; the plugin
published `text`. So a label written as `Approved + notified` into a
200-unit-wide box read back with a newline where the second space had
been: the verb reported ok, the index answered with a string the agent
had never written, and the comparison of the two failed for a reason
the contract never named.

Owner decision **D-40** (2026-11-30): the index publishes **both**.
`label` carries what was typed -- the data -- and `label_wrapped`
appears only when the application laid it out differently.

Which of the two feeds the NAME is not a preference: 15.12.8 rule 3
says identity comes from the data and never from the screen, so the
derived name reads the typed form. Reading the laid-out form would
make an object's automatic name depend on the width of its own box the
first time a single word is wider than the box.

Receipt: `demos/v29-excalidraw-canvas/` now runs **52 of 52** in a
real Chromium (was 47), five of them on this defect, and the first of
the five asserts that the editor really did break the text -- a label
that happened to fit would assert nothing. Both halves of the fix were
reverted in the plugin's bytes and the new assertions went red
(3 of 52, then 2 of 52).

This is a demo plugin and not part of the published package: it
reaches adopters through the site, not through `npm install`.

## 2.11.0 -- 2026-11-29

A MINOR release, and additive from end to end: the surface that gives
section 15 its name finally gets its row in the doors table, and the
interior of a canvas gets a convention for being enumerated. **No
primitive, no backend and no manifest field is added**, nothing is
renamed, nothing is deprecated and no default moves. A page or a
manifest written against 2.10.0 behaves identically on 2.11.0.

### The row the table did not have: drawing and scene canvases (SPEC 15.12.8)

Section 15 is called *"Plugin extension contract -- canvas + API
surfaces"* and its motivation has named Collabora, Figma, Excalidraw
and Miro since v2.5. The table of 15.12, which exists so that an
evaluator *"finds their own case named instead of inferring it from
the silence"*, had eight rows and none of them was a drawing editor --
while the `canvas` role asserted that 15.12 had assigned it a door.
Owner decision **D-38** closes that by sending the surface in, and by
splitting it into the two rows it really is:

| Surface | Door |
|---|---|
| Drawing and scene canvases (Excalidraw, Figma, Miro, Collabora, a chart painted into a `<canvas>`) | extension contract |
| The raster of a canvas (reading the bitmap, OCR over it, pointing by pixel) | out of scope, declared |

### The index of the interior -- a convention, not a primitive

Routing into a canvas was never the hard part: an editor has an API,
`sdk-call` reaches it, and since 2.6 `registerApiHandle` reaches an
API object that never lands on `window`. What was missing was
**enumeration**: `narrate`, `tree`, `context` and `snapshot` resolve
by querying the document, so a board with five hundred objects
answered with nothing.

15.12.8 declares the convention that closes it. A plugin whose surface
has an interior declares a state path `objects.index`, answering one
entry per object with `id`, `name` and `class` required, and `label`
plus a `box` in the application's own declared units where it has
them. Three rules carry the weight:

* **Identity comes from the data, never from the screen.** The
  application may rebuild an object -- the library's own handle
  changes -- and the name an agent holds survives.
* **An object the index does not carry is `plugin.object_not_found`;
  an object that is in the index and out of view is
  `plugin.object_offscreen`.** The same distinction 15.12.1 draws
  between a row that does not exist and a row that is not painted.
* **The raster stays out.** No verb points by pixel, no state returns
  the bitmap, nothing does OCR.

It also names the verbs a canvas plugin SHOULD use -- `object.create`,
`object.connect`, `object.move`, `object.resize`, `object.style`,
`object.label`, `object.select`, `object.delete`, `scene.clear`,
`view.fit`, `view.scroll_to` -- so two canvases written by two teams
look the same to an agent.

What 15.12.8 **declares rather than fixes**: the four document-resolving
functions stay blind to plugin interiors. Teaching them to answer
would change the behaviour of published calls that today return a
known empty, and section 12 promise 3 is worth more than the
convenience.

### Two receipts, against libraries this project does not control

* `demos/v29-excalidraw-canvas/` -- a real **Excalidraw 0.17.6**. The
  agent draws a twelve-object diagram through `NAC.call`, enumerates
  it, and then changes the colour, size, position, label and selection
  of the objects it drew. **47 of 47** assertions, each effect checked
  twice: through the protocol and against the library's own API.
  Asserted on every run: while twelve objects are on the board, the
  editor contributes **zero** addressable nodes to the DOM and
  `NAC.tree()` finds none of them.
* `demos/v29-chartjs-canvas/` -- a real **Chart.js 4.4.7**. One
  `<canvas>` element in the document, three series and fifteen points
  in the index, each with the number the chart painted. **26 of 26**.
  Its classes are the roles section 1 already declares for the same
  concepts, `chart-series` and `chart-point`.

Both are in the release chain, so a demo that stops passing stops the
delivery.

### The landing page, rewritten in ten languages

The limit card said *"the toolbar around the drawing can be named; the
drawing cannot"*, which contradicted the `canvas` role in the
normative text -- in ten languages. It now states the limit that is
real: the raster. The surfaces section gains its fifth card with both
receipts quoted, and `scripts/check-surface-doors.mjs` refuses a tree
where the old sentence comes back, where the two new rows disagree
with the table, or where a quoted receipt is a number no runner
produced. Its red is `scripts/test-surface-doors.mjs`, 39 cases.

### No API change

`NAC.version` is `2.11.0` and `NAC.spec_version` is `2.11`. Nothing
else in the public surface moved.

## 2.10.0 -- 2026-11-29

A MINOR release, and additive from end to end: eight roles join the
closed vocabulary, one verb joins the public API, and the ATTRIBUTE
vocabulary gets declared for the first time. Nothing is renamed,
nothing is deprecated, and no default moves. A page written against
2.9.1 behaves identically on 2.10.0.

### The attribute vocabulary (SPEC 2.5) -- and one correction

Section 1 has declared the role vocabulary since v1. The `data-nac-*`
ATTRIBUTES never had a section: the normative text named eleven of
them in passing prose while this runtime read **forty-four** and wrote
seven more. So an adopter who wrote `data-nac-value` -- which
`click()` reads to decide whether the `nac:field:changed` that follows
belongs to the element it clicked -- depended on something the
contract had never promised.

`SPEC.md` **2.5** now declares all fifty-one, split the way the code
can be checked against: 2.5.1 the forty-four the runtime reads, 2.5.2
the seven it only writes, reserved. **This declares existing
behaviour and changes none of it.**

One of the eleven the old prose named was wrong, and it is corrected
rather than implemented: **`data-nac-hint` has never existed in this
runtime, in any version.** The attribute is `data-nac-a11y-hint`,
which the normative text had never named. Section 15.11 says the right
name now.

Two things changed in the published contract API as a result, both of
them accuracy rather than capability:

* `roles[]` carried **95 entries for 78 distinct roles** (`option` and
  `menu-item` three times each, thirteen more twice). The builder read
  the role Set with a regex that was blind to comments, and every
  comment in that Set names roles in quotes. It is 78 now.
* `attributes[]` carried 49 names scanned from one file with the same
  blindness -- including `data-nac-confirmation-message`, announced in
  the v1.9.0 notes below and read by nothing in any version since. It
  is now the 51 that 2.5 declares.

No published API changed shape. A consumer that enumerated the
vocabulary from the contract was getting a list whose length was not
the size of the vocabulary; now it is.

### Eight roles that complete a family (SPEC 1.2)

Every word here was the missing member of a family this protocol had
already declared, and each one carries the measurement of how its
concept is written in the reference tree today:

| Role | What was already declared | Measured today |
|------|---------------------------|----------------|
| `cell` | `data-table`, `row` -- and `dt_set_cell()` / `nac:dt:cell_edited` since 2.1 | 8263 `<td>`, none addressable |
| `column-header` | `sort-control`, which is a header that *sorts* | 1429 `<th>`, one with a role |
| `form` | `region`, which says nothing about submit | 11 `<form>`, one addressable |
| `menu-item` | `menu` | 113 entries written as `option` |
| `badge` | `status`, which is a live region | 256 badge classes vs 5 `status` |
| `tooltip` | `label` (the name), `note` (an aside) | 12 `title=` attributes |
| `progress` | `skeleton` (not loaded), `empty-state` (nothing here) | the concept does not exist here |
| `image` | `avatar`, which is a specialised image | zero `<img>` in 307 pages |

Seven are read-only and join the list of roles with no completion
event in 6.4, which moves from forty-six to fifty-three. `menu-item`
is the one that is operated: it answers with the `action` contract,
for the same reason `button` did in 2.7. A page that marks its menu
entries `option` keeps working untouched.

One candidate was considered and **not** declared: `validation-message`.
The word for that is `feedback`, which `read_feedback()` already
consumes.

### `NAC.declare_completion_event(role, events)` (SPEC 1.4.1)

Of the seventy roles of 2.9, twenty-four had a completion event and
forty-six did not -- and five of those forty-six are clickable in any
real application: `row`, `list-item`, `menu`, `chart-point`,
`timeline-item`. `click()` on one of them waited out the full
five-second timeout and then refused. The refusal was CORRECT: this
protocol has no event for a row selection, and declaring one in the
specification would have been worse -- an event the document names and
no runtime emits is what a conformance run has to refuse.

The host knows which event its widget fires, so now it can say so:

```js
NAC.declare_completion_event('row', ['nac:dt:selection_changed']);
```

Page-scoped, like a registered role. It refuses a role that already
has a canonical family (a page does not get to redefine `tab`), a role
that is not canonical at all (that is `register_role`'s door), an
event name outside `nac:*`, and an empty list. Idempotent on an
identical re-declaration, and it throws on a conflicting one.
`roles()` reports it under a new `host_click_events` key, kept apart
from `click_events` so a consumer never has to guess which half of
the contract an answer came from. It touches no element, so it works
under the headless profile of section 19, and it emits
`nac:completion_event_declared` -- the 133rd event -- because a
declaration that leaves no trace is invisible to an audit.

**What did not change:** a host that declares nothing gets exactly the
2.9 behaviour, including the timeout message, which now also names
this door.

### Receipts

`runtime/test/declare-completion-event.mjs`: 70 checks, of which seven
are red mutations planted in the runtime's own bytes -- including the
one that matters most, click() no longer consulting the declaration.
`runtime/test/roles-click.mjs` covers the eight new roles
automatically, one harness per role. The nine role registries and both
directions of the event vocabulary agree: 78 roles, 7 aliases, 133
events.

## 2.9.1 -- 2026-11-28

A PATCH release, and every line of it came from an adversarial review
of the published 2.9.0 run on 2026-11-28. Nine findings, nine fixes,
no new capability and no change to the contract's vocabulary. Two were
security defects with a proof-of-concept that ran before the fix was
written.

### The two that were exploitable

**`edit_field` executed its own argument (XSS).** The editor built its
title with `innerHTML` and concatenated the `nac_id` into it, so an id
carrying markup ran. The pattern is the one the spec asks adopters for
-- ids built from data, `"row." + title` -- which makes a user-supplied
title a stored XSS triggered when an agent opens that row's editor.
Measured in Chromium: `data-nac-id='row.<img src=x onerror=...>'` plus
`NAC.edit_field(thatId)` set the flag. The title is now written as
text, the way `toast()` and `confirm_dialog()` already did -- the same
`<span class="title">`, same styling.

**The interop sent the host's bearer wherever the peer pointed.**
`import_remote_tree(payload, conn)` takes the connection from the HOST
and the payload from the PEER; the ack subscription was built from
`payload.ack_endpoint` and carried `conn.bearer` on the query string,
with no same-origin check. A peer could name its own collector and the
browser delivered the credential. Now the credential travels only to
the origin of `conn.endpoint`, or to an endpoint the host names itself
in the new `conn.ack_endpoint`. A same-origin `ack_endpoint` -- the
shape every real bridge has -- still works. A cross-origin one is
refused by name on the handle (`handle.ack_refused`) and announced as
`nac:interop:ack_refused`, never in silence. The bearer still rides the
query string, because `EventSource` cannot carry headers: that is why
pinning the origin is the fix.

### SPEC 19.3 now applies to the family, not to eight names

19.3 lists eight primitives and then says *"and any other that
resolves a name by querying the document"*. Measured: 69 of the 151
exports still died with a raw `ReferenceError: document is not
defined` in a process with no document -- the same defect D-26 closed
one layer up. All of them now refuse by name with `no_document`,
**through the channel each one already used**: a primitive that returns
a promise rejects, one that returns a value throws. `NAC.documentPrimitives()`
publishes the declaration so a caller can ask before calling.

The worst of the 69 was **`wait_for`**, which scheduled its timeout
BEFORE touching the document: the error came out of the timer, outside
every `try/catch` the caller could write, and **killed the Node
process**. A `.catch()` could not reach it. Guarded at entry now, so
no timer is ever scheduled.

### A `nac_id` is escaped before it reaches a selector

Every id the runtime resolves went straight into a quoted attribute
selector. An id with a double quote closed the string and the browser
answered with a raw `DOMException` ("is not a valid selector") where
the contract promises `not_found`; a comma could continue the selector
LIST and resolve a different element. 59 interpolations now go through
one escaper, which escapes the only two characters that can break out
of a CSS string and leaves the dots in every id alone. Not
`CSS.escape()`: that one escapes for use as an identifier.

### Smaller, and each measured

* **A colon in a peer's `app_id` made an ambiguous namespace.**
  `remote:<ns>:<peer_id>` splits at the first colon, and the namespace
  defaults to the `app_id` the peer chose: a peer declaring
  `"bank:widget"` routed `remote:bank:widget:pay` to an unrelated peer
  named `bank`. Refused at import now.
* **An outgoing `postMessage` with no declared `target_origin` went
  to `'*'`.** It now goes to the origin of the iframe the adopter
  pointed at, read from its `src`, and says so once per message.
  `'*'` survives where it is the only thing that works -- `srcdoc`,
  `about:blank`, no `src` -- and where an adopter declares it.
* **`nac validate --harness` runs the page inside a Node `vm`**, and a
  `vm` is not a security boundary. The implementation has said so since
  it was written; the CLI help and this package's README now say it
  too, where an adopter reads.

### No behaviour of the contract changed

No role, event, attribute or manifest field was added, removed or
renamed. The one API addition is `NAC.documentPrimitives()`, which
reports a declaration. Everything else is a refusal that used to be a
crash, or a destination that used to be "anywhere".


## 2.9.0 -- 2026-11-27

A MINOR release, additive, and the one this project found by measuring
**itself**. Three things: the **document vocabulary** (five roles), a
static validator that follows a `<script src>` reference, and -- added
on the same day, by owner decisions D-30 and D-31 -- a **fourth package
entry** and the first mention of `declareVirtual` in the normative text.

### A fourth entry: `@nac3/runtime/mcp-interop` (D-31)

Cross-app navigation ships. `js/nac-mcp-interop.js` had been in `main`
with a header that said *"v2.3 PREVIEW. Lives in branch
feat/nac-interop-mcp"*, while the build emitted three bundles -- so
`npm install @nac3/runtime` brought none of it, and the tree insinuated
a capability that no door delivered (`PND-137`).

```js
import '@nac3/runtime';              // first: the runtime
import '@nac3/runtime/mcp-interop';  // then: this
```

It adds four members to `window.NAC` -- `export_tree`,
`import_remote_tree`, `list_remote_apps`, `disconnect_remote` -- and
teaches the ordinary primitives the `remote:<namespace>:<peer_id>` id
form, so a second application becomes addressable **by name** from the
first. Its specification is `docs/NAC_INTEROP_MCP.md`.

It is **optional**: nothing in `SPEC.md` requires it and no conformance
level mentions it. Publishing it surfaced two real defects, both
measured before they were written:

* the file ended in `})(window);` -- the only one of the four published
  sources that demanded a browser global, so the ESM and CJS bundles
  could not have been loaded outside one. It now carries the same
  `typeof window !== 'undefined'` guard its three siblings carry.
* the three functions that report through DOM events died with
  `ReferenceError` in a process with no document. They now refuse by
  name with `no_document`, which is the rule **D-26** wrote for the
  core primitives in 2.8.0. `list_remote_apps()` reads state only and
  works anywhere.

### `declareVirtual` is named in 15.12.1 for the first time (D-30)

A behaviour clarification, not a code change. Section 15.12.1 (2.7.0)
sent virtualised collections to the extension contract of section 15,
and `NAC.declareVirtual(spec)` -- in the extensions module since 2.0 --
answers the same surface through the DOM door, returning `null` for
BOTH failures where rule 3 of that section requires two distinct codes.
The owner blessed the 15.12.1 door: a virtualised collection enters
through the extension contract, and `declareVirtual` is **the path that
came before it and keeps working**. It is neither removed nor deprecated
into a warning (promise 7 of section 12), and the text now says what it
cannot do, so the choice between the two stops looking like taste.

### The five roles, and why the measurement was in the tens of thousands

The 2.8.0 vocabulary closed the gap between what the normative text
declared and what this tree USED -- in manifests and in scripts. It did
not close the one in the **markup the site serves**. Measured with the
published validator over the whole tree on 2026-11-27:

| What | Before | After |
|---|---|---|
| Roles section 1 declares | 65 | **70** |
| Roles with no completion event (6.4) | 41 | **46** |
| Elements on served pages carrying an undeclared role | **45 677** | 0 |
| Pages affected | 526 | 0 |
| Registries the role gate confronts | 7 | **9** |

Those 45 677 elements were not hand-written markup: a single producer
emits them -- the generator that renders this specification as a NAC3
page. So the document that declares the vocabulary was being served
marked up in words it did not declare, 354 times per page, and the only
thing that could see it was the published validator at severity `warn`,
which nobody was running over the whole tree.

The five are `heading`, `list-item`, `code`, `code-inline` and `note`
(SPEC.md 1.2, **Document**). All read-only; all in the no-completion-event
list of 6.4, never in the click family map -- putting a read-only role in
that map would make `click()` promise a completion nobody emits.
`list` and `paragraph` were already declared, so `list-item` and `heading`
being absent was half a family, which is why the count was what it was.

Two new registries in `check-role-registries.mjs`: the **markup the site
serves** (the one nothing was reading) and the **prose list of 6.4** (a
hand-written count nobody compared with the runtime).

### The lint follows a reference

Until this release a `NAC.register_role()` call living in the file a page
names with `<script src>` was invisible to the static lint: it reads one
file at a time and did not follow the reference. An adopter who puts the
plugin in its own file -- the normal thing to do -- had no lock in either
direction: a real asymmetry went unreported, and a legitimate
`nac3.roles.json` was reported as `role_registration_orphan` because the
only call using it was in a file nobody read.

The lint now reads a reference that is **relative**, resolves **inside**
the linted root and **exists**. A remote URL, a root-absolute path (whose
meaning depends on a mount the lint does not know) and a path that climbs
out of the root are still not read -- and when not reading one could
change the verdict on a page, the lint now SAYS so (new `script_not_read`,
severity `warn`) instead of going quiet. The finding is attributed to the
file that contains the call and names the page that loads it.

### Compatibility

Additive throughout. No canonical role changed meaning, no published event
was renamed, no spelling that worked stopped working, and a manifest
written against 2.6.0 registers and runs unmodified.

## 2.8.0 -- 2026-11-25

A MINOR release, and the largest addition of surface the protocol has
had: **the vocabulary**. Additive throughout -- no canonical role
changed meaning, no event was renamed, and every spelling that worked
before still works.

### Why this release exists, measured

Counted on the tree, not read off a document:

| What | Before | After |
|---|---|---|
| Roles the normative text declares | 20 | 65 |
| Distinct roles in use in the tree | 67 | 67 |
| In use and declared **nowhere** | **52** | **0** |
| Events the runtime emits | 121 | 121 |
| Events the normative text names | 16 | **121** |
| Gates confronting the role registries | 0 | 2 |
| What `nac3 validate <dir>` said about a role invented at random | `Total findings: 0` | reports it |

The 52 undeclared roles were not cosmetic. `NAC.click()` picks the
event it waits for from the role on the target, and a role it does not
know falls back to the `action` family -- so a click on a widget that
answers with `nac:map:marker_selected` waited five seconds for
`nac:action:succeeded`, timed out, and reported that **the widget** had
not acknowledged. The project had already paid that bill twice, for
`field` in 1.6.4 and for `sort-control` in 1.6.6, and both times fixed
the one role instead of the class. This release fixes the class.

### Added

- **45 surface roles** (SPEC.md 1.2): maps (3), charts (3), calendar
  (2), tree (3), timeline (2), carousel (2), live regions (6),
  overlays (3), value-bearing controls (4), the containers whose
  controls were already declared (6), identity and interface state
  (4), and structure (7). Grouped by family, each with what it means
  and what it emits.
- **The complete event vocabulary** (SPEC.md 6.4): all 121 events the
  reference runtime emits, with what each one means, in 23 families.
  Four duplicate pairs are resolved -- one spelling marked canonical,
  the other kept emitted -- and the distinction between a *completion*
  and a *state* is stated once and applied throughout
  (`nac:carousel:advanced` is a verb finishing;
  `nac:carousel:slide_changed` is the view moving, which it does on its
  own when autoplay runs).
- **12 click completion families** for the clickable surface roles,
  and **33 more roles declared as having no completion event** (41 in
  total now) -- the absence is part of the contract, so the timeout
  message can say which of the two happened instead of blaming the
  widget. The two maps partition the 65 canonical roles exactly: 24
  with a completion event, 41 declared without one, nothing in both
  and nothing in neither, and a gate that refuses any other state.
- `tab` gained its failure event. `nac:tab:activation_failed` had been
  emitted since 2.2 and was not in the map, so a click on a tab whose
  activation was *refused* waited out the full timeout instead of
  rejecting at once.
- **`NAC.register_role(name, spec)`** (SPEC.md 1.4) -- the vocabulary
  becomes extensible from outside the repository, which is the hole
  the 52 undeclared roles came through. A host declares a role and its
  completion events; from then on the manifest validator accepts it,
  `click()` waits for *its* events, and `NAC.roles()` reports where it
  came from. It refuses to redefine a canonical role or a declared
  alias, and refuses a second, different definition of the same name.
- **`NAC.roles()`** and **`NAC.canonical_role(role)`** -- the
  vocabulary published as data, with the provenance of every word.
- **The static half of the registry**: `nac3.roles.json`, which
  `nac3 validate <dir>` reads so a role declared in JavaScript is not
  reported as unknown by a validator that cannot execute the page.
  Kept honest in both directions by `role_registration_undeclared`
  (error) and `role_registration_orphan` (warn).
- **Two new gates with their red proofs**:
  `scripts/check-role-registries.mjs` confronts the five places the
  role vocabulary lives, and `scripts/check-event-vocabulary.mjs`
  confronts the events the runtime emits against the ones section 6.4
  names, in both directions.

### Changed

- **7 declared aliases** (SPEC.md 1.5): `treenode`, `timeline-entry`,
  `input`, `textbox`, `panel`, `fab` and `dropzone` resolve to their
  canonical roles instead of being treated as unknown. The runtime
  resolves an alias before anything else looks at a role, so a page
  written before 2.8 gets the *right* completion event rather than the
  action fallback.
- The static lint separates `dom_role_unknown` (this word does not
  exist) from `dom_role_legacy_spelling` (this word has a canonical
  form, and here it is). The same split on the manifest side gives
  `manifest_role_legacy_spelling`.
- The canonical role table and the alias table are both DERIVED from
  SPEC.md by `scripts/spec-levels.mjs`. Neither is typed twice.

### Fixed -- two places where the document and the code disagreed

Both are rule 10 of `docs/WORKING_AGREEMENT.md` applied as written: the
current behaviour IS the specification, so the text is what moved.

- **`subscribe` is synchronous, and section 15.2 said it was not**
  (PND-131). The published signature already returned a
  `SubscriptionHandle` and `js/nac.js` already declared
  `function subscribe(...)` -- not `async` -- throwing a `NacError` on
  every failure path. One sentence of prose said the opposite, and
  three more inherited the mistake by lumping `subscribe` in with
  `call` and `read` (the fail-closed rule of 15.4 and the error list of
  15.9 both said "reject"). All four corrected.

  Why it was not a typo: a consumer that believed the prose writes
  `await NAC.subscribe(...)` -- which happens to work, since awaiting a
  non-Promise is free -- and then guards it with `.catch()`, which does
  not. The throw escapes uncaught and the page loses the very error the
  protocol named for it.

- **The READ surface was published and never declared** (PND-129).
  Section 5.2 listed four introspection verbs; the runtime's own
  `/* read */` export group holds eight. `NAC.find` -- the resolver
  every other verb is built on -- appeared in this document exactly
  once, in the sentence the audit added the day it was found. `list`
  and `snapshot_state` were in the same state. Section 5.2 now declares
  the whole group, including the three v2.8 additions, and says what
  `find` is for: checking a precondition without touching the page.

### Added -- a THIRD mode for `nac validate`: decide in Node what does not need a browser

The CLI had two modes and the gap between them was the size of a
feature. Pointed at a URL it reports a conformance level; pointed at a
directory it answered

    Conformance level: NOT DECIDABLE IN THIS MODE
      A static lint reads files; every requirement of SPEC.md section 8
      is about what the RUNTIME registered and what the page DOES.

The reasoning is right and the conclusion is too strong. Between
reading bytes and driving Chromium there is a rung this project
already built eighteen times -- the runtime mounted in Node over a
synthesised document -- and "the page registers at least one manifest"
never needed a browser.

`nac validate <page> --harness` is that rung. It parses the markup into
the synthesised document, loads the runtime, **runs the page's own
scripts** in a sandbox with no network, and asks the runtime the same
questions the browser mode asks -- with the **same observer and the
same decider table**, exported from `cli-url.mjs` rather than copied,
because two rungs with two opinions about what the contract says would
be worse than one rung.

**It decides five of the eleven requirements and declares the other
six, each with the reason it cannot.** That ratio is the deliverable,
not a shortfall:

- three are a human judgement no tool makes;
- two are behavioural -- the completion event comes from the page's
  handler, so they need the page driven;
- and one is `validate_global({probe: true})`, which asks the document
  whether an element is REACHABLE. A synthesised document answers
  whatever its stub decides, so deciding it here would be measuring
  the stub. The published contract calls that requirement `static`
  because in a browser no driving is needed; in Node it is not, and
  this mode says so instead of inheriting the word.

A mode that decided eleven of eleven would be lying about at least one,
and the one it would lie about is `isTrusted`: in a synthesised
document the fixture writes that flag, so a harness can only ever
check that the code LOOKS at it.

**And what it decides, it decides in both directions.** An id a
manifest advertises that nothing paints makes "`NAC.click(id)` works
for every advertised id" **false** without driving anything -- the
negative half of a requirement whose positive half is undecidable
here. Three fixtures are the controls: a page with no manifest (level 1
REFUSED, naming `L1-bb23d963`), a page advertising a ghost id (level 1
REFUSED, naming `L1-1f78457d`), and a page that satisfies everything
decidable -- which still reaches **no level**, and that is the honest
outcome.

`--requirements` prints all eleven with the verdict and the reason,
because a level without the list of what nobody measured reads as a
certificate. Exit 1 only when a level 1 requirement was decided to
fail: a mode whose normal answer is "not asserted" must not exit
non-zero for it, or the honest declaration costs the exit code.

Two structural changes came with it, both of them about having ONE
implementation:

- `runtime/test/lib/dom-harness.mjs` moved to
  `runtime/src/dom-harness.mjs` and is now **published** as
  `dist/dom-harness.mjs`; the old path is a re-export, so the eighteen
  suites that import it keep working byte for byte. A second document
  stub written for the CLI would have been a second answer to "what
  does this runtime need from a document", and the two would have
  drifted the first time the runtime touched a new DOM API.
- `loadRuntime()` gained `runtimeSource` / `extensionsSource`: the
  battery reads `js/nac.js`, the installed CLI reads `dist/nac.cjs`,
  and neither guesses.

Receipt: `runtime/test/cli-harness.mjs`, 45 assertions with five
in-memory mutations -- the declarations removed so the mode claims all
eleven, the page scripts not run so the manifest is never seen, the
unresolved-id failure turned off, the runtime mounted twice, and the
markup not parsed. Five planted, five caught.

### Added -- the demo register_role shipped without, and the defect it found

`NAC.register_role()` (section 1.4) shipped in 2.8.0 with 68 assertions
over a stub DOM and 13 red mutations, and with **no demo exercising it
on a page** -- the only one of the twenty pieces of the vocabulary
release that was half delivered (PND-132).

`demos/v28-register-role/` is a Gantt widget whose role the protocol
does not have, declaring its own vocabulary, and
`scripts/run-demo-v28-register-role.mjs` drives it in Chromium: **32
assertions, no network**, in the chain. Three of its claims are the
ones a stub cannot answer:

- **`click()` waits for THIS role's completion event.** That is the
  entire cost of the 52 undeclared roles: an unknown role falls back
  to the `action` family, waits five seconds for an event the widget
  never sends, and reports that *the widget* did not confirm. The
  three bars are driven one by one, each confirms with
  `nac:gantt:bar_moved` in milliseconds, and the application's own
  state moves with it. With `expected_plugin_version` passed, because
  turning `STRICT_VERSIONING` off would have made the demo exercise
  less than it claims.
- **The two declarations agree** -- the runtime one and the
  `nac3.roles.json` the static validator reads. The runner executes
  the built CLI over the demo directory, then copies it **without**
  the JSON and asserts the validator refuses: a pass that cannot fail
  is not a receipt.
- **The five refusals refuse in a browser**: a canonical role, a
  declared alias, an illegal name, a completion event outside this
  protocol, and a second definition of a role already registered --
  while an identical re-registration stays idempotent.

**And writing it measured a defect in the shipped validator.** The
lint looked for `nac3.roles.json` at exactly one path, the lint root,
while section 1.4 says the declaration goes *next to the markup*. The
two agree while an adopter lints the directory their page lives in and
disagree the moment anyone lints a PARENT -- which is what the runtime
battery does when it runs `nac validate demos`. Every `register_role`
call in a tree came back as `role_registration_undeclared`, at
`error`, over a registry sitting right beside the page: the validator
reporting a page as wrong for doing what the specification asks.

A file's registry is now every `nac3.roles.json` on the path from the
lint root down to its own directory, nearest one winning; a root
registry still covers everything under it. `role_registration_orphan`
is reported against the registry that carries the declaration instead
of a path at the root that may not exist. Six cases in
`runtime/test/lint-rules.mjs` section 9, including the one that
matters in the other direction: a `register_role` with no registry
anywhere above it is **still** an error.

Three mutations planted, three caught: the root-only lookup (four reds
in the lint suite, one in the demo, and `nac validate demos` going red
in the battery), the JSON removed (three reds in the demo), and the
runtime registration removed -- which does not even reach an assertion,
because the strict runtime then refuses the manifest and the page never
finishes booting. That last one is the asymmetry this release exists
about, arriving as a boot failure.

### Fixed -- the one receipt against a library we do not control was not reproducible

`scripts/run-demo-v26-leaflet-plugin.mjs` gave **2 green runs out of 8**
on 2026-11-25 and 5 of 8 on 2026-11-27. It is the only receipt this
project has against a third-party library, the landing and section
15.12.3 cite its score, and PND-130 said its three failing assertions
were rAF timing plus a missing network. Both halves of that diagnosis
were wrong, and the measurement is worth more than the fix:

- **Leaflet drops a `setView` issued while it is animating a zoom --
  silently, reporting success.** `_tryAnimatedZoom()` opens with
  `if (this._animatingZoom) { return true; }`, and `setView` takes
  that `true` for "moved". Instrumented on this tree: the map reached
  the E-5 step with the previous step's animation still running (the
  step confirms with `NAC.expect` on the zoom VALUE, which is correct
  -- the library sets it early and keeps animating), the move never
  happened, and the three assertions reported a **protocol** failure
  for a viewport that had never changed. The runner now waits for the
  library to go quiet on its own public events -- not on
  `_animatingZoom`, because a test that reads a private field of its
  subject breaks on the subject's next patch release and tells nobody
  why -- and the **38th assertion is that precondition**: that the map
  really moved. A red run now says which of the two failed.
- **The machine was never offline.** unpkg answers and the library
  under test really loads; what fails is `tile.openstreetmap.org`, 16
  requests a run. The runner **serves every tile itself** from a 1x1
  PNG in its own bytes. So this demo needs a network for the
  **library** -- by design: a local copy of Leaflet would be a
  different claim -- and not for the map. The published page keeps the
  real tile layer, because that page is what an adopter copies.

**38/38, ten runs in a row**, and it runs **in the chain** now, which
is the lesson of PND-124: the receipt nobody runs stops being a
receipt. Measured which half of the fix carries the weight, because a
fix with two parts and one reason is a fix with a part nobody tested:
with either wait in place the demo is green three runs of three; with
**both** removed, red three of three. `animate:false` on the move is
defence, not a lock -- removing it alone changes nothing, and this
entry says so rather than implying three locks where there is one.

### Fixed -- the brownfield path planted four roles the protocol does not declare

Measured 2026-11-26 against an ERP with 920 interface modules -- the
exact case `NAC.autoRegister` and `NAC.adopt` exist for -- and fixed on
2026-11-27 (PND-135).

`_deriveRole()` in `js/nac-v2-extensions.js` returned four words no
registry of this protocol declares, and the three registration paths
WROTE the word onto the adopter's element:

| It derived | For | Now |
|---|---|---|
| `link` | `<a href>` | `action` |
| `toggle` | a checkbox or radio | `option` |
| `select` | a `<select>` | `combobox` (`listbox` when `multiple`) |
| `interactive` | anything else | **nothing**, and the refusal is reported |

None of the four is in the normative table of section 1, none is one
of the seven declared aliases of 1.5, and none is in the runtime's own
known-role set. That is not a tidiness complaint: section 1.3 says a
NAC-strict runtime SHOULD refuse an unknown role at register time and
strict has been the default since 2.3, so the path this project opened
in 2.0 to adopt a legacy tree produced exactly what the adopter's own
runtime rejects. It is the asymmetry 2.8.0 closed for the 52 roles the
tree used and the text did not declare, arriving from the other side.

**`interactive` was not mapped, because it is not a role -- it is the
absence of one.** Declaring the four as new vocabulary was the wrong
half of the fork: a vocabulary that grows every time a derivation
cannot decide is a vocabulary that means nothing. When nothing can be
derived, the element is still registered (its id and its label do not
depend on the vocabulary) and a new event says so:
`nac:autoregister_role_underivable`, carrying the slug, the tag, the
ARIA role it saw, and the three ways the adopter can answer it.

**The derivation now ASKS instead of asserting.** Every word it is
about to return goes through `NAC.canonical_role` + `NAC.roles()`, so
a legacy spelling arrives resolved (`panel` -> `region`), a role the
page declared with `NAC.register_role()` -- the door 2.8.0 opened --
is honoured here too, and a word a table gets wrong is refused at
runtime instead of planted. A host-supplied `derive.role` goes through
the same check, for the same reason.

**Changed behaviour, named because it is a behaviour change.** The
role is written to `data-nac-role`; it is no longer written into the
ARIA `role` attribute. Those are two different vocabularies and the
old code treated them as one string. For `button` and `link` it wrote
the element's own implicit ARIA role back onto it (no effect); for
`toggle`, `select`, `field` and `interactive` it wrote tokens WAI-ARIA
does not define -- verified in Chromium through CDP: the computed role
of a `<div role="interactive">` is **not** `interactive`, the user
agent ignores the token -- so no assistive technology ever saw any of
it, while `data-nac-role`, the attribute both the runtime and the
static lint read, was left empty. An attribute the page itself wrote
is still never overwritten.

Added with it: `nac:autoregister_role_underivable` in section 6.4 and
in the nine translations (132 events named, both directions), and a
SIXTH registry in `scripts/check-role-registries.mjs` -- the two
derivation tables, confronted against the normative role table, with
six new cases in its red.

Receipt: `runtime/test/autoregister-roles.mjs`, 52 assertions with 7
in-memory mutations, and `e2e/brownfield-adoption-check.mjs`, a legacy
page adopted in a real browser -- 16 elements adopted, 12 with a
declared role, **all 10 drivable ones clicked**, each confirming with
the event its own role declares (which is the mechanism the undeclared
words broke: an unknown role fell back to the `action` family and
waited five seconds for an event the widget never sent). It runs in
the chain, because the lesson of PND-124 is that a receipt nobody runs
stops being a receipt. Five mutations planted, five caught.

### Fixed -- the validator was blind to two of the three ways markup is written today

Measured 2026-11-26 while evaluating an ERP whose interface is 983
ASP.NET Razor views, and fixed on 2026-11-27 (PND-134). Both halves of
this entry are about the same sentence: `Total findings: 0`.

- **`nac validate <dir>` read three extensions and said nothing about
  the rest.** The walk accepted `.html`, `.htm` and `.php` -- in both
  of its call sites, as the same typed literal. An adopter whose
  markup lives in `.cshtml`, `.jsx`/`.tsx` (and this repository ships
  a React demo) or `.vue` got no files walked, no findings, and
  `Total findings: 0` -- which is the line a conforming tree prints.
  A false green: the adopter stops looking. The walk now accepts 28
  markup and template extensions, matched case-insensitively, as one
  exported list (`LINT_EXTENSIONS`) that `validate` and `plugins`
  share, so the two commands cannot come to disagree about what a tree
  contains.

- **And the list is only half of it, because a list of extensions is
  always one framework behind.** The lint now reports **how many files
  it read** (`Files read: N` in prose, `files_read` / `files` /
  `extensions` in `--json`) and **refuses** when it read none, with a
  new finding code `no_lintable_files` at `error`, so the exit code
  fails with it. `nac plugins` makes the same refusal: its old wording
  ("that is a fact about the tree, not an error") is false when it
  opened nothing. The way out is named in the refusal itself:
  `--ext=.foo,.bar`, which **adds** to the default list and never
  replaces it.

  Not `.js` or `.ts` by default, and that is a decision rather than an
  omission: JSX in a plain `.js` file is real, but the same extension
  holds every build script and bundle in a tree, and a validator that
  reports findings about code nobody serves is one that gets switched
  off. An adopter whose components live there says `--ext=.js`, and
  the refusal is what tells them so.

Receipt: `runtime/test/lint-rules.mjs` section 8 (27 assertions over
three new fixtures -- a Razor view, a React view and a directory with
nothing readable) plus seven process-level assertions in
`runtime/test/smoke.mjs` that read the exit code, which is the only
place the false green was visible. Six mutations, six caught: the
three-extension walk, the removed refusal, the refusal demoted to
`warn`, `--ext` replacing instead of adding, the dropped file count,
and a case-sensitive match.

### Fixed -- on Windows the harness mode ran a SECOND runtime and lost the
registration

The third mode skips a `<script>` the page loads when that script IS the
runtime this mode already mounted. Otherwise a second NAC installs over the
first and the report describes an instance that registered nothing -- not a
crash, a quieter thing. The check has two belts: the resolved path, and the
NAME, which is the only one that catches a page loading a DIFFERENT file
called `nac.js` (a vendored copy, a bundle, a stub). The name was matched
with a character class holding the POSIX separator alone, so on Windows the
second belt never fired. Measured, with a fixture that loads a local
`nac.js` that is not the runtime: the impostor ran inside the sandbox and
the mode answered `the observation failed inside the harness: N.manifest is`
`not a function` -- the second script had replaced the NAC the page had just
registered against.

Found by the deploy of this very release, on a Linux runner, and how it was
found is the half worth keeping. The red case at the bottom of the suite
prefixed `false &&` to the FIRST clause of an OR, which under JavaScript
precedence reads `(false && A) || B`. On Windows the second belt did not
match, so the mutation looked red and the case passed while proving nothing;
on Linux it did match, so the script was still skipped and the case FAILED.
The same mutation, two platforms, two wrong answers, and the suite was green
on the machine it was written on. It now disables the whole condition, both
belts, with a slice instead of a pattern that would have to restate the name
regex.

Receipt: `runtime/test/cli-harness.mjs` -- **48 checks** (45 before), green on
Windows and green on Linux in a `node:22-slim` container. The three new
assertions over `fixtures/harness/vendored-runtime-name/` were red on Windows
before the fix, with the clobbered-NAC error quoted above as their detail.

### Kept, deliberately

- `feedback` is a role, not an alias of `status`. It looked like a
  second word for the same thing until measurement found
  `NAC.read_feedback()` -- published since 1.3 -- filtering on it. The
  same measurement kept `label`, `row`, `toast`, `toast-region` and
  `banner`, each of which this runtime queries by selector. A role the
  implementation reads is part of the contract whether the document
  said so or not.
- `breadcrumb` and `pagination-control` are **containers**, not rival
  spellings of `breadcrumb-item` and `pagination-item`. That was
  measured, not assumed: in this tree `breadcrumb` sits on a `<nav>`
  and `pagination-control` on the pager's own element.
- `canvas` is declared as a role **and** declared insufficient: its
  interior is not in the DOM, so it is reached through the section 15
  extension contract, which is the door 15.12 assigned to that
  surface.


### Measured again at the cut (2026-11-27)

The table above was measured on 2026-11-25, the day the vocabulary landed.
Between that day and the publication the tree kept moving -- the validator
stopped reporting a false green on a project it could not read, the
brownfield adoption path stopped planting four words the protocol does not
declare, and the CLI learned to decide five conformance requirements with no
browser. Re-measured on the published cut, with the command that produces
each number:

| What | At the cut | Command |
|---|---|---|
| Canonical roles declared | **65** | `node scripts/check-role-registries.mjs` |
| Declared aliases | **7** | same |
| Registries confronted for roles | **7** | same |
| Events emitted, and named by 6.4 | **132**, both directions | `node scripts/check-event-vocabulary.mjs` |
| Release chain | **51 gates, EXIT 0** | `npm run check:release` |

**2.7.0 was never published to npm.** It was cut in this tree on 2026-11-25
and its changes reach adopters inside 2.8.0, so an install coming from 2.6.0
receives both minors at once. Both are additive: a manifest written against
2.6.0 registers and runs unmodified.

## 2.7.0 -- 2026-11-25

A MINOR release, and it carries the work that was staged as 2.6.1 on
2026-11-24. **2.6.1 was never published**: the renumbering happened
before any `npm publish`, and the reason is written here rather than
left to be inferred.

Why it is a minor. The 2.6.1 work was all correction, and a patch was
right for it. The release then grew three things a patch may not carry:
two NEW `validate_global` finding codes -- and section 10.1 says in
print that finding codes are stable across patch releases and new ones
arrive only in minor bumps -- plus six new runtime functions, plus
normative text in SPEC.md (sections 4.3, 10.1, 13, 15.9). The spec
version moves with it, **2.6 -> 2.7**, because this repository aligns
the runtime minor with the spec minor instead of inventing a second
convention. The 2.6.1 entry stays in the contract chain at
`api/v/2.6.1/`: the chain is append-only against git HEAD and a
published entry is never purged, so the chain reads 2.6.0 -> 2.6.1 ->
2.7.0 and 2.6.1 is an entry nobody could have installed.

**A manifest written against 2.6.0 registers and runs unmodified**, and
every addition below is off until a host asks for it. The one change in
observable behaviour is that `NAC.register` now REFUSES a manifest
whose `provenance.signature` does not verify -- which can only happen
to a host that both registered a tenant secret and signed its manifest,
neither of which was possible before this release.

### Added

- **HMAC-verified manifests (SPEC.md section 7.2), nine releases after
  the section was written.** 7.2 has published a worked example since
  1.9 -- set the tenant secret, pass a `provenance` block, "the runtime
  computes the expected HMAC ... and rejects manifests whose signature
  does not match" -- and none of it existed. `sign_provenance` /
  `verify_provenance` sign an EVENT's `detail.source` and have never
  looked at a manifest. Now: `NAC.set_manifest_secret(secret|secret[])`,
  `NAC.sign_manifest(m, secret?)`, `NAC.verify_manifest(m, secret?)`,
  and `NAC.manifest_provenance(slug)` for what `register()` could
  actually tell. `NAC.set_provenance_secret` (extensions) forwards to
  the core, so the example in 7.2 works exactly as written.
  Verification is SYNCHRONOUS -- a hand-written SHA-256 / HMAC, tested
  against the FIPS 180-4 and RFC 4231 vectors and against node's own
  `crypto` -- because `register()` is synchronous: built on
  `crypto.subtle` it could only have rejected a manifest AFTER making
  it live, which is silent damage with extra steps.
  Adopter safety: with no secret registered nothing is verified and
  nothing changes, and `manifest_provenance()` reports `verified: null`,
  which means NOBODY COULD TELL and is not a synonym for false. Closes
  audit N-36 / PND-045: a tool can now decide the first requirement of
  conformance level 3 instead of reporting it unverified forever.
- **`NAC.set_source(src)` / `NAC.get_source()` (SPEC.md section
  15.7).** 15.7 has told hosts since 2.5 that `source` defaults to
  `'agent'` and that they "MAY override via the existing
  `NAC.set_source(...)` mechanism". There were zero occurrences of
  `set_source` in `js/`, so a dispatch a HUMAN pressed was sealed
  `source: 'agent', trusted: false` and no auditor could tell the two
  apart (discrepancy D-09, now closed). It is an attestation BY THE
  HOST, not a measurement -- the threat model of 7.3 already says an
  agent with user-level access can do anything the user can -- so every
  change of the claim emits `nac:source_changed` and the override is
  itself in the log. The default is untouched.
- **`validate_global(opts)` honours `probe` (SPEC.md sections 5.2 and
  10.1).** The published signature has carried
  `opts?: {probe?: boolean}` since 2.5 and the function took no
  arguments at all, so `{probe: true}` was accepted and ignored and the
  level 3 check of section 8 was the level 2 check with a stricter
  threshold (audit N-35). `probe` is now DEFINED and implemented: two
  new buckets, `ambiguous` (code `nac_id_ambiguous_in_dom`, error --
  the same id on 2+ DOM nodes, so `find()` resolves it by document
  order and re-ordering the markup changes what an agent does) and
  `unreachable` (code `nac_id_declared_not_reachable`, warn -- mounted
  but behind `aria-hidden="true"`, behind `inert`, or not displayed,
  which is exactly what `click()` refuses with `NacError('hidden')`).
  Both buckets are always present and empty unless probing, so a 2.5
  consumer reads the same report, plus `probed` echoing the argument.
  The two codes are the first new finding codes since 2.5.0 and the
  reason this release is a minor.

- **`undrivable_until`: a gated surface, declared (SPEC.md 4.2).** The
  probe above was pointed at this project's own landing page and
  reported seven `nac_id_declared_not_reachable` findings -- the chat
  panel's ids, behind `aria-hidden` until somebody opens it. Correct,
  and useless to both parties: an agent read seven addressable ids,
  called `click()`, got `NacError('hidden')` and had nothing to do
  about it, while the author's only routes to level 3 were to stop
  declaring the surface (worse for the agent) or to stop painting it
  until opened (a rewrite of a published widget). An `elements[]`
  entry may now carry `undrivable_until: '<nac_id>'`, the id that has
  to be operated first. `click()` STILL REFUSES the hidden element --
  a field that unlocked it would be the silent damage this protocol
  exists to remove -- but the rejection carries `.gate` and names it,
  in the thrown `NacError` and in `nac:command:rejected`. The probe
  files it in a new `gated` bucket (`nac_id_undrivable_until_gate`,
  severity `info`) which is NOT a findings bucket: it is excluded
  from `ok`, from `has_errors` and from the zero-findings threshold
  of level 3, because declaring a gated surface is keeping the
  contract. And the declaration is CHECKED: a gate that no manifest
  declares, that is not mounted, or that is itself unreachable is
  reported as `nac_id_undrivable_gate_unusable` at severity **error**
  -- harder than the warn it replaces, because a promised way in that
  does not open is worse than no promise. Absent the field nothing
  changes. Four finding codes in this release now, not two.

- **The headless profile: the manifest as the surface, where there is
  no document at all (SPEC.md section 19, owner decision D-26).** The
  seventh surface of 15.12 -- a voice-only interface, a web IVR, a
  device with no screen -- enters here, and the answer is that the
  extension contract already WAS a capability interface: a plugin whose
  every binding is DOM-free is operable with no page. What was missing
  was the declaration and two defects. New API, all four synchronous:
  `NAC.profile(slug)` measures from the bindings whether a plugin needs
  a document (`{declared_headless, headless, dom_required}`);
  `NAC.setEventSink(fn)` / `NAC.eventSink()` carry the `nac:plugin:*`
  family over a bus that is not the DOM, with the SAME type names and
  detail shapes; `NAC.provenanceStatus()` reports which buses are live
  and counts every row that reached neither. New OPTIONAL manifest field
  `headless: true`, which is the only way into the profile -- it is
  never inferred -- and which `registerPlugin` then CHECKS against every
  binding, the whole state chain and not its first link, refusing with
  `invalid` and naming what needs a page. `plugins()` and
  `describePlugin()` carry `headless` so discovery can answer the
  question too. Two codes join the closed list of 15.9, taking it from
  ten to twelve: `no_document` and `provenance_unobservable`. Receipt:
  `demos/v27-headless-voice/` books an appointment end to end in a
  process with no `document` and no `window` -- 35 of 35 assertions, no
  browser, no network -- plus `runtime/test/headless-profile.mjs`, 74
  assertions of which 13 are red mutations.

### Changed

- **BEHAVIOUR: a DOM primitive called where there is no document now
  REFUSES by name instead of crashing (SPEC.md 19.3).** `find`,
  `click`, `fill`, `describe`, `narrate`, `tree`, `context` and
  `validate_global` threw a raw `ReferenceError: document is not
  defined` from whichever line happened to touch it first, which is not
  a code a caller can branch on. They now raise
  `NacError('no_document')` naming the way in that does exist. The worst
  of the eight was `validate_global()`, which returned `{ok: true}` for
  a tree that does not exist -- a false green a build step could have
  reported as a conformant page. Importing the runtime with no document
  is still supported and still silent, as it has been since 2.2.1; only
  CALLING one of those primitives refuses.

- **BEHAVIOUR: a provenance row that reaches nobody is now COUNTED.**
  Through 2.6 the `nac:plugin:*` emit did `document.dispatchEvent`
  inside a bare `try/catch`, so with no document every row vanished and
  the call still reported success -- the silent damage section 7 exists
  to remove, committed by the runtime itself. The drop now lands in
  `provenanceStatus().dropped`, and a row lost to a sink that throws in
  `sink_errors`. The call itself is unchanged OUTSIDE the headless
  profile: counting is the floor, and refusing for everybody would have
  made an upgrade break every adopter running the runtime server-side.
  INSIDE the profile (a manifest that declares `headless: true`) a call
  with neither bus available is refused BEFORE the effect with
  `provenance_unobservable`.

- **BEHAVIOUR: `click()` now refuses a target hidden by an ANCESTOR,
  not only by itself.** Found on 2026-11-25 by the suite written for
  `undrivable_until`. The two checks in `click()` read the element
  itself -- its own `aria-hidden`, its own zero-size rect -- while
  `validate_global`'s probe reads `closest('[aria-hidden="true"]')`,
  `closest('[inert]')` and the computed style. So the two disagreed
  about a button inside a hidden PANEL, which is the commonest shape
  there is, and section 10.1 published the agreement as a fact: the
  unreachable bucket is "exactly what `NAC.click()` refuses with
  `NacError('hidden')`". It was not. The probe called the seven chat
  ids of this project's own landing page unreachable and `click()`
  would have fired into the closed panel, where no host handler runs
  and the agent waits out the five-second completion timeout for a
  click nobody could see -- the silent damage, arriving as a timeout
  instead of as a reason. `_probeUnreachable` is THE definition now,
  for the verb and for the validator, so a disagreement between them
  is not expressible. A page that deliberately expects agents to click
  inside an `aria-hidden` container is the one that changes, and that
  page was already unreachable for assistive technology and already
  failing the sentence the spec published.

- **Section 8 stops asking for things that cannot be given, and two
  conformance levels become reachable.** Both sentences were measured
  against reality and both lost:
  - Level 2 required `tabs[]` / `fields[]` / `actions[]` -- the LEGACY
    manifest shape -- so a page written the way section 4 documents
    (`elements[]` with a role per entry) failed level 2 AS WORDED,
    including this project's own landing page. The sentence accepts
    either published shape now, and the decider reads both; what it
    still fails is a manifest that declares neither and leaves the
    surface to be inferred. Renamed `manifest_declares_groups` ->
    `manifest_declares_surface`, because it no longer checks three
    groups (audit N-37, closed).
  - Level 1 required every `data-nac-role="action"` element to fire
    `nac:action:succeeded` AFTER its side effect. When the side effect
    is a navigation there is no after: nothing survives the unload to
    emit it or to hear it. 31 of the 39 actions of this project's own
    landing are plain links, so the requirement had no outcome a tool
    could record and level 1 was unassertable for most of the web. The
    sentence exempts navigation now, and the same hole in the
    neighbouring requirement (`NAC.click(id)` works for every
    advertised id) is closed with it -- fixing one and not the other
    would have left level 1 blocked anyway. What did NOT get relaxed:
    an exemption that measured nothing is reported `unverified`, never
    `pass` (audit N-38, closed).
  - Measured consequence, on the one page nobody can accuse of being a
    convenient fixture: **this project's own landing page now reports
    NAC3 Conformance Level 2** through `npx nac3 validate <url>
    --drive`. Before these two sentences changed it reported level 1
    with the level-2 requirement failing.
- **The CLI makes the call section 8 actually asks for.** Level 2 keys
  on `validate_global({probe: false})` and level 3 on
  `{probe: true}`; the validator made ONE call and reported it twice.
  It makes both now, and the level-3 verdict reads the probed report --
  two buckets deeper. Against a page serving a runtime older than
  2.7.0 the old caveat still prints, because there the argument really
  is being ignored.
- **Two removal promises are withdrawn, in writing.** `HARD_DEDUP` and
  `STRICT_VERSIONING` each documented "removed in v2.6" while running
  inside 2.6, consulted in eight places. The removals are withdrawn
  (decision D-13): a host that set either one false to get through a
  migration would start throwing on upgrade with no change of its own.
  Both escape hatches are PERMANENT; both defaults stay `true`.
- **The legacy event-field warning stops promising a removal it cannot
  keep.** Six fields (`from_nac_id`, `over_nac_id`, `target_nac_id`,
  `nac_id`, `id`, `step_id`) told every adopter's console "Will be
  removed in v2.0" through five releases past v2.0. They are frozen
  instead (decision D-12), and the reason no document had noticed: the
  event matcher READS them as resolution keys, so removing them would
  have broken `wait_for()` and `assert_event_fired()` for any host that
  emits only the alias.
- **`payload_schema` is settled: it stays informational.** The open,
  undated question of section 13 is closed as DECIDED-no (D-15), and
  section 5 no longer points at it as open. Nothing in the runtime
  changes -- the field was never read and still is not.
- **The published state-read timeout matches the code.** Section 15.9
  said "default 5000 for verbs, 1000 for state reads"; no release ever
  implemented the 1000 and all three backend paths read
  `binding.timeout_ms || 5000`. The TEXT is corrected (D-16): cutting a
  read's default would make a backend that answers in 1.4 s start
  timing out on upgrade with nothing changed in the adopter's code.
- **The `label_i18n` fallback chain is normative instead of folklore.**
  Section 4.3 now publishes what the runtime has resolved since 2.0 --
  requested locale, then `es`, then `en`, then the first locale the map
  carries -- and the order is kept rather than changed (D-14.1 / D-14),
  because flipping it would change the visible string for any adopter
  with a Spanish-authored catalogue and an incomplete map.

### Fixed

- **The static lint no longer reports a conforming page as wrong.**
  `nac validate <dir>` emitted
  `[ERROR] manifest_role_unknown ... role="draggable"` and the same for
  `drop-target` -- two of the twenty canonical roles that SPEC.md
  section 1 has declared since 1.6.2. The cause was a hand-typed copy
  of eighteen of the twenty inside the generator. The role set is now
  DERIVED from the normative table, through the same module that
  already gives the build its conformance levels and its locales, so
  the two cannot drift again. SPEC.md:1291 promises in writing that the
  canonical set will not shrink; now the lint reads the promise instead
  of a transcription of it.

- **The chat client no longer writes to the host console uninvited.**
  `nac-chat-client` carried five unconditional `console.log` calls, and
  three of them printed CONTENT rather than control flow: the language
  model's reply to the user, and -- twice, in the speech path -- the
  text the microphone had just transcribed. Any page embedding the
  client put dictated text in the browser console on every utterance,
  with no switch and nothing in the documentation saying so.
  `nac-mcp-interop` printed an install banner on every load. Both are
  now behind a switch that is OFF by default. `console.warn` and
  `console.error` are untouched: an adopter has to be able to see that
  something broke.

- **`narrate()` can resolve the plugin root itself.** The scoped
  lookup used `querySelector`, which searches DESCENDANTS, so a root
  carrying both `data-nac-plugin` and `data-nac-id` -- the usual shape
  -- could not narrate itself. It surfaced through `context()`, whose
  breadcrumb walks up to and including the root and labels each entry
  with `narrate()`: the FIRST entry of every breadcrumb came back as
  `label: null`, so an assistive consumer reading the breadcrumb aloud
  started with nothing. Found by the first test either verb has ever
  had.

- **`expect()` no longer throws out of its own timeout path.** The
  rejection message rendered the last observed value with a bare
  `JSON.stringify`, and that value is whatever the host's state
  binding returned -- a `dom-mirror` binding with no `extract`
  resolves the ELEMENT itself, and application state can hold a
  reference cycle. On either, `expect()` threw
  `TypeError: Converting circular structure to JSON` instead of
  rejecting with the timeout it promises. An error path that can
  itself throw is worse than a vague message. The value is now
  rendered defensively, and a DOM element is named as one, with the
  likely cause: the binding has no extractor.

- **`conformance_tier` says, where the value is, that a tier is not a
  level.** The published catalogue has carried that distinction in
  machine-readable form since 2.5.0 (audit N-29), but the runtime
  export itself said nothing, leaving the clarification only where a
  human reading the code would not find it. The default tier also
  existed as two separate string literals; it is now declared once and
  read in both places.

### Added

- **`NacChat.debug`** (and `window.NAC_CHAT_DEBUG`, for the
  diagnostics that happen during `init` before anyone holds the
  object). Additive, documented in the file header, and the only new
  public surface in this release. `window.NAC_INTEROP_DEBUG` does the
  same for the interop layer's install banner.

### Changed -- in the repository, not in the package

- The published pages stopped asking a third party for webfonts, the
  dead `audio:` control was removed from the 260 pages that carried it,
  the prose links of the SPEC pages stopped claiming a role the
  specification does not declare, and the tester form stopped posting
  to a development sandbox on another domain with a personal address
  compiled into it. None of that is in the tarball; it is listed here
  because it shipped in the same commit range.

- The runtime battery went from 453 to 918 assertions across 30 suites.
  The first 112 of that came without a single new behaviour test being
  written: five suites (96 assertions) were on disk and named by
  nothing. `runtime/test/battery-coverage.mjs` now refuses a sixth
  orphan, and every suite has its own npm shortcut.

- Thirteen surfaces that had no witness anywhere now have one:
  the twenty canonical roles driven one at a time, `drag_drop`,
  `reorder`, `set_options_resolver`, `registerCatalog`/`t`/`setAutoRTL`,
  the thirteen `dt_*` verbs and their transaction, `narrate`,
  `context`, `expect`, `diff`, the provenance signing trio,
  `describe_v2` and the level-3 attestation. Four of those were
  previously untestable rather than untested: no test harness in the
  repository had `activeElement`, `nextSibling` or real text nodes, so
  `context()`, `reorder()` and `narrate()`'s second precedence tier
  could not be driven at all. `runtime/test/lib/dom-harness.mjs` is
  the one harness that has them; the eighteen existing ones are
  untouched.

## 2.6.0 -- 2026-11-11

A MINOR release: the plugin extension contract of section 15 grows the
six hooks a canvas or API surface needed in order to live in a
repository of its own and still be operable through this runtime
(RFC V26-01). Nothing in the v2.5 surface changed shape -- a manifest
written against 2.5.2 registers and runs unmodified -- and one defect
of 2.5.2 is fixed, which is the only behaviour an existing manifest can
notice.

The spec version moves to **2.6** because 15.4 says it must: this
release adds a backend to the vocabulary, and a runtime that does not
implement `emitter-listen` MUST refuse a manifest declaring it rather
than skip it silently.

### Added

- **Discovery (SPEC 15.10)** -- `NAC.plugins()` and
  `NAC.describePlugin(slug)`. Until now the registry was readable only
  by `call`, `read` and `subscribe`, all three of which require the
  caller to already know the slug and the path: an agent that did not
  register the plugin itself could not learn it exists. It read the DOM
  manifest, found the chrome, and the canvas surface was invisible --
  and for a plugin that declares no DOM at all there was nothing to
  find. Both functions are synchronous (they read a local object) and
  hand back a COPY, so a reader cannot reach the live registry and
  rewrite another plugin's routing.

- **Self-description (SPEC 15.11)** -- optional `label`, `hint` and
  typed `params` on a verb; `label`, `hint`, `unit` on state and
  events. The DOM half of the protocol has had a name and a typed field
  list since v1; the plugin half had neither, so on a surface where the
  actionable thing IS the argument -- a coordinate and a zoom, an
  instant, a page, a pose -- nothing declared its shape, its unit or
  its range, and a voice runner could not name the verb out loud.
  Optional everywhere; rejected at register time with `invalid` when
  declared and malformed.

- **`emitter-listen` backend (SPEC 15.4)** -- the ninth backend, and
  the first real event source that is not postMessage. A plugin
  wrapping a library that emits its own events (`map.on('moveend')`,
  `video.addEventListener('timeupdate')`, pdf.js `pagechanging`) had to
  poll or hand-write a mirror node; now it declares the emitter, the
  event name and, optionally, the state paths to re-read at event time.
  The subscribe / unsubscribe method pair is detected from the three
  shapes libraries ship, or declared outright. An emitter with no
  removal method is REFUSED: a subscription that cannot be torn down is
  a leak dressed as a success.

- **`sdk-call` reaches an object outside `window`, and positionally**
  (SPEC 15.4) -- `handle` resolves the path against an object
  registered with the new `NAC.registerApiHandle(name, obj)` instead of
  the global one, which is what SPEC 15.1 always named as a motivating
  case ("invoke `excalidrawAPI.setElements(...)` on a React ref") and
  the backend could not do. `args_order` spells out the positional
  argument list, so a library signature like `map.setView(center,
  zoom)` is expressible. Both optional: without them the backend
  behaves exactly as in 2.5.

- **A declared code space for a plugin's own errors (SPEC 15.9)** --
  codes under the reserved `plugin.` prefix travel verbatim on
  `err.code`, which is how "this row is not materialised" becomes
  distinguishable from "that row does not exist". Until now that worked
  by accident of implementation: `call` lifted ANY string a backend put
  on `err._code`, against a published list of exactly ten codes. A code
  that is neither one of the ten nor under the prefix is now refused as
  `invalid`, with the refused string preserved on `err.offending_code`.

### Fixed

- **`synthetic-mutation` no longer returns a subscription that can
  never fire** (SPEC 15.4). When an observed state's mirror node was
  absent, the runtime dropped it (`if (el) elements.push(el)`); with
  nothing left to observe, `subscribe` returned a valid handle and the
  callback was never called. Success and silence -- the silent damage
  this protocol exists to remove, inside the protocol. It now rejects
  with `backend_target_missing`, naming the state paths and selectors
  that did not resolve. A manifest whose node legitimately comes and
  goes -- the row of a virtualised grid -- declares the new optional
  `root`: a container that outlives the node, observed with
  `subtree: true` and re-resolved on every mutation, so a subscription
  taken while the node was absent fires when it mounts. The move from
  unreadable to readable is itself an emit.

### Evidence

- Layer 1 (unit): `runtime/test/stage13-plugin-hooks.mjs`, 67
  assertions, wired into `npm test`. It carries its own red proof: run
  it against the 2.5.2 bytes
  (`NAC3_RUNTIME_PATH=... node runtime/test/stage13-plugin-hooks.mjs`)
  and 15 assertions fail, four of them the silent-subscription defect.
- Layer 2 (browser, against a library we do not control):
  `demos/v26-leaflet-plugin/` driven by
  `scripts/run-demo-v26-leaflet-plugin.mjs` -- a real Leaflet 1.9.4
  loaded from unpkg with a pinned SRI hash, a plugin file that uses
  nothing but the published runtime surface, 37 assertions, each effect
  checked twice: once through the protocol and once against Leaflet's
  own API. Evidence in `evidence/v26-leaflet-plugin/<run-date>/`.
  This closes the gap registered as "the contract was never exercised
  against a real app".

## 2.5.2 -- 2026-10-27

A patch release with no runtime behaviour change. Like 2.5.1 it exists
because a PUBLISHED surface contradicted itself and could not be fixed
without a version: the contract API publishes `spec_sha384`, the hash of
SPEC.md's bytes, so editing the normative document moves the contract of
a version already in the signed chain.

### Changed

- **Section 4.3.2 stopped calling the nine translations partial, and
  states the no-veto rule** (decision D-05, option B). The 2.5.1 text
  said each translation "is partial and each is frozen at the source
  revision its own banner declares". The first half became false the
  moment the nine were completed: they carry 283 of 283 translatable
  units and 83 of 83 sections. The paragraph now says what is true and
  checkable -- each declares, in a banner a reader sees and in
  machine-readable frontmatter, which English revision it translates and
  how much of it it covers -- and a second paragraph states the rule the
  decision required: **a translation that is behind the English never
  blocks the publication of the English**. Nine machine artefacts do not
  hold a veto over the document they translate. The sentence naming the
  historical coverage says "Through 2.5.1", not "before": the nine
  shipped partial IN 2.5.1 and are complete from this release on.

- **The nine translations of SPEC.md are complete** (D-05, option B).
  They went from 34 of 83 sections -- the May document translated in
  full, against an English text that has grown 49 sections since -- to
  83 of 83, produced from a per-locale unit store whose keys are the
  sha256 of the English unit, so a future English edit moves only the
  units it touches. Measured on the real document: editing one English
  paragraph leaves 281 of 283 units untouched per locale. They remain
  **non-normative**, and `scripts/test-spec-translations.mjs` compares
  every identifier, link, URL, number, table row, list item and section
  number against the English without reading the prose. The procedure is
  `docs/TRANSLATION_PASS.md`.

No runtime surface changes: the API, the attributes, the events, the
conformance levels and the finding catalogue are byte-identical to 2.5.1.

## 2.5.1 -- 2026-10-26

A patch release with no runtime behaviour change. It exists because two
PUBLISHED surfaces contradicted themselves, and neither could be fixed
without a version: the contract API publishes `spec_sha384`, the hash of
SPEC.md's bytes, so editing that document moves the contract of a version
already in the chain.

### Fixed

- **The `**Status:**` line of SPEC.md stopped restating the version**
  (audit N-45, second half). The published 2.5.0 declared its version
  twice in its first four lines and the two disagreed: line 3 said
  `2.5.0 (stable)` and line 4 said `v2.5.0-alpha.5 ... Promoted to npm
  dist-tag latest`. Line 4 was TRUE until 18:40 on 2026-10-26 -- the act of
  promoting `latest` to the stable release is what falsified it, in both
  halves. It now points at section 9.1 and names no version, and the
  version coherence gate has a slot that refuses a Status line naming one,
  with the line the 2.5.0 shipped with as its first red case.

### Changed

- **Section 4.3 says what the ten-locale requirement is a requirement ON,
  and section 4.3.2 declares the normative language** (decision D-03,
  option C). The ten locales are a requirement on the adopter manifest's
  `label_i18n`, not on the language of this document. The English text is
  normative; the nine published translations are non-normative, each
  partial and frozen at the revision its own banner declares; where they
  disagree the English text governs, and a conformance claim is a claim
  against the English text. Measured rather than estimated: all nine
  carry the same 34 of the 83 sections SPEC.md has today -- they translate
  the May document in full and the English text has grown 49 sections
  since. No runtime surface changes.

## 2.5.0 -- 2026-10-26

Stabilises the 2.5 line. First stable release of the 2.5 series: `latest`
points here, and the stability guarantees of SPEC section 10 and the
finding-code guarantees of section 12 begin at this version.

### Fixed

- **`fill()` no longer throws on a host with a partial DOM, and the
  fallback it always had is finally reachable** (audit N-44). `fill()`
  writes an input value through the native property setter on
  `HTMLInputElement.prototype` rather than with `el.value = v`, because
  React tracks the original setter and a plain assignment is silently
  reverted on the next render -- a controlled input never sees the
  value. A fallback existed for a host without those constructors, and
  it could never run: the guard tested the property DESCRIPTOR while
  the expression producing it reached through
  `window.HTMLInputElement.prototype`. On a partial DOM -- a test shim,
  an SSR or headless context -- `fill()` threw
  `TypeError: Cannot read properties of undefined (reading 'prototype')`
  before any fallback could run, and that TypeError carries no `code`,
  so a caller branching on the error contract got nothing usable.
  The three call sites (`checked`, `SELECT.value`,
  `INPUT`/`TEXTAREA.value`) now share one helper that checks the
  constructor before the descriptor.
  **No change in a browser:** the constructors always exist there, the
  native setter is used exactly as before, and a Chromium lock
  (`npm run test:fill-setter`) now proves it by spying on the
  instance property the native setter bypasses.

- **The copy-paste install snippet on the project landing page
  published an `integrity` hash that matched no released file** (audit
  N-40). It carried the hash computed over CRLF bytes from a Windows
  working tree; the fix that moved every real `<script>` tag onto the
  LF hash never reached the snippet, because the snippet is
  HTML-escaped and so was not a script tag. Anyone who copied it got a
  browser that refused to execute the runtime, reported only as a
  console line. Does not affect `npm install`; it affected the
  documented CDN path. The snippet hash now has a single producer and
  the gate refuses any `sha384` on the page that is not a published
  hash.

- **`validate_global()` can see a manifest written the documented way**
  (audit N-33). The id collector behind it read only the legacy manifest
  groups (`actions`, `fields`, `tabs`, `kpis`, `charts`, keyed by
  `nac_id`) and never the canonical `elements: [{ id }]` shape of SPEC
  section 4 -- the shape every demo ships and the rest of the runtime
  reads. Against a canonical manifest it reported `total_ids: 0`, listed
  every declared element as an orphan, could not report a duplicate, an
  unmounted id or a convention violation at all, and still answered
  `ok: true`. Measured on this project's own landing page: 2 plugins,
  64 declared elements, `total_ids: 0`, 128 orphans. After the fix:
  `total_ids: 64`, 64 orphans -- and those 64 are exactly the undeclared
  ids a separate audit had counted by hand.
  **Upgrade note:** a host that gates CI on `has_errors` may see its
  first failure after upgrading. That is a true positive that was always
  there, not a new rule. Both manifest shapes are read from now on.

### Added

- **`nac validate <url>` loads the page and REPORTS A CONFORMANCE
  LEVEL** (audit N-18, second half). Until now URL mode aborted with
  exit 2 and a message about Playwright, and no mode of the CLI ever
  printed a level -- while SPEC section 8 said, in those words, that
  this command "reports the highest level a page reaches".

  The validator loads the page in a real browser, waits for the manifest
  registry to stop moving rather than for a fixed sleep, and reports
  against the identifiers published in `levels.json`. It follows the
  published rule: a level is asserted only when every machine-checkable
  requirement of that level and of every lower level passes, and
  anything no tool can decide is reported `unverified` -- never assumed.
  Three verdicts, and the difference between the last two is the point:
  `pass` measured and it holds, `fail` measured and it does not,
  `unverified` **not measured**.

  Every level it reports carries its coverage -- "asserted on N of M
  requirements" -- and the words *this is a measurement, not a
  certification*. Directory mode now says out loud that it cannot decide
  a level, instead of printing a finding count a reader could mistake
  for one.

  - `--drive` clicks the advertised controls, which is what decides the
    two behavioural requirements of level 1. Off by default: clicking
    every control on somebody's production page is not a read-only
    operation.
  - `--json` emits the whole report. `--timeout`, `--drive-roles`,
    `--drive-limit` for the rest.
  - **Playwright is optional and is NOT a dependency of this package.**
    It is resolved at call time; when it is missing the CLI exits 3 and
    prints the two commands that install it. A runtime that pulled a
    browser into every adopter's `node_modules` to offer a tool most of
    them never run would be charging everyone for nobody.

  The level definitions are NOT in the CLI. They are generated from
  SPEC section 8 through the same module that produces
  `api/v/<version>/levels.json`, and each requirement publishes the name
  of the `decider` that judges it. The build refuses to emit a CLI whose
  decider table disagrees with the contract in either direction.

- **The contract publishes the `conformance_tier` vocabulary**
  (audit N-29). `contract.json` used to publish the field as
  `type: "string"` and not its values, so a machine could see the field
  and had no way to learn that `NAC-3-versioned` is not a level name.
  It now publishes the three values with what each one requires, which
  one this runtime declares, where they are defined, and the sentence
  that separates the two taxonomies: a **tier** describes what the
  runtime implements (RFC V24-04 section 6); a **level** describes what
  the page declares and does (SPEC section 8). The values are extracted
  from the RFC, never typed, and the build refuses any disagreement
  between the RFC, the sidecar and the value the runtime declares.

- **Every `validate_global()` bucket carries `code` + `severity`**
  (audit N-14, SPEC sec 10.1 + 12 promise 4). New codes:
  `nac_id_duplicate_across_plugins` (error),
  `nac_id_orphan_in_dom` (warn),
  `nac_id_declared_not_mounted` (warn),
  `nac_id_missing_plugin_prefix` (warn).
  `plugin_instance_violations` already carried
  `duplicate_plugin_no_instance_id`. Promise 4 of section 12 named this
  validator while every bucket was uncoded, so it covered an empty set;
  it covers a real one now. The codes are published with their severity
  and a fix under `global_buckets` in `api/latest/findings.json`.

### Changed

- **SPEC section 10.1 describes the shape the runtime actually returns**
  (audit N-34): an object of named buckets, not the flat array of
  findings the section had documented since before 1.0.

## 2.5.0-alpha.5 -- 2026-05-25

NAC3 v2.5.0-alpha.5 ships the remaining three assistive blocks of
the v2.5 line: **Block B tree navigation**, **Block C assistive
labels**, **Block D effect detection**. The full v2.5 surface is
now GA: every SHIPPED RFC (V24-01/02/04/05 + V25-01/02/03/04) has
runtime code + Layer 2 demo + Layer 3 Pilot LIVE evidence.

### Added

- **`NAC.narrate(plugin, nac_id) -> string | null`** (RFC V25-03 /
  SPEC sec 17). Canonical human-readable label resolution. Priority:
  `aria-label > visible text > data-nac-label > nac_id`. Nested
  addressable children excluded from parent's visible-text. Whitespace
  values at any tier fall through.
- **`NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`**
  (RFC V25-02 / SPEC sec 16). Walks up from `document.activeElement`
  through addressable ancestors. Labels via narrate.
- **`NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`**
  (RFC V25-02). Enumerates IMMEDIATE addressable children of rootId
  (or the plugin root). Honours `data-nac-opens` and `data-nac-leaf`
  authoring attributes.
- **`NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`**
  (RFC V25-04 / SPEC sec 18). Polls `NAC.read()` until the comparator
  returns truthy or the deadline fires (default 5000ms timeout,
  100ms poll). Rejects `NacError('timeout')` on deadline.
- **`NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`**
  (RFC V25-04). Snapshots state, awaits actionFn, snapshots again.
  JSON-stringify compare for the `changed` flag.

### Evidence (Layer 2 + Layer 3 LIVE)

- V25-02 tree-nav: L2 18 PASS / L3 LIVE 4 PASS.
- V25-03 narrate:  L2 12 PASS / L3 LIVE 6 PASS.
- V25-04 expect+diff: L2 17 PASS / L3 LIVE 7 PASS.

Each demo + Pilot driver under `demos/` and `scripts/`, evidence in
`evidence/v25-0{2,3,4}*/<date>/`. Total LIVE Claude cost: ~$0.04.

### Status of v2.5 line

All 8 RFCs of the v2.5 line are now SHIPPED with full L2 + L3 LIVE
evidence. Collabora pilot can now consume the full surface end-to-end.

---

## 2.5.0-alpha.4 -- 2026-05-25

NAC3 v2.5.0-alpha.4 closes the V24-04 contract: every mutating
verb now honours `expected_*` parameters, and `STRICT_VERSIONING`
default flips from `false` to `true`. Adopters that do not opt in
to OCC explicitly will get `version_required` and must either pass
expected parameters or set `NAC.STRICT_VERSIONING = false` once
at bootstrap.

### Added (V24-04 -- final dispatch hook)

- **`tab(plugin, tab_key, opts?)`** -- third argument added. opts
  accepts `expected_plugin_version` / `expected_tree_version` /
  `expected_element_state_hash`. The single-arg ergonomic form
  (e.g., `tab('conduit.tab.feed__home')`) keeps working; when
  called as `tab(bareId, opts)` the runtime detects the object
  and re-binds. Both two-arg and single-arg paths run the OCC
  gate after element resolution + before the tab click.
- **`tab_by_label(plugin, label, opts?)`** -- propagates opts
  through to `tab()`.

### Changed (V24-04 -- default flip)

- **`NAC.STRICT_VERSIONING` defaults to `true`** in alpha.4.
  Rationale: every mutating verb (click / fill / select / invoke
  / tab / tab_by_label / click_by_verb via click) now honours the
  OCC gate, so the strict default is finally safe to flip.
- Callers that do NOT pass `expected_*` parameters must set
  `NAC.STRICT_VERSIONING = false` at bootstrap if they want the
  pre-alpha.4 behaviour (silent dispatch ignoring OCC state).
- Code reviewers should reject any new callsite that catches
  `version_required` without escalating to the user -- swallowing
  the error defeats the point of the contract.

### Breaking changes since alpha.3

- ALL test files that exercised mutating verbs (`click`,
  `click_by_verb`, `fill`, `select`, `invoke`, `tab`,
  `tab_by_label`) without passing `expected_*` started failing
  on the STRICT default flip. Fix: opt out at the top of the test
  file with `NAC.STRICT_VERSIONING = false;` after the runtime
  loads. Applied across all internal tests as part of this
  commit; downstream adopters that have similar tests need the
  same one-line addition.

### Tests

stage12-snapshot-versioning.mjs grows two assertions:

- `tab() with stale expected_tree_version throws snapshot_stale`
- `tab() under STRICT without expected_* throws version_required`

Total suite: **386 PASS / 0 FAIL** across 14 stage suites.

### Pending for 2.5.0 stable promotion (alpha -> latest)

Per `PROJECT.md` sec 3.1 (three-layer test bar, instituted
2026-05-25), `npm dist-tag add @nac3/runtime@2.5.0 latest`
requires:

  - Layer 1 unit tests green (already 386/0). ✓
  - Layer 2 visual demos + Playwright + screenshots in
    `evidence/<feature>/<run-date>/` per RFC.
  - Layer 3 Pilot-driven high-complexity statements run against
    each demo, with reasoning trace + screenshots saved.
  - Pablo's explicit OK after reviewing Layer 2 + Layer 3
    evidence.

Layer 2 + Layer 3 building scheduled next. V25-02 / V25-03 /
V25-04 RFCs remain DRAFT; target subsequent 2.5.x patches.

---

## 2.5.0-alpha.3 -- 2026-05-23

NAC3 v2.5.0-alpha.3 wires the V24-04 OCC dispatch hooks into the
mutating verbs. The contract now has teeth: an agent that passes
mismatched `expected_*` parameters gets `NacError('snapshot_stale',
...)` synchronously, BEFORE any side effect occurs. No partial
mutations on stale state. No silent damage.

### Added (V24-04 -- dispatch enforcement)

Every mutating verb that accepts `opts` now calls
`_resolveVersionExpectations(opts, el)` after the element lookup +
disabled / hidden / aria preflight checks, and BEFORE the side
effect:

- **`click(nac_id, opts?)`** -- after the v2.3 capability gate +
  v1.8 hidden gate + v1.9 aria preflight, before `el.click()`.
- **`fill(nac_id, value, opts?)`** -- after the fillability preflight,
  before native-setter `el.value = ...`.
- **`select(nac_id, option, opts?)`** -- after `_findElement`, before
  the select-option write.
- **`invoke(action_id, payload, opts?)`** -- after `_findElement`,
  before the `nac:action:requested` dispatch.

Verbs that inherit click/tab transitively are covered automatically:

- **`click_by_verb(plugin, verb, opts?)`** -- resolves to a `nac_id`
  then dispatches `click(id, opts)`. The OCC gate runs inside the
  nested click. Caller passes `expected_*` in opts and they flow
  through.
- **`tab_by_label(plugin, label, opts?)`** -- similarly delegates to
  `tab(...)`. But because `tab` itself does not yet accept `opts`
  (signature change pending alpha.4), `expected_*` passed to
  `tab_by_label` is currently dropped. This will close in alpha.4.

### Pending for 2.5.0-alpha.4

- `tab(plugin, tab_key, opts?)` accepts opts + threads OCC gate.
- `NAC.STRICT_VERSIONING` default flips from `false` to `true` once
  tab is covered (so all mutating verbs uniformly require
  `expected_*` under strict mode).
- E2E demo `example-v25-snapshot-versioning.php` for the landing.

### Conditional-await pattern

To avoid introducing a microtask boundary that would reorder
side-effect-then-immediate-check call patterns (which several
v23-editor tests rely on with synchronous `NAC.click_by_verb()`
followed by an immediate DOM check), the OCC hook is conditional:

  - When opts has any `expected_*` key OR `NAC.STRICT_VERSIONING` is
    true: `await _resolveVersionExpectations(...)`. May throw
    `snapshot_stale` / `version_required` / `feature_not_supported`.
  - Otherwise: no await, no microtask. Existing behaviour preserved.

This keeps backward compatibility intact for code that never opted
into OCC, while making `expected_*`-aware callers see the contract.

### Tests

stage12-snapshot-versioning.mjs gains 7 new assertions for the
dispatch enforcement: stale plugin_version + stale tree_version
both raise `snapshot_stale` with structured `reason` + `slug` +
expected/current pairs; current plugin_version passes the gate and
proceeds (then hits the timeout, NOT snapshot_stale); STRICT mode
without expected_* throws `version_required`.

Total suite: **386 PASS / 0 FAIL** across 14 stage suites.

---

## 2.5.0-alpha.2 -- 2026-05-23

NAC3 v2.5.0-alpha.2 lands the V24-04 OCC foundation that was
deferred from alpha.1. This is an additive release on top of
alpha.1 -- everything that worked in alpha.1 still works.

### Added (V24-04 -- foundation SHIPPED)

The snapshot versioning + optimistic concurrency framework from
RFC V24-04 lands as a foundation layer:

- `_tree_version` + `_plugin_versions` Map -- per-(slug, instance_id)
  monotonic version counters. Bumped on every structural mutation
  observed by the runtime MutationObserver + on every syncPlugin
  call.
- `_resolvePluginScope(el)` walks ancestor [data-nac-plugin] roots
  with WeakMap caching to avoid O(depth) walks on every mutation.
- `_bumpPluginVersion(slug, instance_id, trigger)` + `_bumpTreeVersion`
  atomic helpers: increment counter, push to `_version_history`
  (capped at 500), dispatch `nac:plugin:invalidated` +
  `nac:tree:invalidated` events.
- Single document-rooted MutationObserver that filters mutations to
  data-nac-* attribute changes + addNodes/removeNodes that contain
  data-nac-* descendants. Pure value/text changes do NOT bump.
- `element_state_hash` (128-bit SHA-256 truncated) over a canonical
  5-key state (visible, disabled, value, text, custom). Sync impl
  + async crypto.subtle path when available. Byte-identical digests
  across paths.
- `markHydrationComplete()` + 100ms fallback for SSR-then-hydrate
  scenarios. Tagged trigger='hydration_complete' on the resulting
  bump events.
- `versionHistory(limit?)` devtools surface -- last N bumps, most
  recent first.

### Added (V24-04 -- describe() additions)

- `describe()` output now carries `tree_version` at the root +
  `plugin_version` + `plugin_instance_id` per plugin entry +
  `element_state_hash` per element entry. All three are read-only
  observers; consuming them is opt-in.

### Added (V24-04 -- NAC.* surface)

- `NAC.STRICT_VERSIONING` (default **false** in alpha.2; will flip to
  true in alpha.3 after one soak window). When true,
  every mutating API call without `expected_*` parameters throws
  `NacError('version_required', ...)`.
- `NAC.eager_hashing` (default false) -- placeholder flag for future
  cache-the-hash-on-mutate optimization.
- `NAC.conformance_tier` (default `'NAC-3-versioned'`). Runtimes that
  declare the legacy `'NAC-3'` tier explicitly reject `expected_*`
  parameters with `NacError('feature_not_supported', ...)`.
- `NAC.markHydrationComplete()` -- explicit hydration ack.
- `NAC.versionHistory(limit?)` -- devtools.

### V24-02 syncPlugin consolidation

syncPlugin's version stamp now uses the V24-04 `_bumpPluginVersion`
machinery instead of the alpha.1 per-call timestamp string. The
return shape (`{replaced, slug, version}`) is unchanged, but the
`version` value is now `v_<N>` instead of `v_<base36-ts>_<seq>`.
Tests pass either format (just check the `v_` prefix and that
versions differ across calls).

### Pending for 2.5.0-alpha.3

- **Dispatch enforcement hooks.** `click` / `click_by_verb` / `tab` /
  `tab_by_label` / `fill` / `select` / `invoke` accept
  `expected_plugin_version` / `expected_tree_version` /
  `expected_element_state_hash` parameters and reject with
  `NacError('snapshot_stale', ...)` on mismatch via
  `_resolveVersionExpectations()` (the helper is already in this
  release; the hooks are not yet wired into the dispatch verbs).
- **`STRICT_VERSIONING` default flip** from false to true. Gated on
  the dispatch hooks landing.
- **V25-02/03/04 drafts** -- tree navigation, assistive labels,
  effect detection. Target subsequent 2.5.x patches.

### Tests

`runtime/test/` adds stage12-snapshot-versioning.mjs (23 PASS):
API surface, describe() additions, syncPlugin bump events, version
history, markHydrationComplete idempotency, hydration trigger
tagging.

Suite total: **377 PASS / 0 FAIL** across 14 stage suites.

### Migration notes

- Code consuming `describe()` output that did NOT expect
  `tree_version` / `plugin_version` / `element_state_hash` keys is
  unaffected: those keys are additive. Code that explicitly checked
  describe().plugins[i] for an enumerated key set might fail; the
  fix is to ignore unknown keys (forward-compatible default).
- syncPlugin's `result.version` value format changed (see V24-02
  section above). Tests that asserted the exact alpha.1 format
  string would need to relax to a prefix-only check.

---

## 2.5.0-alpha.1 -- 2026-05-23

NAC3 v2.5.0-alpha.1 is a **consolidation release**. Two parallel
development lines that diverged during May 2026 are unified here.
The yujinapp/nac-spec repository becomes the SOLE source of truth
for NAC3 from this commit forward; the prior development copies
under rpaforce-crm (`packages/nac/`, `yujin.app/nac-spec/`) are
deleted in that monorepo's history.

### Lines unified

- **Line A** (was on this repo, RFC track): V24-01 plugin slug
  uniqueness, V24-02 idempotent syncPlugin (was announced in
  2.3.x changelog but never landed in code -- now implemented
  for the first time with full test coverage), V24-04 snapshot
  versioning + OCC (in flight, see "Pending" below), V24-05
  agent authority + sudo (was DRAFT, ships SHIPPED here).
- **Line B** (was on rpaforce-crm, contract track): V25-01 plugin
  extension contract for canvas+API surfaces (Block A: 8 backends
  complete + tests).

### Added (V25-01 -- NEW)

- `NAC.registerPlugin(slug, manifest)` declarative plugin
  registration for surfaces where verbs / state / events route
  through something other than direct DOM (postMessage to iframe,
  plugin SDK call, script bridge, DOM mirror, same-origin window,
  synthesised events).
- `NAC.call(plugin, verb_path, args)` abstract verb dispatch.
- `NAC.read(plugin, state_path)` abstract state read with declared
  fallback chain semantics.
- `NAC.subscribe(plugin, event_path, cb) / unsubscribe(handle)`
  event subscription with backend routing.
- 8 backend kinds in fixed vocabulary: `postmessage`,
  `postmessage-listen`, `sdk-call`, `script-bridge`, `dom-mirror`,
  `same-origin-window`, `synthetic-mutation`, `synthetic-poll`.
- Declarative extractor mini-DSL (`text` / `value` / `present` /
  `attribute:NAME` / `classList.contains:CLASS` / dotted-path).
- Provenance event family: `nac:plugin:invoked` / `:read` / `:event`
  with `{plugin, backend, request_id, source, trusted, duration_ms,
  ok, error}` payload.

### Added (V24-02 -- NEW IMPLEMENTATION)

- `NAC.syncPlugin(manifest)` / `NAC.syncPlugin(slug, manifest)`
  -- idempotent registration. Replaces the manifest for a slug
  instead of appending; SPA hosts call this on remount without
  accumulating stale entries.
- Returns `{ replaced: boolean, slug, version }`.
- Emits `nac:plugin:invalidated` on REPLACE (not on first-add),
  detail `{plugin_slug, plugin_instance_id, from_version,
  to_version, trigger: 'syncPlugin'}`.

### Added (V24-05 -- NEW)

- `NAC.set_confirm_handler(fn)` -- register async (req) => boolean.
- `NAC.confirm_action(action_id, message, opts?)` -- Promise<boolean>.
  Sudo bypass: short-circuits true if elevation already granted
  for the requested scope (or higher).
- `NAC.request_authority(scope, ttl_ms, opts?)` -- sudo-style
  time-bounded elevation. Scope rank: high > medium > low.
- `NAC.has_authority(scope) -> bool`.
- `NAC.revoke_authority(scope) -> void` (idempotent).
- Provenance event family:
  `nac:authority:requested / :granted / :denied / :revoked / :expired`,
  `nac:action:confirmed / :rejected`.
- SUPERSEDES the v1.9 confirm_action mechanism (removed: it was
  unused + had a strictly narrower contract).

### Added (V24-01 -- CONSOLIDATED + ENFORCED)

- `NAC.HARD_DEDUP` flag (default true). Gates the synchronous
  throw in `NAC.register` + the boot-time pass.
- `NAC.register` throws `NacError('duplicate_plugin_no_instance_id',
  ...)` synchronously when the DOM already contains multiple roots
  for the registered slug and any of them omits / duplicates
  `data-nac-plugin-id`.
- Boot-time pass on `DOMContentLoaded` runs the same check across
  every `[data-nac-plugin]` root. On first violation: dispatches
  `nac:fatal` event + paints a fixed-position red banner
  (`#__nac_fatal_banner__`) + re-throws asynchronously so test
  harnesses + browsers catch it.
- `validate_global()` extended with `plugin_instance_violations`
  array -- structured findings for CI gates.
- Migration: `NAC.HARD_DEDUP = false` BEFORE any `register()`
  call opts out for one release window. Flag removed in v2.6.

### New: PROJECT.md at repo root

PROJECT.md documents the post-migration topology, the RFC process
states (Proposed / In implementation / Implemented / Alpha /
Production), the doc-update invariant (every RFC transition
touches SPEC + CHANGELOG + USER_MANUAL + TECHNICAL_DESIGN + demos
list + benchmark numbers + Sumi KB), and the programming +
architecture norms. Read it FIRST before any contribution.

### Tests

`runtime/test/` suite now has 13 stages:

  smoke + v22 + v23-{invoke,shadow,capabilities,editor,interop}
  + stage2-disambiguation + stage7-strict-resolution + stage8-plugin-extension
  + stage9-sync-plugin + stage10-authority-sudo + stage11-plugin-id-dedup

`npm test` exit code 0, 349 PASS / 0 FAIL.

### Pending for 2.5.0-alpha.2

- V24-04 snapshot versioning + OCC -- in implementation, code in
  flight. Targets `NAC.STRICT_VERSIONING=true` by default, with
  `expected_plugin_version` / `expected_tree_version` enforcement
  on every mutating API. The `plugin_version` + `element_state_hash`
  fields will appear in `describe()` output.
- V25-02 tree navigation (`context`, `tree`, `data-nac-opens`)
  -- DRAFT, target 2.5.x.
- V25-03 assistive labels (`narrate`) -- DRAFT, target 2.5.x.
- V25-04 effect detection (`expect`, `diff`) -- DRAFT, target 2.5.x.

### Migration notes

- Code that ran fine under 2.4.0 (strict resolution + disambiguation)
  continues to work unchanged in 2.5; that contract is stable.
- Code that called the pre-existing v1.9 `confirm_action` must
  migrate to V24-05 (`confirm_action` + `set_confirm_handler` +
  `request_authority`). The argument shape changed
  (`(action_id, opts)` -> `(action_id, message, opts)`). Audit
  callers; no automatic migration tool.
- Code that registered the same plugin slug on multiple DOM roots
  WITHOUT `data-nac-plugin-id` now throws at register time. Either
  add the attribute, OR set `NAC.HARD_DEDUP=false` before
  registering for a one-release migration window.

---

## 2.4.0 -- 2026-05-21

NAC3 v2.4.0 is a **behavior-of-contract change**: id / verb / qualifier
resolution becomes strict. Backwards-compatible with code paths that
already supplied unambiguous arguments, **NOT** backwards-compatible
with code paths that depended on the previous lenient (`indexOf`)
fallback to resolve to the first near-match.

### Why this changed (the principle, not a feature)

The lenient resolution in 2.3.x violated the spec's 0-silent-damage
invariant. Specifically, `click_by_verb(plugin, verb, { qualifier })`
would, on a no-exact-suffix match, fall through to an `indexOf(qualifier)`
substring search and resolve silently to whatever element happened to
contain the qualifier string anywhere in its id. The H4 benchmark on the
Conduit case study (2026-05-21) showed that **12 of 18 "model failures"
on the canonical flows were actually silent runtime damage** — the
agent emitted an invalid qualifier, the runtime sent it to the wrong
element, the agent looped against the wrong page state. Strict
resolution rescues those 12 (see `nac-spec/conduit/H4_STRICT_NAC_REPORT.md`).

For an assistive-software use case (the principal driver of this
project), a silent dispatch to the wrong element with no recovery path
is a safety blocker. Strict resolution closes that gap.

### New error model — disambiguation contract

When `click_by_verb` / `tab` / `tab_by_label` cannot resolve a request
unambiguously, the runtime now:

1. Emits `nac:disambiguation_requested` on `document` with a
   structured detail payload (see below).
2. Throws `NacError` with `err.code` ∈ `{no_matching_instance,
   ambiguous_qualifier, ambiguous_tab, ambiguous_label}` AND
   `err.candidates: [{nac_id, label}, ...]` pre-validated against the
   live DOM.

Detail / candidates payload:
```js
{
  method:    'click_by_verb' | 'tab' | 'tab_by_label',
  plugin:    string | null,
  query:     { verb?, qualifier?, label?, id? },
  reason:    'no_matching_instance' | 'ambiguous_qualifier' | 'ambiguous_tab' |
             'ambiguous_label' | 'ambiguous_label_exact' | 'ambiguous_label_fuzzy' |
             'no_matching_label',
  candidates: [{ nac_id: string, label: string }, ...]
}
```

A reactive host (chat UI / voice agent / screen-reader) can listen
on the event and present the options to the user as *"did you
mean A or B?"*. A synchronous catcher can read `err.candidates`
directly. An autonomous agent (Pilot, etc.) can inject the candidates
into the next turn's prompt so the LLM picks from a DOM-validated
list instead of re-guessing a qualifier.

### What changed in the resolvers

- **`click_by_verb` with qualifier:** only exact-equality or anchored
  suffix (`id === qualifier || id.endsWith('__' + qualifier)`)
  resolves. Multiple matches → `ambiguous_qualifier`. Zero matches →
  `no_matching_instance`. **The `indexOf` substring fallback is
  removed.**
- **`tab` single-arg form:** bare id resolves to exact match in DOM. If
  no exact, exactly one anchored-prefix instance
  (`id.startsWith(bare + '__')`) resolves; multiple → `ambiguous_tab`;
  zero → `no_matching_instance`.
- **`tab_by_label`:** two-tier strict — exact label match first
  (errors if multiple), then substring match (errors if multiple).
  Fuzzy match preserved for voice/assistive use case; ambiguity
  caught.

### Verification

- `packages/nac/test/stage2-disambiguation.mjs` — pre-existing
  tab_by_label cases still PASS (B1–B4).
- `packages/nac/test/stage7-strict-resolution.mjs` (new) — 9/9
  invariants pass under JSDOM shim.
- `nac3-bench/bench/scripts/stage7_strict_nac.mjs` (new) — 9/9
  invariants pass under Playwright against a live page.
- `nac3-bench/bench/h4_results/h4_2026-05-21T19-01-19-040Z.json` —
  cheap-model benchmark with strict NAC: 48/54 = 89% (vs 36/54 = 67%
  under lenient).

### Migration guide

If your code was passing fuzzy qualifiers and depending on the runtime
to pick "something close", the upgrade requires you to:
- Either supply the full `nac_id` directly (always unambiguous), OR
- Pass the exact `__suffix` of the instance you want, OR
- Listen for `nac:disambiguation_requested` / catch `NacError` with
  `err.candidates` and pick from the returned list.

Most users won't be affected — the only callers that broke during the
internal regression were the ones that were already broken silently in
2.3.x but happened to land on the wrong-but-related element instead of
failing.

---

## 2.3.1 -- 2026-05-13 (stable, blank republish)

Identical source to 2.3.0. The 2.3.0 tag had already been published to
npm as a preview; 2.3.1 is the first installable stable version. No
behavioural changes.

---

## 2.3.0 -- 2026-05-13 (stable)

NAC3 v2.3.0 is the first stable release of the payload-bearing
contract. Everything in 2.3.0-alpha.1 and 2.3.0-alpha.2 is rolled
in; the alpha tags are deprecated. New in stable (beyond the alpha
preview):

### New primitives

- **`NAC.invoke(action_id, payload, opts?)`** -- payload-bearing
  action. Dispatches `nac:action:requested`, awaits the host's
  `nac:action:succeeded` / `:failed` with the same `request_id`.
  Default timeout 30 s. (Promoted from 2.3.0-alpha.1.)
- **`NAC.utter(action_id, {text, lang?, voice?})`** -- ergonomic
  shortcut for `verb='utter'`. (Promoted from 2.3.0-alpha.1.)
- **`NAC.bindTab(el, handler, ctx, opts?)`** -- tab companion to
  `bindAction`. Emits `nac:tab:activated` / `:activation_failed`
  for you. Sister of v2.2's `bindAction`.
- **`NAC.edit_field(nac_id)`** -- field editor primitive promoted
  from preview to GA. Selection, replace, AI syntax correction,
  save/cancel verbs. Modal mounts the `nac_editor` plugin
  idempotently with all 10 locales.

### Shadow DOM resolution (F1 + F6)

- **Open shadow DOM**: the runtime walks `el.shadowRoot`
  recursively up to depth 10. Any element with `data-nac-id`
  inside an open shadow root is now resolvable by `NAC.click`,
  `NAC.fill`, `NAC.invoke`, etc. with no glue code.
- **Closed shadow DOM**: voluntary exposure contract. A
  component MAY expose a `nac3` getter on the host element
  implementing `query(selector)` (mandatory),
  `queryAll(selector)` (recommended), and `describe()` (optional).
  The runtime delegates to those methods.
- **Error events** for closed shadow:
  - `nac:shadow_blocked` -- emitted once per host with
    `detail.reason` in `'exposure_threw'`, `'not_exposed'`.
  - `nac:shadow_protocol_violation` -- emitted when an exposed
    method returns a non-Element value.
- All events use `composed: true` so they correctly cross shadow
  boundaries to document-level listeners.

### Auth-aware capabilities (F7)

- Manifest entries MAY declare `requires_capability: 'verb_slug'`
  at the element level or per `action.verb`. Array values use
  OR semantics ("at least one cap matches passes").
- `NAC.setCapabilities([...])`, `NAC.grantCapability(cap)`,
  `NAC.revokeCapability(cap)`, `NAC.userCapabilities()` manage
  the user's capability set.
- `NAC.click` and `NAC.invoke` gate against the set before
  dispatch. Missing cap -> reject with `code='capability_required'`
  + emit `nac:command:rejected`.

### Strict validation default (F3)

- `NAC.STRICT_VALIDATION` default flipped from `false` to **`true`**
  in v2.3 stable, per the v2.2 migration promise.
  `NAC.register` now throws `code='strict_validation'` on
  `manifest_role_unknown` / `tab_id_manifest_role_drift` /
  `manifest_dom_role_mismatch` findings.
- Opt-out: set `NAC.STRICT_VALIDATION = false` BEFORE any
  `register()` call in your bootstrap. See
  `guides/MIGRATION_v2.2_to_v2.3.md` for the playbook.

### Hotfix carryover from alpha.2

- `NAC.invoke` does NOT reject with `code='disabled'` on elements
  with `disabled` or `aria-disabled='true'`. `invoke` is a logical
  payload-bearing request, not a synthetic click. `NAC.click` still
  rejects on disabled (click semantics preserved). Pinned down by
  test v23-invoke.mjs T7/T8/T9 so the relaxation cannot silently
  regress.

### Test surface

`npm test` now chains 7 suites (75+ assertions):
smoke, v22, v23-invoke, v23-shadow, v23-capabilities, v23-editor,
v23-interop. Plus 5 stage suites + live Playwright E2E
(`atlas-pro-v23-utter-e2e.mjs` 16/16 GREEN against the deployed
demo).

### Spec text

SPEC.md updated:
- Section 5.1.4 -- `NAC.invoke` + `NAC.utter` final wording.
- Section 5.1.5 -- Shadow DOM resolution (open, cap 10).
- Section 5.1.6 -- Closed shadow DOM exposure API (voluntary).
- Section 5.1.7 -- Auth-aware capabilities.
- Section 13 -- `edit_field` promoted from preview to GA.

### Reference adopters

- Atlas Pro voice ad (`ads-demo/atlas-pro/`) -- production live,
  uses `NAC.utter` + payload schema.
- React demo (`packages/nac-react-demo/`) -- adopts payload-bearing
  pattern for the chat-to-todos flow.
- Angular demo (`packages/nac-angular-demo/`) -- mirror of React.
- Web Component demos: `example-v23-shadow-open.html` and
  `example-v23-shadow-closed.html`.

## 2.3.0-alpha.2 -- 2026-05-13 (superseded by 2.3.0)

Hotfix on top of 2.3.0-alpha.1:

- `NAC.invoke` no longer rejects with `code='disabled'` when the
  target element has `disabled` or `aria-disabled='true'` set. The
  `disabled` HTML attribute is a click-event UX guard; `invoke` is
  a logical payload-bearing request, not a synthetic click. Hosts
  that need to refuse an invoke based on UI state should do it in
  their `nac:action:requested` listener and emit
  `nac:action:failed` with a meaningful code. This was hitting the
  Atlas Pro mic which gets `disabled = true` during /parse +
  /tts processing, blocking subsequent NAC.utter calls from
  external agents mid-conversation. Reproduced in the video-gen
  pipeline (every turn after the demo's first state-transition).
- Bumped CLI version + smoke test assertions to match.

## 2.3.0-alpha.1 -- 2026-05-12

### New: payload-bearing actions via `NAC.invoke` + `NAC.utter`

The NAC v2.2 contract was click-and-go: an agent triggers
`NAC.click(id)` or `NAC.click_by_verb(plugin, verb)` and the host
does whatever it does. That works for verb-and-state actions
(`save`, `cancel`, `submit`, `delete`) but breaks down when the
action needs **data** from the agent: `utter(text)`,
`search(query)`, `send_message(body)`, `upload(file)`,
`schedule(date)`. Hosts had no way to receive an agent's payload
via a synthetic click.

v2.3 adds the missing primitive:

```ts
NAC.invoke(action_id, payload, opts?): Promise<{ok, request_id, ack}>
NAC.utter(action_id, {text, lang?, voice?}): Promise<...>
```

`NAC.invoke` dispatches a `nac:action:requested` CustomEvent on
the host element (bubbles) with the agent's `payload` + a
runtime-issued `request_id`. The host listens, processes, emits
`nac:action:succeeded` (or `:failed`) echoing the same
`request_id`. The runtime correlates and resolves the Promise.

Default timeout 30 s (vs 5 s for click). On timeout the Promise
rejects with `code='timeout'`.

`NAC.utter(id, opts)` is the ergonomic shortcut for `verb='utter'`
-- equivalent to `NAC.invoke(id, {verb:'utter', text, lang, voice})`.

Manifest entries for payload-bearing actions can declare an
informational `payload_schema`:

```js
{ id: 'atlas_pro_ad.mic', role: 'action',
  actions: [
    { verb: 'listen' },
    { verb: 'utter',
      payload_schema: {
        text: { type: 'string', required: true, max: 4000 },
        lang: { type: 'string', enum: ['en','es','pt','fr','it','de','ja','zh','hi','ar'] }
      }
    }
  ]
}
```

Click-style verbs (`NAC.click`, `NAC.click_by_verb`) continue to
work unchanged. The new contract is purely additive; no demo
behaviour regresses.

#### First adopter

Atlas Pro (`https://yujin.app/nac-spec/ads-demo/atlas-pro/`)
declares both `listen` (click-only, existing) and `utter`
(payload-bearing) on its `atlas_pro_ad.mic` action. The same
`/ad-orchestrator/parse` + `/ad-orchestrator/tts` loop drives
either path -- agents with their own STT call `listen`, agents
with their own LM call `utter` with the recognised text.

#### Test coverage

- `test/v23-invoke.mjs` (new) -- 22 assertions covering happy
  path, ack echo, host-failed path, invalid args, not-found,
  custom timeout. PASS.
- `test/v22.mjs` -- amended to accept v2.3.x in addition to
  v2.2.x. PASS.
- `test/smoke.mjs` -- updated version assertions. PASS.

#### Files touched

- `yujin.app/nac-spec/js/nac.js` -- `invoke()` + `utter()` (~150
  LOC additive). Public API surface +2 functions. NAC.version
  bumped to '2.3.0-alpha.1', spec_version to '2.3'.
- `yujin.app/nac-spec/SPEC.md` -- new section 5.1.4 + header
  version line.
- `yujin.app/nac-spec/ads-demo/atlas-pro/index.html` -- manifest
  declares the `utter` verb + DOM listener routes into the demo's
  existing `handleUtterance(text)`.
- `packages/nac/package.json`, `build.mjs`, `test/smoke.mjs` --
  version bumps + new test in `npm test`.

#### Not yet wired

- `STRICT_VALIDATION` enforcement of `payload_schema` (alpha:
  schema is informational).
- A `NAC.search` / `NAC.upload` / `NAC.send_message` ergonomic
  shortcut sibling to `NAC.utter`. The generic `NAC.invoke` works
  today; concrete shortcuts can be added without re-spec.

## 2.2.1 -- 2026-05-12

### Bug fix: importable in Node / SSR / test contexts

Pre-launch smoke test caught that `import '@nac3/runtime'` and
`import '@nac3/runtime/chat-client'` crashed in Node.js with
`ReferenceError: document is not defined`. The bundles had
top-level `document.dispatchEvent` and `document.addEventListener`
calls firing at module-evaluation time.

Fix: wrap browser-only init in `typeof document !== 'undefined'`
guards. In the browser the behaviour is unchanged (the events
still fire on install + the confirm listener still attaches). In
Node / SSR / Vitest / Jest the bundles now import as no-ops
instead of crashing.

Files patched (no API change):
- `dist/nac.{mjs,cjs,browser.js}` -- guarded `nac:installed`
  dispatch + `_installA11yHintBridge()` call.
- `dist/nac-chat-client.{mjs,cjs,browser.js}` -- guarded
  `nac:confirm:requested` listener attach.
- `dist/nac-v2-extensions.*` -- unchanged (it already early-bails
  when the main runtime is not present).

Verified: all three entry points (`@nac3/runtime`,
`@nac3/runtime/extensions`, `@nac3/runtime/chat-client`) now
import cleanly under Node 22 ESM + CommonJS `require`.

## 2.2.0 -- 2026-05-10

Same-day v2.2 ships the constructor-strict validator + action-ack
helper. Both items moved from the v2.2 roadmap into the runtime
with no breaking changes (warning-only mode by default).

### V22-01 -- `NAC.register` strict validator

`NAC.register(manifest)` now checks each manifest entry against
three rules and emits `console.error` for findings:

- `manifest_role_unknown` -- the entry's `role` is outside the
  canonical set (the 18 roles in SPEC sec 1).
- `tab_id_manifest_role_drift` -- the entry's id matches `^tab\.`
  but its role is not `'tab'`. NAC.tab() and NAC.tab_by_label()
  query the canonical role only; a drift here makes the tab
  invisible to those resolvers (the bug class that broke
  example-v21-data-table.php on 2026-05-09).
- `manifest_dom_role_mismatch` -- the corresponding DOM element
  is mounted, and its `data-nac-role` differs from the manifest's
  `role` value. Catches the case where an HTML author and a JS
  author drift apart on what role to use.

A new flag `NAC.STRICT_VALIDATION` toggles findings between
warning-only (default; ships in 2.2) and throwing (will be the
v2.3 default; opt-in in 2.2 for adopters who want to gate CI).

Migration window: v2.2 = console.error only, v2.3 = throw
default, v3.0 = remove the flag.

### V22-02 -- `NAC.bindAction` helper

New helper:

```js
NAC.bindAction(buttonEl, function (ev) { /* side effect */ }, {
  plugin: 'invoice', action_id: 'invoice.save'
});
```

Bakes the `nac:action:succeeded` / `:failed` contract into the
runtime so brownfield panels cannot forget to emit the ack event.
Handles sync handlers + Promise-returning handlers; emits failure
on throw + preserves normal error semantics; returns an unbinder
function.

Removes the foot-gun that produced the v20-panel timeout reports
on 2026-05-09 (every voice command on example-v20-full.php
replied "No pude ejecutar X: timeout" because the panel handlers
did the work synchronously but never emitted the ack).

### Tests

- `test/smoke.mjs` -- 36/36 PASS (artefact integrity + d.ts
  surface + CLI version + CLI lint over demos + package.json
  consistency, version asserts now check 2.2.0).
- `test/v22.mjs` -- new. 14/14 PASS. 5 strict-validator cases
  (clean, unknown-role, tab-drift, DOM mismatch, strict-throws)
  + 5 bindAction cases (sync ack, throw -> failed event, Promise
  ack, unbinder, ctx validation) + NAC sanity checks.

Run via: `npm test` (chains both suites).

### Known to-dos

- Per-action signing (v3.0 candidate).
- v2.3 will flip `STRICT_VALIDATION` default to true.
- v2.3 will ship `NAC.bindTab(el, handler, ctx)` companion for
  tab-role widgets.

## 2.1.0 -- 2026-05-10

First public release. Wraps the reference runtime that has been
running in production at yujin.app since 2026-04 as the npm package
`@nac3/runtime`.

### Spec

- v2.1 with data-table primitive (collection / matrix /
  matrix-singletree subkinds; `dt_add_row` / `dt_edit_cell` /
  aggregates / transactional commit).
- Brownfield migration story shipped (v2.0 extensions: scope tree,
  ephemeral capture, autoRegister, HMAC, isTrusted).
- 18 canonical roles, 11 success-event families.
- 10-locale i18n contract.

### Package

- ESM + CJS + browser builds.
- TypeScript declarations (permissive surface; v2.2 ships
  hand-authored full types).
- CLI: `npx nac validate <dir>` does static lint of HTML/PHP.
- Single source of truth: package built from
  `yujin.app/nac-spec/js/*.js`, no maintenance duplication.

### Demos

- `example.php` -- v1.9 reference, 27 widgets.
- `example-v20-full.php` -- brownfield migration of v1.9 to v2.0.
- `example-v20-primitives-showcase.php` -- didactic showcase of
  the 8 v2.0 primitives.
- `example-v21-data-table.php` -- live data-table demo wired to
  the Yujin chat backend.

All demos hosted at yujin.app/nac-spec/.

### Known limitations

- No per-action signing yet (only manifests). v3.0 candidate.
- Constructor (`NAC.register`) is permissive on unknown roles; the
  v2.2 strict-validator landing fixes this.
- CLI URL mode (`nac validate https://...`) requires Playwright;
  the package does not pull Playwright as a hard dep. Static-lint
  mode works without it.
