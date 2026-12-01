# NAC3 -- Native Agent Contract

**Version:** 2.11.2 (stable -- the v2.5 surface, the v2.6 plugin extension hooks (discovery, self-description, emitter-listen), the v2.7 authenticity surface (HMAC-verified manifests, dispatch provenance, the probing validator, the surface doors of 15.12, the headless profile), the v2.8 vocabulary (45 surface roles, 7 declared aliases, the complete event table of 6.4, and `register_role`), the v2.9 document vocabulary and the v2.10 leaves: the eight roles that complete a family this document had already declared, plus `declare_completion_event` -- the door that lets a host say which event acknowledges a canonical role the protocol declares has none, and the v2.11 door for the canvas interior: the drawing-canvas row of 15.12 with the index of the interior of 15.12.8, and the raster declared out of scope)
**Status:** Stable release. The npm dist-tag `latest` points here; section 9.1 states what that guarantees and what a prerelease does not. This document states its version in exactly one place, the line above. The shipped RFCs and their Layer 2 + Layer 3 evidence are listed in `README.md` and `runtime/CHANGELOG.md`.
**License:** Apache-2.0
**Editor:** Yujin (yujin.app)

---

## 0. Purpose

NAC3 is a contract between web UIs and the agents that drive them.
Agents include voice runners, LLM intermediaries, RPA bots,
accessibility tools, and end-to-end test runners. The contract
specifies:

1. **How elements are named** -- so an agent can ask "click the
   save button" and resolve it to a single DOM node.
2. **How verbs apply** -- so an agent can call `NAC.click(id)`,
   `NAC.fill(id, value)`, `NAC.tab(plugin, key)`, etc., without
   per-app glue.
3. **How completion is signalled** -- so an agent knows when a
   step finished, with a deterministic event family per role.
4. **How provenance is preserved** -- so a downstream system can
   tell a real user click from a synthesised one.

NAC3 adds a thin layer on top of whatever framework you already
render with. It does not replace ARIA, React, Vue, or your design
system.

---

## 1. Roles

Every agent-relevant DOM element carries `data-nac-role`.

### 1.1 Core roles

The roles below are the vocabulary the protocol has declared since
v1.0, plus the additions each row notes:

| Role | Meaning | Example |
|------|---------|---------|
| `plugin` | A self-contained UI module (a page, a panel, a widget collection). | `<article data-nac-plugin="invoice">` |
| `section` | A landmark inside a plugin (header, body, footer, sidebar). | `<section data-nac-role="section">` |
| `region` | A nameable area inside a section (a card cluster, a result list). | `<div data-nac-role="region">` |
| `action` | A clickable widget that triggers a verb (button, link-as-button). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | An input the user types or toggles (text, number, checkbox, radio, date, file). | `<input data-nac-role="field">` |
| `option` | A selectable option inside a field (combobox / select / radio group child). | `<li data-nac-role="option">` |
| `tab` | A switchable panel selector. **Required when `data-nac-id` matches `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | A breadcrumb hop. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | An expand/collapse control. | `<button data-nac-role="accordion-toggle">` |
| `step` | A wizard step indicator. | `<li data-nac-role="step">` |
| `pagination-item` | A page-jump control in a paginated list. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | A confirm/cancel button inside a confirm dialog. | `<button data-nac-role="confirm-button">` |
| `sort-control` | A column sort header. | `<th data-nac-role="sort-control">` |
| `filter-control` | A column filter trigger. | `<button data-nac-role="filter-control">` |
| `data-table` | A data-table host (since 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | A landmark navigation region. **Not a tab.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | The modal of a confirmation request. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | An element the user can pick up and move (since 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | A place a `draggable` can be dropped (since 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Tolerated, not recommended.** A legacy button that only needs to be clickable, with no action contract. The runtime treats it as `action`. Prefer `action` with an explicit `data-nac-action`. | `<button data-nac-role="button">` |

### 1.2 Surface roles (v2.8)

The twenty roles above are the vocabulary the protocol declared
through v2.7. They are not the vocabulary the protocol *used*:
measured against this tree on 2026-11-25, **67 distinct roles were
in use and 52 of them were not declared anywhere** -- not in this
table, not in the runtime's known-role set, not in the click
completion map. The runtime already emitted 121 distinct `nac:*`
events, of which this document named 16.

That gap was not cosmetic. `NAC.click()` picks the event it waits
for from the role on the target, and a role it does not know falls
back to the `action` family -- so a click on a widget that answers
with `nac:map:marker_selected` waited five seconds for
`nac:action:succeeded`, timed out, and reported that *the widget*
had not acknowledged. The protocol blamed the page for not speaking
a word the protocol did not have.

The roles below close that gap. They are **additive**: nothing in
the table above changed meaning, and section 12 promise 3 (the
canonical role set never shrinks) holds. Section 1.5 declares the
seven legacy spellings this tree had grown, each mapped to the
canonical role it means, so no markup that worked before stops
working.

**Maps.** The interior of a map is drawn, not marked up. The host
addresses what it owns; the pixels stay out of reach (section
15.12).

| Role | Meaning | Example |
|------|---------|---------|
| `map` | A map viewport. Its own state (centre, zoom) is readable; its interior is reached through the elements below, never by coordinates in an id. | `<div data-nac-role="map">` |
| `map-layer` | A layer of a map that can be turned on and off. | `<li data-nac-role="map-layer">` |
| `map-marker` | A point of interest on a map. | `<button data-nac-role="map-marker">` |

**Charts.** The one family where what an agent needs is to *read*,
not to press. `chart-series` is the operable part; `chart-point`
carries the datum and is read-only.

| Role | Meaning | Example |
|------|---------|---------|
| `chart` | A chart host. | `<figure data-nac-role="chart">` |
| `chart-series` | One series of a chart. Clickable: toggling a series is the operation a chart offers. | `<li data-nac-role="chart-series">` |
| `chart-point` | One datum of a series. Read-only: it is addressable so an agent can read a value it would otherwise have to infer from pixels. | `<circle data-nac-role="chart-point">` |

**Calendar.**

| Role | Meaning | Example |
|------|---------|---------|
| `calendar` | A calendar host. Carries its own view state (month / week / day), which changes without any element being operated. | `<div data-nac-role="calendar">` |
| `calendar-event` | An entry on a calendar. | `<li data-nac-role="calendar-event">` |

**Tree.**

| Role | Meaning | Example |
|------|---------|---------|
| `tree` | A tree host. | `<ul data-nac-role="tree">` |
| `tree-node` | A node of a tree. Its expanded state is `data-nac-state`, not a separate role. | `<li data-nac-role="tree-node">` |
| `tree-children` | The container holding the children of a `tree-node`. It exists as a role because a collapsed subtree is present in the DOM and not operable, which is exactly what an agent has to be able to tell. | `<ul data-nac-role="tree-children">` |

**Timeline.** A timeline is usually paginated, and that is why its
load events are normative (section 6.4): an agent that cannot hear
`nac:timeline:loaded_more` reports the first page as the whole
record.

| Role | Meaning | Example |
|------|---------|---------|
| `timeline` | A chronological feed. | `<ol data-nac-role="timeline">` |
| `timeline-item` | One entry of a timeline. | `<li data-nac-role="timeline-item">` |

**Carousel.** The only family where the protocol has to talk about
time: a carousel with autoplay changes without anyone touching it,
so what an agent read a moment ago can stop being true. Section 6.4
keeps `nac:carousel:advanced` (the verb completed) distinct from
`nac:carousel:slide_changed` (the state moved, possibly on its
own).

| Role | Meaning | Example |
|------|---------|---------|
| `carousel` | A slide container that MAY advance on its own. | `<div data-nac-role="carousel">` |
| `carousel-slide` | One slide of a carousel. | `<li data-nac-role="carousel-slide">` |

**Live regions.** What the agent did not ask for and has to learn
about anyway. These map one-to-one onto ARIA, which is deliberate:
`docs/ACCESSIBILITY.md` claims that what makes an interface
navigable by an agent makes it navigable by a screen reader, and
this is where that stops being a sentence.

| Role | Meaning | Example |
|------|---------|---------|
| `status` | A short statement of current state, replaced in place (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | An append-only record where new entries arrive at the end (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | A transient notification that disappears on its own. Clicking it dismisses it. | `<div data-nac-role="toast">` |
| `toast-region` | The container a `toast` is appended to. Same element/container pairing as `data-table` and `row`. | `<div data-nac-role="toast-region">` |
| `banner` | A notification that persists until dismissed. | `<div data-nac-role="banner">` |
| `feedback` | The outcome of one operation, attached to the control that produced it: a state, a message and an optional error. Narrower than `status` and read by `NAC.read_feedback()`, which is why it is its own role. | `<span data-nac-role="feedback">` |

**Overlays.** An overlay creates the one problem an agent cannot
work around on its own: what was behind it is still in the DOM and
is no longer operable. An overlay host SHOULD declare
`undrivable_until` (section 19.1) on the entries it occludes, so a
refusal names the gate instead of reporting a hidden element.

| Role | Meaning | Example |
|------|---------|---------|
| `modal` | An overlay that occludes the whole surface behind it. `confirm-dialog` is the special case of a modal that asks a confirmation; `modal` is the general one. | `<div data-nac-role="modal">` |
| `drawer` | An edge-anchored overlay. The only role with an intermediate state of its own (`peek`: partially open, and what is operable in that state is up to the host to declare). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | A bottom-anchored overlay. | `<div data-nac-role="bottom-sheet">` |

**Controls whose value is not their text.** A combobox shows
"Argentina" and sends `AR`; a slider shows a position and sends a
number. These declare that the field has resolvable options or a
numeric range, which is what tells an agent to go through
`NAC.options()` / `NAC.set_options_resolver()` (section 5.1.3)
instead of typing what it sees.

| Role | Meaning | Example |
|------|---------|---------|
| `combobox` | A field whose displayed text is not its value. | `<input data-nac-role="combobox">` |
| `listbox` | A list of options whose selection is the value. Its children are `option`. | `<ul data-nac-role="listbox">` |
| `slider` | A continuous value control. | `<input type="range" data-nac-role="slider">` |
| `richtext` | A rich-text editor. Its operations (format, link, mention) are not value edits and have their own events. | `<div data-nac-role="richtext">` |

**Tabs, steps and accordions: the containers the protocol was
missing.** Each of these three families declared its *control* and
not its *content*, so an agent could activate a tab and had no way
to name what appeared.

| Role | Meaning | Example |
|------|---------|---------|
| `tablist` | The container of `tab` controls (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | The content a `tab` reveals (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | The container of `step` indicators. | `<ol data-nac-role="stepper">` |
| `accordion-section` | The content an `accordion-toggle` reveals. | `<section data-nac-role="accordion-section">` |

**Navigation containers.** Measured, not assumed: in this tree
`breadcrumb` sits on a `<nav>` and `pagination-control` on the
pager's container, so neither was a rival spelling of
`breadcrumb-item` / `pagination-item`. They were the containers,
and the containers were never declared.

| Role | Meaning | Example |
|------|---------|---------|
| `breadcrumb` | The container of `breadcrumb-item` hops. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | The container of `pagination-item` controls. | `<div data-nac-role="pagination-control">` |

**Identity, and the state of the interface itself.** The last two
are the ones that matter most to an agent and were hardest to say:
the difference between "it has not loaded yet", "there is nothing
here, and that is not an error" and "it failed" is the difference
between waiting, moving on, and reporting a problem. None of the
four is clickable, and none of them is in the click completion map
-- putting them there would make `click()` promise a completion
nobody emits.

| Role | Meaning | Example |
|------|---------|---------|
| `avatar` | The visual identity of a person or account. Read-only. | `<span data-nac-role="avatar">` |
| `presence-indicator` | The availability of a person or account. Changes without being operated; its value is in `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | A placeholder standing where real content will be. Means **not loaded yet**, never "empty". | `<div data-nac-role="skeleton">` |
| `empty-state` | The element shown in place of content when there is none. Means **nothing to show, and this is not an error**. | `<div data-nac-role="empty-state">` |

**Structure.** The last group is the one where the work was mostly
in what NOT to declare (section 1.5 has the discards). These seven
stayed because each one is consumed by something: three are queried
by the reference runtime itself, one is the host of a documented
verb, and one is the door section 15.12 decided on.

| Role | Meaning | Example |
|------|---------|---------|
| `list` | An ordered collection. The host of `NAC.reorder()`, whose completion event is `nac:list:reordered`. | `<ul data-nac-role="list">` |
| `row` | One row of a `data-table`. Read by the reference runtime to place cell ids. | `<tr data-nac-role="row">` |
| `menu` | A popup menu. **Not a `navigation` landmark**: a menu is transient and occludes, a landmark is permanent. | `<div data-nac-role="menu">` |
| `label` | The human name of a control. Read by the reference runtime when deriving a label for an element that has none. | `<span data-nac-role="label">` |
| `value` | The rendered value of a datum. Read-only, and the reason it exists: a screenless agent (section 19) has no other way to address a number that is only on screen. | `<strong data-nac-role="value">` |
| `paragraph` | A prose block addressable for reading. Declared for the same reason as `value`: under section 19 reading is a capability, not a side effect of having a screen. | `<p data-nac-role="paragraph">` |
| `canvas` | A host whose interior is **not in the DOM**. A role is not enough to operate it: its interior is reached through the plugin extension contract of section 15, which is the door section 15.12 assigned to this surface. Declaring `canvas` without that contract would promise what cannot be delivered. | `<div data-nac-role="canvas">` |

**Document (v2.9).** The group that measuring this project's own site
put in the table. The generator that renders this specification as a
NAC3 page paints these five on every page it emits -- 45 677 elements
across 526 pages, measured on 2026-11-27 with the published validator
-- and until v2.9 the vocabulary did not have them, so the document
that declares the vocabulary was served marked up in words it did not
declare. They are **additive** and read-only: section 12 promise 3
holds, and none of them has a completion event (section 6.4).

They are declared rather than un-painted because document structure is
a capability, not decoration. Under section 19 reading is not a side
effect of having a screen: an agent with no screen navigates prose by
heading, and `code` is the difference between text that may be
summarised and text that must be reproduced. `list` and `paragraph`
were already declared, so `list-item` and `heading` being absent was
half a family -- which is why the measurement came back in the tens of
thousands rather than in dozens.

| Role | Meaning | Example |
|------|---------|---------|
| `heading` | A section title. Its depth travels in `data-nac-level`, so the headings of a document are an outline an agent can walk without parsing prose. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | One entry of a `list`. Declared because the host was already declared and its entries are what an agent addresses. | `<li data-nac-role="list-item">` |
| `code` | A block of code, or of any text that must be read **verbatim**. Read-only. The distinction from `paragraph` is normative for a reader: a paraphrase of a code block is wrong. | `<pre data-nac-role="code">` |
| `code-inline` | The same promise inside a line of prose. Declared separately from `code` because collapsing whitespace is correct for one and wrong for the other. | `<code data-nac-role="code-inline">` |
| `note` | An aside: a remark that belongs to the page but not to its main flow. Read-only. | `<blockquote data-nac-role="note">` |

**The leaves of a declared host (v2.10).** Eight words, and every one
of them is the missing member of a family this document had already
declared. Each row carries the measurement of how its concept is
written in this tree TODAY, taken on 2026-11-28 over the 307 tracked
pages outside `docs/`.

`data-table` and `row` were declared and `cell` and `column-header`
were not -- while `NAC.dt_set_cell()` and `nac:dt:cell_edited` have
existed since v2.1, so the implementation read a concept the
vocabulary could not name. `menu` was declared and `menu-item` was
not, and the tree had grown 113 entries written as `option`, whose own
definition in 1.1 says *inside a field*. `avatar` is a specialised
image and the general case had no name, which is the same half-a-family
shape that made `list-item` and `heading` necessary in v2.9. And the
three annotations an agent reads *before* operating a control -- what a
badge counts, what a tooltip explains, how far a progress indicator has
got -- had no word at all.

All eight are **additive** (section 12 promise 3). Seven are read-only
and have no completion event, so they are in the list of 6.4;
`menu-item` is the one that is operated, and it answers with the
`action` contract for the same reason `button` does. **Nothing is
deprecated:** a page that writes `option` for its menu entries keeps
working exactly as it did.

One candidate was considered and **not** declared, and it is recorded
here so the question is not reopened as an oversight:
`validation-message`. The word for that is `feedback`, which
`NAC.read_feedback()` already consumes and which v2.8 deliberately kept
as a role of its own. Two words for one concept is the drift the seven
spellings of 1.5 exist to close.

| Role | Meaning | Example |
|------|---------|---------|
| `cell` | One value of a `row`, inside a `data-table`. Read-only as a role: an editable cell is operated through `NAC.edit_field()` or through the data-table verbs, which have named this concept since v2.1. Measured: 8263 `<td>` in this tree, not one of them addressable. | `<td data-nac-role="cell">` |
| `column-header` | The name of a column. Distinct from `sort-control`, which is a header that *sorts*: an agent needs the name of a column in order to find a cell, whether or not that header is operable. Measured: 1429 `<th>`, of which exactly one carried a role. | `<th data-nac-role="column-header">` |
| `form` | The unit a fill-then-submit sequence targets. `region` is a nameable area and says nothing about submit; the submit control itself stays an `action`. Measured: 11 `<form>`, one of them addressable. | `<form data-nac-role="form">` |
| `menu-item` | One entry of a `menu`. **Operated:** it answers with `nac:action:succeeded` / `nac:action:failed`. Use `option` when the entry is a *value* of a field (1.1) and `menu-item` when it triggers something. Measured: 113 entries written as `option` today, which keep working. | `<li data-nac-role="menu-item">` |
| `badge` | A count or a short status attached to another element -- the three unread, the two errors. Read-only, and distinct from `status`, which is a live region the page writes sentences into. Measured: 256 occurrences of a badge CSS class against five declared `status`. | `<span data-nac-role="badge">` |
| `tooltip` | Transient help attached to a control: what an agent reads before operating something it does not recognise. Distinct from `label` (the control's name) and from `note` (an aside in a document). Measured: 12 `title=` attributes and no other spelling, so this is declared for the applications that have one. | `<div data-nac-role="tooltip">` |
| `progress` | How far an operation has got, as the page states it: a percentage, a count, or a phase. Read-only, and what an agent waiting on a long operation reads instead of polling blindly. Measured: the concept does not exist in this tree -- zero `<progress>`, zero `role="progressbar"`. | `<div data-nac-role="progress">` |
| `image` | A picture that carries meaning, with its description in `alt` or `aria-label`. The general case of `avatar`, which was declared in v2.8. Under section 19 a description is content, not decoration. Measured: zero `<img>` in this tree, which is why the general case was missed. | `<img data-nac-role="image" alt="...">` |

### 1.3 Unknown roles

Roles outside this list are reserved for future use. A NAC-strict
runtime SHOULD reject unknown roles at register-time (v2.2). A
NAC-permissive runtime MAY treat unknown roles as `action` for
back-compat (v1.9 and v2.0 default).

This table is the normative list, and it is published as data: the
machine-readable catalogue at `api/latest/contract.json` carries
every role the reference runtime accepts, each flagged with
`declared_in_spec_table` so the two lists can be compared without
reading prose. They agree as of v2.5. Any future divergence is
visible in that flag rather than hidden in a difference of opinion
between a document and an implementation.

### 1.4 Registering a role (v2.8)

Sections 1.1 and 1.2 are a **closed** vocabulary, and section 1.3
says what a runtime does with a word that is not in it. That
closure is what makes a role worth reading: an agent that meets
`data-nac-role="action"` knows what it means without asking the
page.

It also meant that extending the vocabulary required editing this
document, the reference runtime, the static validator and nine
translations -- so nobody outside this repository could do it. That
is not a theoretical limitation. It is the measured cause of the
fifty-two undeclared roles this release absorbed: somebody needed a
word, the only door that was open was writing it into the HTML, and
no rule compared the markup against the vocabulary, so it worked
for four years.

From v2.8 there is a door:

```js
NAC.register_role('gantt-bar', {
  events:    ['nac:gantt:bar_moved'],  // its completion event
  describes: 'one bar of a Gantt chart',
  plugin:    'scheduling'
});
```

From that call on, within that page: the manifest validator accepts
the role instead of reporting `manifest_role_unknown`,
`NAC.click()` waits for `nac:gantt:bar_moved` instead of falling
back to the `action` family and timing out, and `NAC.roles()`
reports the role with `source: "registered"` so a consumer can
always tell which half of the contract a word came from.

A registration is refused, by throwing, when the name is a
canonical role (a page does not get to redefine `action`: an agent
that trusted the protocol's meaning would be reading a different
contract on every page), when it is a declared alias of section
1.5, when the name is not `^[a-z][a-z0-9-]*$`, or when a completion
event is not a `nac:` name. Registering the same role twice with
the same definition is idempotent -- a page that registers on every
render must not fail on the second one. Registering it with a
*different* definition throws, because two definitions of one word
is the drift this registry exists to prevent.

**The static half, and why it is not optional.** A registered role
exists only while the page is loaded, and `npx nac3 lint` runs with
no page: it reads files. A role declared in JavaScript is invisible
to it, so the lint would report a page as wrong for using a role
that page itself declares. Making the lint execute the page it is
validating is not an option -- a validator that runs its subject
has stopped being one. So a page that registers roles declares them
a second time, in a `nac3.roles.json` the lint can read:

```json
{
  "roles": [
    { "role": "gantt-bar",
      "events": ["nac:gantt:bar_moved"],
      "describes": "one bar of a Gantt chart" }
  ]
}
```

Two declarations of one fact is exactly the producer/consumer
asymmetry the rest of this release spent its time removing, so it
is not left to good intentions: the lint reports
`role_registration_undeclared` when a page calls `register_role`
for a role its `nac3.roles.json` does not carry, and
`role_registration_orphan` in the other direction. A registered
role is **page-scoped**: it is not a proposal to add a word to this
document, and it carries none of the stability guarantees of
section 12.

### 1.4.1 Declaring a completion event (v2.10)

Section 6.4 names the canonical roles that have **no completion
event of their own**, and says the absence is part of the contract
rather than an oversight. It is -- and it had a cost that nobody had
measured until 2026-11-28: of the seventy roles of v2.9,
twenty-four had a completion event and forty-six did not, and five
of those forty-six are clickable in any real application -- `row`,
`list-item`, `menu`, `chart-point`, `timeline-item`. An agent
clicking one of them waited out `default_timeout_ms` in full, five
seconds, and then got a refusal.

The refusal was **correct**. This protocol has no event for a row
selection, and declaring one here would have been the worse defect:
an event this document names and the runtime does not emit is
exactly what a conformance run must refuse (section 10), and it is
refused in this repository by a gate.

The host is the one that knows which event its widget fires. So the
completion contract gets the same kind of door the role vocabulary
got in 1.4:

```js
NAC.declare_completion_event('row', ['nac:dt:selection_changed']);
// from here on, NAC.click() on a row resolves on that event
// instead of waiting for one nobody sends.
```

At most two events are kept, success then failure, which is the
shape of every row of 6.4. The declaration is **page-scoped**, like
a registered role: it is not a proposal to move a word into this
document, and it carries none of the stability guarantees of
section 12. `NAC.roles()` reports it under `host_click_events`, kept
apart from `click_events` so a consumer never has to guess which
half of the contract an answer came from.

**What it refuses, and why each refusal is not negotiable:**

* a role that **already has** a canonical completion event. A page
  that could redefine what `click()` means for `tab` would be
  publishing a different protocol under the same name -- the same
  thing 1.4 refuses one level up.
* a role that is **not canonical** at all. That is 1.4's door, which
  also carries the role's name, its description and the
  `nac3.roles.json` the static validator can read; arriving here
  instead would skip all three.
* an **event name that is not `nac:*`**. A completion event that does
  not belong to this protocol cannot be waited for by anything that
  speaks it.
* an **empty list**. Declaring nothing is not a declaration, and
  accepting it silently would leave the caller believing the
  five-second wait had been fixed.

Re-declaring the same role with the same events is idempotent -- a
page that declares on every render must not fail on the second one.
Re-declaring it with **different** events throws: two answers to
*what acknowledges this role* on one page is the drift this door
exists to avoid.

This verb touches no element, so it works under the headless profile
of section 19. It emits `nac:completion_event_declared` (6.4), for
the same reason 1.4 emits `nac:role_registered`: a declaration that
leaves no trace is invisible to an audit (section 7).

**What has not changed.** A host that declares nothing gets exactly
the behaviour of v2.9: `click()` still clicks, still listens for the
`action` family, and still says in its timeout which of the two
things happened. This release adds a door; it does not move a
default.


---

## 1.5 Declared aliases

Seven spellings were in use in this tree for roles that already had
a name, or for concepts that are not roles. They are declared here
rather than deleted, for the reason section 12 gives: a spelling
that ever worked keeps working. The runtime resolves an alias to
its canonical role before anything else looks at it; the static
lint reports `dom_role_legacy_spelling` (severity `warn`) so a tree
can be migrated deliberately instead of all at once.

| Spelling in use | Canonical role | Why it is not its own role |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Every multi-word canonical role in section 1 is hyphenated (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). The unhyphenated spelling was the odd one out, not a different concept. |
| `timeline-entry` | `timeline-item` | The `-item` suffix is already canonical twice (`breadcrumb-item`, `pagination-item`). One suffix for "one of these", not two. |
| `input` | `field` | `field` is the canonical role for anything the user types or toggles, and has been since v1.0. |
| `textbox` | `field` | Same. The ARIA role name is `textbox`; the NAC3 role name is `field`, and section 1 is the authority on NAC3 role names. |
| `panel` | `region` | A nameable area inside a section is a `region`. `panel` was a second word for it. |
| `fab` | `action` | A floating action button is a button. Where it floats is presentation; the contract is `action`. |
| `dropzone` | `drop-target` | `drop-target` has been canonical since 1.6.2 and is what `NAC.drag_drop()` resolves. |

Two candidates were **rejected as aliases and kept as roles**.
`label` looked like presentation, and then measurement showed
the reference runtime queries `[data-nac-role="label"]` to derive a
name for an element that has none. A role the implementation reads
is part of the contract whether the document says so or not, which
is rule 10 of `docs/WORKING_AGREEMENT.md` applied to a role instead
of a sentence. And `feedback`, which looked like a second word for
`status` until the same measurement found `NAC.read_feedback()` -- a
published verb, since v1.3 -- filtering on it. The same measurement
kept `row`, `toast`, `toast-region` and `banner`.

Four concepts were discarded outright rather than aliased, because
nothing in the tree used them and inventing a role for them would
have been the opposite of this work: a pixel, a coordinate, a
viewport offset and a frame are **arguments**, not names. Section
15.12 already decided that: an instant, a coordinate or an area
travels as an argument to a verb and never as part of an id.

---

## 2. Names

Every agent-resolvable element carries `data-nac-id`. The id is:

- **A dotted path** (e.g. `deals.list.row.42.actions.delete`).
  Dots separate semantic levels; the runtime does not interpret
  them, but humans and LLMs do.
- **Globally unique within a `data-nac-plugin` scope.** Two
  different plugins MAY share an id; the runtime resolves by
  `(plugin, id)` pair.
- **Stable across re-renders.** Frameworks that produce a new id
  per render (random hashes, instance counters) break the contract.
- **Stable across UI redesigns.** A button moves from the toolbar
  to a dropdown; its id MUST stay the same.

Reserved id prefixes (since 2.1):

| Prefix | Reserved for |
|--------|--------------|
| `tab.` | Tab buttons. Role MUST be `tab`. |
| `modal.` | Modal-scoped elements. Role is the leaf widget's role. |
| `field.` | Form field shorthand. Role MUST be `field` or `option`. |
| `confirm.` | Confirm dialogs. |

---

## 2.5 The attribute vocabulary (v2.10)

`data-nac-*` is reserved for this protocol. The two tables below
declare every attribute the reference runtime reads from a document
or writes onto one, and together they are the complete attribute
vocabulary of this version -- in the same sense that section 1 is the
complete role vocabulary.

An attribute outside these tables is not part of the contract: the
runtime does not read it, and a later version MAY take the name.

Only `data-nac-id` (section 2) and `data-nac-role` (section 1) are
required on an agent-resolvable element. Every other attribute is
optional and read by the one primitive that needs it, named in its
row.

**Why this section exists, and what it does not change.** Until 2.10
this document named eleven `data-nac-*` attributes in passing prose
while the runtime read forty-four, so an adopter writing
`data-nac-value` -- which `click()` reads to decide whether the
`nac:field:changed` that follows belongs to the element it clicked --
depended on something the contract never promised. Declaring what
the runtime already reads changes no behaviour: a document written
against 2.9 behaves identically. `scripts/check-attribute-registries.mjs`
confronts these tables with the runtime source and with the
`attributes` array of the published contract API, in both directions.

### 2.5.1 Attributes the runtime reads

| Attribute | What it carries |
|---|---|
| `data-nac-a11y-hint` | Pipe-separated hint tags the ARIA bridge localizes into a live region. This table declares the attribute; the tag vocabulary and its priority order are runtime-only. |
| `data-nac-a11y-hint-span-id` | The id of the live-region span carrying that element's hint. Maintained by the runtime: it is created when absent. |
| `data-nac-action` | The verb an `action` element applies (section 3). |
| `data-nac-braille-label` | A braille-specific label. `describe()` reports it as `braille_label`. |
| `data-nac-cell` | On a cell of a `data-table`, the id of the column it belongs to. `dt_set_cell()` resolves by it. |
| `data-nac-default-hidden` | Present on an element that a snapshot restore MUST hide again. |
| `data-nac-default-state` | The `data-nac-state` value a snapshot restore returns the element to. |
| `data-nac-default-value` | The field value a snapshot restore returns the element to. |
| `data-nac-drag-accept` | The drag types a drop target accepts: `*`, or a comma-separated list. |
| `data-nac-drag-type` | The drag type a `draggable` element carries. |
| `data-nac-drop-placeholder` | A selector for the placeholder a drop target shows while a drag is over it. |
| `data-nac-end` | The end instant of a `timeline-item`. |
| `data-nac-error` | The error an element is currently reporting. `describe()` reports it. |
| `data-nac-field-type` | The input kind of a `field` (`text`, `tag-input`, ...). `fill()` and the validator both read it. |
| `data-nac-focus-pulse` | Present while the runtime is pulsing focus on an element; its own stylesheet selects it. Maintained by the runtime. |
| `data-nac-id` | The agent-resolvable name (section 2). REQUIRED. |
| `data-nac-label` | The author's explicit label (sections 2 and 17). |
| `data-nac-lat` | The latitude of a map marker. |
| `data-nac-leaf` | Present when a tree node has no children (section 16). |
| `data-nac-level` | The depth of a tree or accordion node. |
| `data-nac-lng` | The longitude of a map marker. |
| `data-nac-opens` | The child slug a tree node opens (section 16). |
| `data-nac-ordering` | A feed's ordering. Defaults to `newest_first` when absent. |
| `data-nac-plugin` | The plugin scope an element belongs to (sections 1 and 2). |
| `data-nac-plugin-bus` | `enabled` when the plugin instance accepts bus-delivered events. |
| `data-nac-plugin-id` | The instance id that keeps two mounts of one plugin distinguishable. A slug on more than one root without it raises `duplicate_plugin_no_instance_id`, see section "Runtime: `NAC.validate_global()`" (10.1). |
| `data-nac-plugin-state` | The readiness of a plugin root: `idle` or `ready`. |
| `data-nac-position` | The edge a drawer opens from. Defaults to `right` when absent. |
| `data-nac-role` | The role (section 1). REQUIRED. |
| `data-nac-scope` | The resolution scope an ancestor declares for the brownfield derivation. |
| `data-nac-severity` | The severity of a toast or feedback element. Defaults to `info` when absent. |
| `data-nac-shadow` | `closed` when the element's shadow root is closed (section 5). |
| `data-nac-skip-reason` | REQUIRED alongside `data-nac-validate="skip"`: why validation is skipped. |
| `data-nac-soft` | `true` on a modal that does not gate the surface beneath it. |
| `data-nac-start` | The start instant of a `timeline-item`. |
| `data-nac-state` | The element's current state (sections 1 and 6). Authored with its initial value, maintained by the runtime afterwards. |
| `data-nac-tab` | The tab slug a panel belongs to. |
| `data-nac-ts` | The timestamp of a feed item. |
| `data-nac-validate` | `skip` opts an element out of validation, and then `data-nac-skip-reason` is required. |
| `data-nac-value` | The value an element carries. `click()` caches it so the `nac:field:changed` that follows can be matched to the element clicked, even if the element detaches first. |
| `data-nac-verb` | Named in the plugin MutationObserver's attribute filter: a change to it re-reads the plugin root. |
| `data-nac-was-expanded` | Present on an accordion node that returns to `expanded` after an exclusive open closes the others. |
| `data-nac-x` | The x coordinate of a `chart-point`. |
| `data-nac-y` | The y coordinate of a `chart-point`. |

### 2.5.2 Attributes the runtime writes

Reserved. The runtime records these on the document; an author MUST
NOT write them, and no primitive reads them back.

| Attribute | What the runtime records with it |
|---|---|
| `data-nac-date` | The date a calendar cell stands for. |
| `data-nac-irreversible` | Set by the brownfield derivation on an action it judged irreversible. |
| `data-nac-parent` | The ancestor chain the brownfield derivation recorded for an element. |
| `data-nac-peek-pct` | The height a peeking drawer was opened to. |
| `data-nac-section-visited` | Set for 1500 ms after `go_to_section()` so host CSS can highlight a section even when scrolling is a no-op. |
| `data-nac-view` | The view a calendar is showing. |
| `data-nac-zoom` | The zoom a map marker was placed at. |

---

## 3. Verbs

A `data-nac-role="action"` element MAY carry `data-nac-action="<verb>"`
naming what it does. The verb is a free-form snake-case identifier
agreed between the host and the agent. Common verbs:

`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

`NAC.click_by_verb(plugin, verb)` resolves a verb to the unique
action under that plugin and clicks it. Multiple actions sharing
the same verb under one plugin is a manifest error (lint:
`duplicate_verb`).

---

## 4. Manifest

Every plugin MAY register a manifest via:

```js
NAC.register({
  plugin_slug: 'invoice',
  version:     '1.0.0',
  nac_version: '2.1',
  elements: [
    { id: 'invoice.save', role: 'action',
      actions: [{ verb: 'save', label_i18n: { es: 'Guardar', en: 'Save', ... } }],
      label_i18n: { es: 'Guardar factura', en: 'Save invoice', ... } },
    ...
  ],
  tabs: [
    { nac_id: 'tab.lines', label_i18n: { es: 'Lineas', en: 'Lines' } },
    ...
  ],
  fields: [
    { id: 'field.client_name', type: 'text', required: true,
      label_i18n: { es: 'Cliente', en: 'Customer' } },
    ...
  ],
  data_tables: [...]
});
```

The manifest is the agent-facing source of truth. An LLM
intermediary that decides "the user said 'guardar'" looks up the
plugin manifest, finds the verb `save`, and emits
`NAC.click_by_verb('invoice', 'save')`.

### 4.1 Required fields

- `plugin_slug` -- matches `data-nac-plugin` on the host element.
- `nac_version` -- the NAC3 version this manifest claims to comply
  with. Runtime rejects manifests claiming a version higher than
  itself.

### 4.2 Optional fields

- `elements[]` -- the catalogue of named widgets. Each entry MUST
  have `id` and `role`.
- `tabs[]` -- a separate top-level array for tabs. Equivalent to
  `elements[]` entries with `role:'tab'`. Both shapes valid.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- typed
  sub-collections; same semantics as `elements[]` filtered by
  role. Demos pick the shape that reads cleanest to humans.

#### `undrivable_until` -- a gated surface, declared (2.7.0)

An `elements[]` entry MAY carry `undrivable_until: '<nac_id>'`:
the id of the element that has to be operated before this one can
be. It is the honest declaration for a surface that is painted and
declared but lives behind a closed panel, a collapsed drawer or a
step that has not been reached yet.

```js
elements: [
  { id: 'chat.toggle', role: 'action', actions: [{ verb: 'open' }] },
  { id: 'chat.send',   role: 'action', actions: [{ verb: 'send' }],
    undrivable_until: 'chat.toggle' }
]
```

Three things follow, and none of them loosens anything:

- `NAC.click()` still **refuses** the element while it is hidden.
  It really is unreachable, and pretending otherwise is the silent
  damage this protocol exists to remove. What changes is the
  rejection: `NacError('hidden')` now carries `.gate` and a
  message naming the id to operate first, and
  `nac:command:rejected` carries the same in `detail.gate`.
- `NAC.validate_global({probe: true})` stops reporting it as
  `nac_id_declared_not_reachable` and reports it in the `gated`
  bucket as `nac_id_undrivable_until_gate` (severity `info`),
  which is not a finding (section 10.1).
- the declaration is **checked**. If `undrivable_until` names an id
  that is not a usable way in -- no manifest declares it, it is not
  mounted, it is on two nodes so `find()` picks by document order, or
  it is itself unreachable -- the validator reports
  `nac_id_undrivable_gate_unusable` at severity **error**, with
  `gate_problem` saying which of the four it is. That is a harder
  finding than the warn it replaced. A promised way in that does not
  open is worse than no promise, because an agent will wait for it.

Absent the field nothing changes, so every manifest published before
2.7.0 keeps the behaviour it had. The field was added because this
project's own landing page had no way to express it: the probe
reported seven correct and useless findings for a chat panel that is
closed on purpose, and the only alternatives were to stop declaring
the surface -- worse for the agent -- or to stop painting it until
opened, which is a rewrite of a published widget (audit N-39).

### 4.3 i18n

Every `label_i18n` MUST cover all 10 NAC3 locales:

```
es, en, pt, fr, ja, zh, hi, ar, de, it
```

`i18n_strict: 'permissive'` on `NAC.autoRegister.watch()` allows
partial coverage during brownfield migration; production manifests
should ship 10 locales.

**The fallback chain, when coverage is partial (normative since
2.7.0).** A manifest that covers the 10 locales never reaches this
rule; one that does not, does. Asked for a label in a locale the map
does not carry, the runtime answers in this order: **the requested
locale, then `es`, then `en`, then the first locale the map
carries**, and only then the key itself. The order is not alphabetical
and not English-first: it is the order the reference runtime has
resolved since 2.0, written down here because for two years it was
only in the code, and an undocumented resolution order is a coin flip
an adopter discovers in production (decision D-14). It does not
contradict section 4.3.2: that section is about the language of THIS
DOCUMENT, not about which string a host's own catalogue serves.

#### 4.3.1 What the ten locales are a requirement ON

The requirement above is a requirement on the **adopter's manifest** --
the `label_i18n` map an agent reads to name an element in the user's
language. It is NOT a requirement on the language of this document, and
nothing in NAC3 obliges an implementation to publish its own
documentation in ten languages.

#### 4.3.2 Normative language of this specification

The normative text of NAC3 is the **English** one: `SPEC.md` at the root
of the specification repository, rendered at
`https://yujin.app/nac-spec/SPEC.html`.

The specification is also published as machine translations under
`i18n/<locale>/SPEC.md`. Those translations are **non-normative**. Each
one declares, in a banner a reader sees and in machine-readable
frontmatter, which English revision it translates and how much of it it
covers; the banner is required, and a published translation that
carries no banner is a defect of the publication, not a translation.
Where a translation and the English text disagree, the English text
governs, and a conformance claim is a claim against the English text.

A translation that is behind the English **never blocks the publication
of the English**. The normative text ships when it is ready; a stale
translation is reported, per unit, and the release goes out. Nine
machine artefacts do not hold a veto over the document they translate.
Through 2.5.1 the nine covered 34 of the 83 sections and nothing said
so; they are produced from a per-locale store now, and the procedure is
`docs/TRANSLATION_PASS.md`.

---

## 5. Public API

### 5.1 Imperative

```ts
NAC.click(nac_id: string, opts?: ClickOpts): Promise<{ok: true}>
NAC.click_by_verb(plugin: string|null, verb: string, opts?): Promise<...>
NAC.fill(nac_id: string, value: string|number|boolean): Promise<...>
NAC.select(nac_id: string, value: string): Promise<...>
NAC.tab(plugin: string, tab_key: string): Promise<...>
NAC.tab_by_label(plugin: string|null, label: string): Promise<...>
NAC.go_to_section(nac_id: string): Promise<...>
NAC.drag_drop(source_id, target_id, opts?: {to_index?: number}): Promise<...>
NAC.set_mode(mode: 'modal'|'maximized'|'new_tab'|'new_window'): void
NAC.screenshot(): Promise<string>  // data URL
NAC.bindAction(el, handler, {plugin, action_id}): () => void  // v2.2
```

### 5.1.1 Conformance helper (v2.2)

`NAC.bindAction(el, handler, ctx)` is the spec-conformant way to
wire a click handler. It emits `nac:action:succeeded` (or
`:failed`) automatically after the handler runs (sync, throw, or
Promise). Returns an unbinder. Use this instead of raw
`addEventListener('click', ...)` whenever the host supports it;
brownfield code can still emit the event manually as before.

### 5.1.3 Field editor (v2.3)

`NAC.edit_field(nac_id)` opens a modal that lets a user (or an
agent on their behalf) edit any text field with Word-style tools:

```ts
NAC.edit_field(nac_id: string): Promise<{ok:true}>
```

The modal registers under `plugin_slug='nac_editor'` with these
NAC3-callable verbs:

| Verb | Effect |
|------|--------|
| `select_word` | select the word at the caret |
| `select_sentence` | select the sentence at the caret |
| `select_all` | ctrl-A within the editor |
| `replace` | replace selection with given text |
| `delete_selection` | remove current selection |
| `ai_correct_syntax` | POST current value to the LLM intermediary with system prompt "fix grammar + spelling, return only fixed text"; replace value with response |
| `save` | write back to source field, dispatch input + change events, close |
| `cancel` | discard, close |

Esc closes (cancel). Ctrl/Cmd+Enter saves. Click on overlay
backdrop cancels.

Spec sec 13 will formalise the contract in v2.3; the v2.2 runtime
ships a working reference impl so adopters can wire it today.
Available on any field via:

```js
NAC.edit_field('invoice.client_name');
// or by intermediary:
NAC.click_by_verb('myplugin', 'edit_field', { nac_id: 'invoice.client_name' });
```

### 5.1.4 Action payload + invoke (v2.3)

NAC v2.2 actions are click-and-go: an agent triggers `NAC.click(id)`
or `NAC.click_by_verb(plugin, verb)` and the host runs whatever it
does. This works for verb-and-state actions (`save`, `cancel`,
`submit`, `delete`) but collapses when an action needs **data**
from the agent -- `utter(text)`, `search(query)`,
`send_message(body)`, `upload(file)`, `schedule(date)`,
`translate(text, target_lang)`. The host has no way to receive
the agent's payload via a synthetic click.

v2.3 closes this gap. The contract is additive: click-style
verbs continue to work unchanged.

```ts
NAC.invoke(action_id: string, payload: object, opts?: { timeout?: number })
  : Promise<{ok: true, request_id: string, ack: object|null}>

NAC.utter(action_id: string,
          opts: { text: string, lang?: string, voice?: string, metadata?: object })
  : Promise<{ok: true, request_id: string, ack: object|null}>
```

`NAC.invoke` dispatches a `nac:action:requested` `CustomEvent`
on the host element (bubbles to document) with:

```ts
detail: {
  action_id:  string,    // canonical nac_id of the host element
  verb:       string,    // payload.verb || el's data-nac-action
  payload:    object,    // arbitrary, action-specific
  plugin:     string|null,
  request_id: string,    // correlation token assigned by the runtime
  ts:         number,    // Date.now()
}
```

The host listens for `nac:action:requested`, processes the
payload, and emits `nac:action:succeeded` (or `nac:action:failed`)
with the same `request_id` in the detail. The runtime correlates
by `request_id` and resolves the agent's Promise.

Default timeout is **30 seconds** (vs 5 s for click). Override
with `opts.timeout`. On timeout, the Promise rejects with
`NacError('timeout', ...)`. As with click, a timeout means real
failure: callers MUST treat it as such unless they have side-
effect proof via another channel.

`NAC.utter(id, opts)` is the ergonomic shortcut for the most
common payload-bearing verb. It is equivalent to:

```js
NAC.invoke(id, { verb: 'utter', text: opts.text, lang: opts.lang });
```

#### Manifest declaration

A payload-bearing action declares its payload schema in the
manifest entry for traceability and tooling:

```js
NAC.register({
  plugin_slug: 'atlas_pro_ad',
  version:     '2.1.0',
  nac_version: '2.3',
  elements: [
    { id: 'atlas_pro_ad.mic', role: 'action',
      actions: [
        { verb: 'listen' },
        { verb: 'utter',
          payload_schema: {
            text: { type: 'string', required: true, max: 4000 },
            lang: { type: 'string',
                    enum: ['en','es','pt','fr','it','de','ja','zh','hi','ar'] }
          },
          label_i18n: { es:'Decir', en:'Utter', /* ... 10 locales */ } }
      ],
      label_i18n: { /* ... */ } }
  ]
});
```

`payload_schema` is **informational as of v2.5**, and the
reference runtime does not read it at all: the field is accepted
in a manifest, carried in `NAC.manifest()`, and never validated
against. `NAC.STRICT_VALIDATION` -- whose default did flip to
`true` in 2.3.0 -- covers manifest/DOM role findings only;
it has never covered payloads. So an agent MUST NOT assume a
payload was checked because a schema was declared: today the only
validation that happens is the one the agent does before sending.

Schemas are intentionally simple (a JSON-Schema-shaped subset) so
that a runtime can validate without shipping a full JSON-Schema
validator, and that remains the design intent for enforcement.

An earlier revision of this section promised, for the 2.4
release, to formalise the schema grammar and make enforcement
the default. **That did not happen in 2.4 and has not happened
through 2.5.** The sentence is removed rather than re-dated: a
promise with a version number attached, left standing past that
version, reads to an agent as a capability it can expect.
**As of 2.7.0 the question is closed, not open**: `payload_schema`
stays informational, enforcement is not part of the protocol, and
the row in section 13 records the decision and its reasons. An agent
reads the field as DOCUMENTATION of what a host expects, never as a
guarantee that anything checked it.

#### Disabled-state semantics (v2.3 hotfix from alpha.2)

`NAC.invoke` does NOT reject when the target element has
`disabled` or `aria-disabled='true'` set. The `disabled` HTML
attribute is a UX click guard; `invoke` is a logical
payload-bearing request, not a synthetic click. Hosts that need
to refuse an invoke based on UI state MUST do it in their
`nac:action:requested` listener and emit `nac:action:failed`
with a meaningful error code.

`NAC.click`, by contrast, STILL rejects on disabled elements
(click semantics preserved). Test coverage:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

#### Conformance: hosts that support invoke MUST

1. Declare `actions[].payload_schema` in the manifest entry.
2. Listen for `nac:action:requested` (or use a generic listener
   that filters by `detail.action_id` + `detail.verb`).
3. Emit `nac:action:succeeded` -- with `detail.request_id`
   echoed back -- after processing, or `nac:action:failed`
   (with `detail.error` code) on failure.
4. NEVER emit a `:succeeded` event with a `request_id` they did
   not receive (prevents cross-talk between concurrent invocations).

Hosts that do NOT support invoke continue to operate normally
under `NAC.click()` and `NAC.click_by_verb()`. Agents that call
`NAC.invoke()` against a host without an `actions[].payload_schema`
entry will still receive a `request_id` but the runtime cannot
guarantee delivery; the timeout fires after 30 s.

#### Why this matters

The full agentic surface stops being "list of buttons" and
becomes "list of buttons + structured inputs". A voice ad becomes
NAC.invoke-able. A search bar becomes NAC.invoke-able. A
file upload becomes NAC.invoke-able. Same protocol, same
provenance, same ack semantics.

The first reference adopter is **Atlas Pro** -- its
`atlas_pro_ad.mic` element declares both `listen` (click-only,
existing) and `utter` (payload-bearing) verbs. The same
`/parse` + `/tts` conversational loop drives in either case;
agents that have STT call `listen`, agents that have their own
language model call `utter`.

#### Forward modalities (anticipated, no spec change required)

`invoke` is intentionally modality-agnostic so future input
families plug in without breaking the contract:

| Modality | Verb (sketch)         | Payload (sketch)                                |
|----------|-----------------------|--------------------------------------------------|
| Text     | `utter`               | `{text, lang?}`                                  |
| Search   | `search`              | `{query, scope?, limit?}`                        |
| File     | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Image    | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Video    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Schedule | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Code     | `apply_diff`          | `{file_path, unified_diff}`                      |
| Voice    | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

Each modality follows the same `nac:action:requested` ->
`nac:action:succeeded` / `:failed` event protocol, the same
`request_id` correlation, the same timeout semantics. The
runtime stays small; the verb vocabulary grows by convention
between hosts and agents. Ergonomic shortcuts (`NAC.utter`,
`NAC.search`, `NAC.watch`, etc.) can be added later without
re-spec because each is a thin wrapper over `invoke`.

### 5.1.5 Shadow DOM resolution -- open roots (v2.3)

The runtime resolves `data-nac-id` references through open
shadow roots recursively. A page can mount Web Components
using `attachShadow({mode:'open'})`, place
`data-nac-*` attributes on elements inside the shadow tree,
and any NAC3 caller (`NAC.click`, `NAC.fill`, `NAC.invoke`,
etc.) resolves the target transparently.

#### Resolution algorithm

For a selector `S` (typically `[data-nac-id="..."]`) against a
root `R` (typically `document`):

1. `R.querySelector(S)` -> if non-null, return immediately.
2. For every descendant `el` of `R`:
   - If `el.shadowRoot` is non-null (i.e. open shadow root):
     recurse with `R := el.shadowRoot`, depth +1.
   - Else if `el.nac3` is an object exposing a `query` method,
     delegate (see sec 5.1.6).
3. The recursion is **depth-capped at 10 levels**. Targets
   deeper than 10 are unreachable; the caller receives
   `code='not_found'`. The cap exists to prevent pathological
   walks; in practice no production codebase nests more than
   3-4 shadow levels.
4. The walk is breadth-of-DOM-order: siblings before nested
   shadows. First match wins.

#### Event propagation

Events emitted by hosts inside shadow roots MUST set
`composed: true` for document-level listeners to receive them.
The NAC3 runtime emits all its own events with `composed:true`
already; host code that emits manual `nac:*` events is
responsible for the same. Without `composed:true` the event
stops at the shadow boundary and the runtime's correlation
machinery never sees it.

#### Author responsibility

The component author needs to:

1. Place `data-nac-id`, `data-nac-role`, `data-nac-action` on
   operable elements inside the shadow root.
2. Set `composed:true` on any custom event the host emits to
   signal a NAC3 contract (`nac:action:succeeded`,
   `nac:field:changed`, etc.).
3. Avoid `<slot>` for elements that need to be
   shadow-isolated -- slotted nodes live in light DOM and are
   resolved there instead.

No manifest hint or runtime opt-in is required for open shadow
roots; the resolution is automatic.

#### Reference implementation

The reference runtime exposes two internal helpers,
`_deepQuery(selector, root)` and
`_deepQueryAll(selector, root)`, that perform the walk. Public
helpers `NAC.click`, `NAC.fill`, `NAC.invoke`,
`NAC.describe`, etc. all go through the deep variants.

#### Demos and tests

- `example-v23-shadow-open.php` -- 1-, 2-, and 3-level nested
  open shadow demos.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- unit
  coverage including depth cap.

### 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3)

Closed shadow roots (`attachShadow({mode:'closed'})`) are
opaque from outside the component author's code -- a browser
security boundary, not a NAC3 decision. NAC3 cannot reach
inside unless the component author voluntarily exposes a
queriable surface via the contract below.

#### The `el.nac3` interface contract

A custom element MAY expose an interface object on its host
via a getter named `nac3`:

```ts
interface NAC3HostInterface {
  query(selector: string): Element | null;        // MANDATORY
  queryAll(selector: string): Element[];          // RECOMMENDED
  describe?(): Array<{                            // OPTIONAL
    id:    string;
    role:  string;
    action?: string;
    label?: string;
  }>;
}
```

Components opt in by implementing the getter. Components that
do NOT opt in remain inaccessible to NAC3 callers (their
internals stay private, as the browser intends).

#### Resolution semantics

During `_deepQuery(selector)`, for every visited element `el`
with `el.shadowRoot === null`:

1. If `typeof el.nac3 === 'object'` and `el.nac3.query` is a
   function, the runtime calls `el.nac3.query(selector)`:
   - Return value is an Element -> resolved.
   - Return value is `null` -> not a match in this shadow.
   - Return value is anything else -> emit
     `nac:shadow_protocol_violation` (once per host) and skip.
   - Throws -> emit `nac:shadow_blocked` (reason
     `'exposure_threw'`, once per host) and skip.
2. Else if `el.hasAttribute('data-nac-shadow') === true` and
   the attribute value is `'closed'` AND there is no `nac3`
   interface present, the runtime emits `nac:shadow_blocked`
   (reason `'not_exposed'`, once per host). Author opt-in to
   the "I am a deliberately closed component" debug signal.
3. Else: the element is treated as a normal light-DOM
   element with no shadow root.

#### Error event detail shapes

`nac:shadow_blocked` detail:

```ts
{
  host:   Element,     // the closed-shadow host
  reason: 'exposure_threw' | 'not_exposed',
  ts:     number       // Date.now()
}
```

`nac:shadow_protocol_violation` detail:

```ts
{
  host:           Element,
  message:        string,            // diagnostic message
  value_snapshot: string,            // truncated value preview
  ts:             number
}
```

Both events bubble (`bubbles: true`) and cross shadow
boundaries (`composed: true`). Dedup is per-host via a
WeakSet kept by the runtime; the same host emits each event
**at most once per page load**.

#### Why voluntary

The browser enforces closed-shadow opacity. Even if NAC3
defined a non-voluntary mechanism, the browser would prevent
it. Voluntary exposure puts the component author in full
control of what their public surface looks like for agents.

The cost is per-component opt-in; the benefit is that
NAC3-compliant agents work against design systems with closed
shadow components (Salesforce Lightning, some GitHub Primer
components, security-sensitive widgets) without per-component
adapter code.

#### Demos and tests

- `example-v23-shadow-closed.php` -- positive
  (`<todo-card-closed-exposed>`) and negative
  (`<todo-card-closed-blind>`) side-by-side with verdict
  panels + live event log.
- `runtime/test/v23-shadow.mjs` T4-T9 -- unit coverage
  for every error event family plus dedup semantics.
- `guides/SHADOW_DOM_CLOSED.md` -- authoring guide.

### 5.1.7 Auth-aware capabilities (v2.3)

NAC3 v2.3 lets the manifest declare per-action capability
requirements that gate `NAC.click` and `NAC.invoke` before
dispatch. The agent receives a fast rejection
(`code='capability_required'`) instead of a round-trip that
fails server-side.

#### Manifest declaration

A capability requirement attaches at the element level or at
the verb level. Verb-level wins if both are present.

```js
NAC.register({
  plugin_slug: 'fin',
  version:     '1.0.0',
  nac_version: '2.3',
  elements: [
    // Element-level (covers all verbs on this id).
    { id: 'fin.invoice.delete', role: 'action',
      requires_capability: 'finance.delete_invoice',
      actions: [{ verb: 'delete' }] },

    // Verb-level (more granular).
    { id: 'fin.invoice.edit', role: 'action',
      actions: [
        { verb: 'edit',
          requires_capability: 'finance.edit_invoice' },
        { verb: 'view',
          /* no capability -> always allowed */ }
      ] },

    // Array value: OR semantics.
    // ("at least one of these capabilities matches")
    { id: 'fin.invoice.approve', role: 'action',
      requires_capability: ['finance.approve',
                            'finance.admin'],
      actions: [{ verb: 'approve' }] }
  ]
});
```

For AND semantics ("user needs ALL of these caps"), declare
each via separate gated actions or compose at the host level
in the `nac:action:requested` listener.

#### Public API

```ts
NAC.setCapabilities(caps: string | string[] | null): void
NAC.grantCapability(cap: string): void
NAC.revokeCapability(cap: string): void
NAC.userCapabilities(): string[]
```

`setCapabilities` replaces the entire set (use for login /
session refresh). `grantCapability` / `revokeCapability` are
incremental. `userCapabilities` returns a snapshot array.
`setCapabilities(null)` clears the set.

Hosts call these whenever the user's role changes. The set
lives in the runtime; no manifest reload is required.

#### Gate semantics

Before dispatch, `NAC.click(id)` and `NAC.invoke(id, payload)`
look up the matching manifest entry (element + verb), read
`requires_capability`, and call `_hasCapability`:

- No requirement declared -> allow.
- Requirement declared, current set satisfies it -> allow.
- Requirement declared, current set does NOT satisfy -> reject
  with `NacError('capability_required', ...)` AND emit
  `nac:command:rejected` with `detail.reason='capability_required'`.

The gate runs AFTER `not_found` / `disabled` / `hidden` checks
on `click` so the most specific failure surfaces. On `invoke`,
the gate runs before the request event fires (the host never
sees an unauthorised attempt).

#### Why this matters

Without the gate, an agent calling `NAC.click('finance.delete')`
either succeeds (no auth gate at all -> security hole) or
fails server-side with a 403 several seconds later. With the
gate, the agent learns synchronously that it lacks the
capability and can react appropriately (request a different
flow, ask for elevation, surface the constraint to the user).

This complements -- it does not replace -- server-side
authorisation. Hosts MUST still enforce permissions on the
server. The client gate is a UX optimisation and an
intent-level signal, not a security boundary.

#### Demos and tests

- `runtime/test/v23-capabilities.mjs` -- 17 assertions
  covering set/get, grant/revoke, click gate, invoke gate,
  verb-level vs element-level resolution, OR semantics,
  null-clear, invalid-input rejection, regression for
  unguarded actions.

### 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3)

`NAC.STRICT_VALIDATION` (boolean). When `true`, `NAC.register()`
throws an `Error` with `code='strict_validation'` and a
`findings` array on any of:

- `manifest_role_unknown` -- entry's role outside the canonical set.
- `tab_id_manifest_role_drift` -- id matches `^tab\.` but role
  is not `'tab'`.
- `manifest_dom_role_mismatch` -- mounted DOM element's
  `data-nac-role` differs from manifest entry's role.

**Default value:**

- **v2.2.x:** `false` (warning-only). Adopters needed a migration
  window.
- **v2.3.x:** **`true`** (throwing). The migration window closed
  with the v2.2 line. Adopters with drift-laden manifests opt
  out by setting `NAC.STRICT_VALIDATION = false` BEFORE any
  `register()` call.
- **v3.0:** flag removed (strict is the only mode).

See `guides/MIGRATION_v2.2_to_v2.3.md` for the playbook to clean
up drift findings.

All async methods reject with `NacError` whose `code` is one of:

- `not_found` -- the named element/role/verb is not in the DOM.
- `invalid` -- argument shape is wrong.
- `disabled` -- element has `disabled` or `aria-disabled='true'`
  (`NAC.click` only; `NAC.invoke` no longer checks per v2.3
  hotfix, see sec 5.1.4).
- `hidden` -- element is offscreen / `aria-hidden='true'` /
  zero-dimension.
- `capability_required` -- manifest declared
  `requires_capability` and the current
  `NAC.userCapabilities()` set does not satisfy it (v2.3, see
  sec 5.1.7).
- `timeout` -- side effect dispatched but the conformance ack
  event did not arrive within 5 seconds (30 seconds for
  `invoke`). **A timeout means real failure**: the handler may
  have hung, the ack was never wired, a network race occurred.
  Callers MUST treat timeout as failure unless they have proof
  of side effect via another channel.

### 5.2 Introspection

Everything an agent can ASK without changing anything. All of it is
synchronous: it reads the document and the registry and reaches no
surface.

```ts
/* the document, as the protocol sees it */
NAC.describe():    { active: string|null, plugins: PluginSnap[] }
NAC.describe_v2(): { v2_scope_entries: [...], sitemap: ..., data_tables: [...] }
NAC.manifest(plugin_slug: string): Manifest|null

/* resolution: one element, or every element of a role */
NAC.find(nac_id: string, opts?: {plugin?: string}): ElementSnap|null
NAC.list(role?: string): ElementSnap[]

/* state an agent must be able to read rather than infer */
NAC.read_feedback(): Array<{ nac_id, state, message, error }>
NAC.snapshot_state(): { errors: [...], ... }

/* the role vocabulary, with the provenance of every word (v2.8, 1.4) */
NAC.roles(): { spec_version, canonical: string[], aliases: {...},
               registered: [...], click_events: {...},
               host_click_events: {...}, no_click_event: string[] }
NAC.canonical_role(role: string): string

/* the completion contract, for a canonical role that has none (v2.10, 1.4.1) */
NAC.declare_completion_event(role: string, events: string[]):
               { ok: true, role: string, events: string[], already: boolean }

/* conformance */
NAC.validate_global(opts?: {probe?: boolean}): GlobalReport   // named buckets, see 10.1
```

`find` is the one worth pointing at, because it is the resolver every
other verb is built on and it was published for seven minor versions
without this document naming it. `find(id)` answers *what is this id,
and is it there* -- without clicking it, without focusing it, without
touching the page. An agent that wants to check a precondition before
acting has needed exactly that from the start; until v2.8 it had to
read `js/nac.js` to learn the verb existed. Audit PND-129.

`list(role)` is its plural: every element the page declares with that
role, or every declared element when the argument is omitted. Both
return the same element shape the buckets of 10.1 use.

### 5.3 Data tables (since 2.1)

The data-table primitives are NOT part of the core runtime
(`js/nac.js` / `@nac3/runtime`'s `nac.mjs`). They ship in the
brownfield extensions module `js/nac-v2-extensions.js`
(published as `@nac3/runtime/extensions`), which attaches them
onto the same `window.NAC` object after it loads. Load the
extensions module after the core runtime to get the `dt_*`
surface:

```html
<script src="https://yujin.app/nac-spec/js/nac.js"></script>
<script src="https://yujin.app/nac-spec/js/nac-v2-extensions.js"></script>
```

```js
// or with the npm package:
import '@nac3/runtime';
import '@nac3/runtime/extensions';
```

The methods below are present only when the extensions module
is loaded; calling them on a core-only runtime is a no-op /
`undefined`.

```ts
NAC.registerDataTable(spec: DataTableSpec): string   // returns table_id
NAC.dt_add_row(table_id, values): {ok, row_id}
NAC.dt_remove_row(table_id, row_id): {ok}
NAC.dt_edit_cell(table_id, row_id, column, value): {ok} | {ok:false, error}
NAC.dt_set_cell(table_id, row, col, value): {ok} | {ok:false, error}
NAC.dt_select(table_id, target): {ok}
NAC.dt_commit(table_id): {ok, final_state} | {ok:false, errors:[...]}
NAC.dt_discard(table_id): {ok}
NAC.dt_state(table_id): TableState
NAC.dt_read_aggregate(table_id, agg_key, column): number|null
NAC.registerDataTableComputed(table_id, column, fn): void
```

A data table has a `subkind`:

- `collection` -- ordered rows with optional transactional commit.
  Used for invoice lines, cart items, log entries.
- `matrix` -- row x column grid where every cell carries a value.
  Used for permission matrices, schedule grids.
- `matrix-singletree` -- matrix where each row collapses into a
  tree (rare).

---

### 5.4 Strict resolution + disambiguation (v2.4)

NAC3 v2.4 makes id / verb / qualifier / label resolution
**strict**. The verbs that resolve a request to a single DOM
element -- `click_by_verb`, `tab` (single-arg form), and
`tab_by_label` -- no longer guess. When a request resolves to
zero candidates or to more than one, the runtime throws a
`NacError` carrying the candidate list AND emits a
`nac:disambiguation_requested` event, instead of silently
dispatching to the first near-match.

This is the **zero-silent-damage** invariant. It exists for
assistive-software and agent callers, where a silent dispatch to
the wrong element with no recovery path is a safety blocker. The
pre-2.4 lenient behaviour -- a substring `indexOf` fallback that
resolved to the first near-match -- is removed.

> Backward compatibility: v2.4 is a *behaviour-of-contract*
> change. Code paths that already supplied unambiguous arguments
> keep working unchanged. Code paths that depended on the lenient
> `indexOf` fallback to resolve to the first near-match will now
> throw -- by design.

#### 5.4.1 Strict qualifier matching (`click_by_verb`)

`click_by_verb(plugin, verb, opts?)` selects among DOM nodes that
share `data-nac-action="<verb>"`. When `opts.qualifier` (a string)
is supplied, an element matches **only** if its `data-nac-id`
satisfies:

```js
id === qualifier || id.endsWith('__' + qualifier)
```

That is: exact id equality, or an anchored suffix after a `__`
separator. There is **no substring fallback**. A qualifier that
is a mere substring of an id (not equal, not an anchored
`__suffix`) does NOT match.

- 0 matches -> throw `NacError('no_matching_instance', ...)`.
- exactly 1 match -> resolves and clicks.
- >1 matches -> throw `NacError('ambiguous_qualifier', ...)`.

`opts.qualifier_ordinal` (a number) selects positionally across
all DOM elements sharing the verb, bypassing qualifier matching.

#### 5.4.2 Strict id resolution (`tab`)

`tab(plugin, id)` single-arg form: an exact `data-nac-id` match
in the DOM wins. Otherwise the runtime looks for instances whose
id starts with `id + "__"`:

- 0 qualified instances and no exact id -> `no_matching_instance`.
- exactly 1 -> resolves.
- >1 -> `ambiguous_tab` (pass the full qualified id).

#### 5.4.3 Strict label resolution (`tab_by_label`)

`tab_by_label(plugin, label)` resolves a human label to a tab,
trying, in order: exact manifest-label match, fuzzy/substring
manifest match, exact DOM-text match, fuzzy DOM-text match. If
any tier yields more than one match it throws
`NacError('ambiguous_label', ...)`; if no tier matches it throws
`NacError('not_found', ...)`. The emitted event's `reason` field
records which tier was ambiguous (`ambiguous_label_exact`,
`ambiguous_label_fuzzy`, `ambiguous_label_exact_dom`,
`ambiguous_label_fuzzy_dom`, or `no_matching_label`).

#### 5.4.4 Error codes

| `err.code` | Thrown by | Meaning |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualifier), `tab` | zero elements match the qualifier / id |
| `ambiguous_qualifier`  | `click_by_verb` | >1 element matches the qualifier |
| `ambiguous_tab`        | `tab`           | >1 qualified `id__` instance matches |
| `ambiguous_label`      | `tab_by_label`  | >1 tab matches the label (any tier) |
| `not_found`            | `tab_by_label`  | no tab matches the label at all |

#### 5.4.5 The `err.candidates` shape

Every disambiguation error carries a `candidates` array. Each
candidate is exactly:

```ts
{ nac_id: string, label: string }
```

`nac_id` is the element's `data-nac-id`. `label` is resolved by
preferring `aria-label`, then trimmed `textContent` (sliced to
120 chars), then falling back to the `data-nac-id`. The list is
DOM-validated -- it names the real elements the caller can pick
from. `NacError` merges `candidates` onto the thrown `Error`, so
`err.code`, `err.message`, and `err.candidates` are all
populated.

#### 5.4.6 The `nac:disambiguation_requested` event

Whenever a strict-resolution call fails (no match OR too many
matches), the runtime dispatches a `nac:disambiguation_requested`
`CustomEvent` on `document` *in addition to* throwing. Emission
is best-effort: if dispatch fails the runtime still throws.

```ts
document.addEventListener('nac:disambiguation_requested', (e) => {
  e.detail; /* {
    method:     'click_by_verb' | 'tab' | 'tab_by_label',
    plugin:     string | null,
    query:      { verb?, qualifier?, label?, id? },
    reason:     string,   // finer-grained than err.code (see 5.4.3)
    candidates: Array<{ nac_id: string, label: string }>,
  } */
});
```

#### 5.4.7 How a caller disambiguates

Given the candidate list (from `err.candidates` or
`event.detail.candidates`), the caller picks one and re-dispatches
by any of:

1. **Full `nac_id`** -- `NAC.click(candidate.nac_id)`. This is the
   canonical recovery path: the candidate already carries the
   exact id.
2. **Anchored `__suffix`** -- pass the instance's exact suffix as
   the qualifier to `click_by_verb`.
3. **`opts.qualifier_ordinal`** -- positional selection across the
   elements sharing the verb (DOM order).

The worked reference is `example-v24-disambiguation.php`; the
contract is covered by `runtime/test/stage2-disambiguation.mjs`
and `runtime/test/stage7-strict-resolution.mjs`.

---

## 6. Events

Every action emits a deterministic completion event. The runtime's
`NAC.click()` polls for this event and resolves when it fires.

| Role | Success event | Failure event |
|------|---------------|---------------|
| `action` | `nac:action:succeeded` | `nac:action:failed` |
| `field` | `nac:field:changed` | -- |
| `option` | `nac:field:changed` | -- |
| `tab` | `nac:tab:activated` | -- |
| `breadcrumb-item` | `nac:breadcrumb:navigated` | -- |
| `accordion-toggle` | `nac:accordion:expanded` / `:collapsed` | -- |
| `step` | `nac:step:advanced` | -- |
| `pagination-item` | `nac:table:page_changed` | -- |
| `confirm-button` | `nac:confirm:resolved` / `:cancelled` | -- |
| `sort-control` | `nac:table:sort_changed` | -- |
| `filter-control` | `nac:table:filter_changed` | -- |

| `map-layer` | `nac:map:layer_toggled` | -- |
| `map-marker` | `nac:map:marker_selected` | -- |
| `chart-series` | `nac:chart:series_toggled` | -- |
| `calendar-event` | `nac:calendar:event_selected` | -- |
| `tree-node` | `nac:tree:selected` | -- |
| `carousel-slide` | `nac:carousel:slide_changed` | -- |
| `toast` | `nac:toast:dismissed` | -- |
| `banner` | `nac:banner:dismissed` | -- |
| `combobox` | `nac:field:changed` | -- |
| `listbox` | `nac:field:changed` | -- |
| `slider` | `nac:slider:value_changed` | -- |
| `richtext` | `nac:richtext:format_applied` | -- |
| `menu-item` | `nac:action:succeeded` | `nac:action:failed` |

The `menu-item` row is v2.10, and it answers with the `action`
contract for the same reason `button` does: a menu entry is an action
trigger, so the events it acknowledges with are the ones that already
existed and were already emitted.

The `tab` row above gained its failure event in v2.8:
`nac:tab:activation_failed` existed in the runtime from v2.2 and was
not in this table, so `NAC.click()` on a tab whose activation was
refused waited out its full timeout instead of rejecting at once.

**The fifty-three roles with no completion event of their own.** They are
listed because the absence is part of the contract, not an
oversight: `plugin`, `section`, `region`, `navigation`,
`data-table`, `confirm-dialog`, `draggable`, `drop-target`, `map`,
`chart`, `chart-point`, `calendar`, `tree`, `tree-children`,
`timeline`, `timeline-item`, `carousel`, `status`, `log`,
`toast-region`, `feedback`, `modal`, `drawer`, `bottom-sheet`, `tablist`,
`tabpanel`, `stepper`, `accordion-section`, `breadcrumb`,
`pagination-control`, `avatar`, `presence-indicator`, `skeleton`,
`empty-state`, `list`, `row`, `menu`, `label`, `value`, `paragraph`,
`canvas`, `heading`, `list-item`, `code`, `code-inline`, `note`,
`cell`, `column-header`, `form`, `badge`, `tooltip`, `progress` and
`image`.

Four of those are structural hosts, two are driven by
`NAC.drag_drop()` rather than by a click, and the rest are
read-only or are containers whose control carries the event. What
`NAC.click()` does with them has not changed: it clicks, and it
still listens for the `action` family, because a host is free to
make a region clickable and emit `nac:action:succeeded`. What
changed in v2.7 is that the timeout says which of the two happened
instead of blaming the widget, and what changed in v2.8 is that
the list above is complete -- before it, a click on any of the
thirty-three roles v2.8 added to it fell through to the `action`
family indistinguishably from a role nobody had thought about.

What changed in **v2.10** is that the absence is no longer a dead
end. Five of the roles above are clickable in any real application
-- `row`, `list-item`, `menu`, `chart-point`, `timeline-item` -- and
until v2.9 an agent clicking one of them paid the full timeout
before being told, correctly, that this protocol has no event for
it. The host knows which event its widget fires, so it can now say
so: `NAC.declare_completion_event(role, events)`, section 1.4.1.
Declaring an event **here** instead would have been worse -- an
event this document names and no runtime emits is what a
conformance run has to refuse. Seven of the roles in the list are
new in v2.10 and read-only (`cell`, `column-header`, `form`,
`badge`, `tooltip`, `progress`, `image`); the eighth role of that
release, `menu-item`, is in the families table above because it is
operated.


### 6.1 Event detail shape

Every event detail carries the canonical id field plus `plugin`:

```js
nac:action:succeeded {
  detail: { plugin: 'invoice', action_id: 'invoice.save', ... }
}
nac:tab:activated {
  detail: { plugin: 'invoice_edit_modal', tab_id: 'tab.lines', ... }
}
nac:field:changed {
  detail: { plugin: 'invoice', field_id: 'field.client_name',
            value: 'Acme Corp', ... }
}
```

### 6.2 Emitting from a host handler

A click handler MUST emit the corresponding success event after
its synchronous side effect:

```js
button.addEventListener('click', function (ev) {
  // ... do the work ...
  document.dispatchEvent(new CustomEvent('nac:action:succeeded', {
    detail: { plugin: 'invoice', action_id: 'invoice.save' }
  }));
});
```

If the work is asynchronous, emit after resolution. If the work
fails, emit `nac:action:failed` with `{detail: {plugin, action_id,
error: <message>}}`.

The v2.2 runtime will provide `NAC.bindAction(el, handler, ctx)`
that wraps `addEventListener` and emits automatically.

### 6.3 Why not use the click event itself?

A DOM `click` event fires before the handler runs. NAC3's contract
needs to know when the **side effect completed**, not when the
click started. Hence the separate event family.

---

### 6.4 The complete event vocabulary (v2.8)

Through v2.7 this document named **16** events and the reference
runtime emitted **121**. The other 105 were signals the system
produced that no consumer could learn about by reading the
specification -- only by reading the implementation, which is the
one thing a protocol exists to make unnecessary.

The tables below are the whole vocabulary. They are normative in
the same sense as section 1: an event the reference runtime emits
and this section does not name is a defect, and
`scripts/check-event-vocabulary.mjs` refuses the build when that
happens -- in both directions, so a name retired from the code
cannot be left declared here either.

Three conventions, stated once because they recur:

- **A completion is not a state.** `nac:carousel:advanced` says a
  verb finished; `nac:carousel:slide_changed` says the view moved,
  and it fires on its own when autoplay runs. Only the first is
  something an agent can wait for.
- **Four pairs are duplicates, kept on purpose.** Each pair below
  marks one spelling **canonical** and keeps the other emitted,
  because both shipped and a listener may be bound to either.
  Section 12 promise 2 is why they are not deleted.
- **A two-segment name is not a family member.** It is about the
  runtime or the page rather than about one element, so it has no
  family to belong to.

**`action` -- the default contract**

The family every `action` and `button` answers with. `requested` and `dispatching` are the two halves of the call leaving; `succeeded` and `failed` are the effect landing. A host that emits `nac:action:confirmed` has resolved a confirmation gate (section 5.1.4).

| Event | What it means |
|-------|---------------|
| `nac:action:requested` | A verb was asked for. Emitted before any effect; this is where a host validates a payload. |
| `nac:action:dispatching` | The request passed validation and is on its way to the host handler. |
| `nac:action:succeeded` | The effect happened. The completion event of `action` and `button`. |
| `nac:action:failed` | The effect did not happen. Carries the reason. |
| `nac:action:confirmed` | A confirmation gate in front of an action was resolved affirmatively. |

**`command` -- what the runtime itself refused**

These do not come from a widget: the runtime emits them about its own verbs, so a silent miss can be heard instead of only thrown (v1.8).

| Event | What it means |
|-------|---------------|
| `nac:command_pending` | A verb was accepted and has not resolved yet. |
| `nac:command_done` | A verb resolved. |
| `nac:command_failed` | A verb rejected after reaching its target. |
| `nac:command_rejected` | A verb was refused before reaching a target (not found, hidden, disabled, gated). |
| `nac:command:failed` | The three-segment spelling of `nac:command_failed`, emitted alongside it since v1.8 for listeners that filter by family. |
| `nac:command:rejected` | The three-segment spelling of `nac:command_rejected`. |

**`field` and value controls**

One event for a value change, whatever the control. A `slider` has its own because the value is continuous and the host may coalesce.

| Event | What it means |
|-------|---------------|
| `nac:field:changed` | The value of a `field`, `option`, `combobox` or `listbox` changed. |
| `nac:slider:value_changed` | The value of a `slider` changed. |
| `nac:tags:added` | A tag was added to a multi-value field. |
| `nac:tags:removed` | A tag was removed from a multi-value field. |

**`richtext` -- editing that is not a value change**

Formatting is not typing: the document changed shape, not content. `format_applied` is the canonical completion of a `richtext` click; `formatted` is kept because it shipped first and a listener may be bound to it.

| Event | What it means |
|-------|---------------|
| `nac:richtext:format_applied` | A formatting operation completed. **Canonical.** |
| `nac:richtext:formatted` | Deprecated spelling of `format_applied`, still emitted. |
| `nac:richtext:link_inserted` | A link was inserted. |
| `nac:richtext:mention_picked` | A mention was chosen from the editor picker. This is an option resolution happening while typing (section 5.1.3). |

**`tab`, `step`, `accordion` and `section` -- progressive disclosure**

The three families whose control was declared and whose content was not until v2.8. `section:reached` is the only one that fires without anybody operating anything: it means a scroll brought a landmark into view.

| Event | What it means |
|-------|---------------|
| `nac:tab:activated` | A tab was activated. The completion event of `tab`. |
| `nac:tab:changed` | The active tab of a `tablist` changed, including when the host changed it on its own. |
| `nac:tab:activation_failed` | A tab refused activation. The failure event of `tab`. |
| `nac:step:advanced` | A wizard moved forward. |
| `nac:step:back` | A wizard moved backward. |
| `nac:step:completed` | The last step of a `stepper` was completed. |
| `nac:accordion:expanded` | An `accordion-section` opened. |
| `nac:accordion:collapsed` | An `accordion-section` closed. |
| `nac:section:expanded` | A collapsible `section` opened. |
| `nac:section:collapsed` | A collapsible `section` closed. |
| `nac:section:reached` | A `section` came into view. State, not a completion: nobody asked for it. |

**`table` and `dt` -- the data-table surface**

`nac:table:*` are the three completions a column header or pager produces. The eleven `nac:dt:*` are the editable-table surface of 2.1 and are about the *model*, not about a click: an agent that edits a cell has to be able to tell a validated edit from a committed one.

| Event | What it means |
|-------|---------------|
| `nac:table:sort_changed` | A column sort changed. The completion event of `sort-control`. |
| `nac:table:filter_changed` | A column filter changed. The completion event of `filter-control`. |
| `nac:table:page_changed` | The page of a paginated table changed. The completion event of `pagination-item`. |
| `nac:dt:registered` | A data table was registered with the runtime. |
| `nac:dt:unregistered` | A data table was removed. |
| `nac:dt:cell_edited` | A cell took a new value in the edit buffer. Not yet committed. |
| `nac:dt:validation_failed` | An edit was rejected by the table validator; the buffer still holds the old value. |
| `nac:dt:committed` | The edit buffer was written through. |
| `nac:dt:discarded` | The edit buffer was dropped without writing. |
| `nac:dt:row_added` | A row was added. |
| `nac:dt:row_removed` | A row was removed. |
| `nac:dt:selection_changed` | The selected rows changed. |
| `nac:dt:aggregate_changed` | A footer aggregate recomputed. |
| `nac:dt:matrix_cell_set` | A cell of a matrix-shaped table took a value. |

**`map` -- six events for a surface with no DOM inside**

`marker_selected` is the canonical completion of a click on a `map-marker`; `marker_clicked` is kept because it shipped first. `moved` and `zoom_changed` are state and arrive without anybody operating an element, which is why an agent must not treat two reads of a map as comparable (section 15.12).

| Event | What it means |
|-------|---------------|
| `nac:map:marker_selected` | A marker became the selection. **Canonical** completion of `map-marker`. |
| `nac:map:marker_clicked` | Deprecated spelling of `marker_selected`, still emitted. |
| `nac:map:layer_toggled` | A `map-layer` was turned on or off. Completion of `map-layer`. |
| `nac:map:focused` | The map centred on something it was asked to focus. |
| `nac:map:moved` | The viewport moved. State. |
| `nac:map:zoom_changed` | The zoom level changed. State. |

**`chart` -- reading, not pressing**

| Event | What it means |
|-------|---------------|
| `nac:chart:series_toggled` | A `chart-series` was shown or hidden. Completion of `chart-series`. |
| `nac:chart:filtered` | The chart data was filtered. |
| `nac:chart:data_loaded` | New data arrived. Every `chart-point` read before this event is stale. |

**`calendar`**

Same shape as the map: a duplicated pair, and one event that is about the whole view rather than about an element.

| Event | What it means |
|-------|---------------|
| `nac:calendar:event_selected` | A `calendar-event` became the selection. **Canonical** completion of `calendar-event`. |
| `nac:calendar:event_clicked` | Deprecated spelling of `event_selected`, still emitted. |
| `nac:calendar:date_selected` | A date was selected. |
| `nac:calendar:view_changed` | The calendar changed view (month / week / day). State of the `calendar`, not of an element. |

**`tree`**

`invalidated` is the one that is easy to get wrong: it is a cache invalidation, not a success. An agent that reads it as a completion believes something finished that never started.

| Event | What it means |
|-------|---------------|
| `nac:tree:selected` | A `tree-node` became the selection. Completion of `tree-node`. |
| `nac:tree:expanded` | A node opened; its `tree-children` is now operable. |
| `nac:tree:collapsed` | A node closed; its `tree-children` is in the DOM and not operable. |
| `nac:tree:invalidated` | The cached shape of the tree is no longer valid. **Not a completion.** |

**`timeline` -- the two events that stop an agent from reporting a page as the whole record**

| Event | What it means |
|-------|---------------|
| `nac:timeline:loaded` | The first page of a timeline arrived. |
| `nac:timeline:loaded_more` | A further page arrived. While this can still fire, the record is incomplete. |

**`carousel` -- the one family where the protocol talks about time**

`advanced` and `slide_changed` are not the same event with two names, and this is the distinction that makes the pair worth keeping: one is *the verb completed*, the other is *the state moved*, and the state moves on its own when autoplay is running.

| Event | What it means |
|-------|---------------|
| `nac:carousel:advanced` | A carousel advanced because it was asked to. The verb completed. |
| `nac:carousel:slide_changed` | The visible slide changed, including on its own. Completion of `carousel-slide`. |
| `nac:carousel:autoplay_paused` | Autoplay stopped. From here a read of the carousel stays true. |
| `nac:carousel:autoplay_resumed` | Autoplay started again. From here it does not. |

**`toast`, `banner` -- what the agent did not ask for**

`shown` is the canonical appearance; `fired` is kept because it shipped first and is emitted at call time rather than at paint time.

| Event | What it means |
|-------|---------------|
| `nac:toast:shown` | A `toast` appeared. **Canonical.** |
| `nac:toast:fired` | A toast was requested. Deprecated as the appearance signal, still emitted. |
| `nac:toast:dismissed` | A toast went away, by click or by timeout. Completion of `toast`. |
| `nac:banner:dismissed` | A `banner` was dismissed. Completion of `banner`. |

**`drawer`, `editor`, `plugin` -- containers opening and closing**

`nac:drawer:peek` is the only intermediate container state in the protocol: neither open nor closed. What is operable in that state is for the host to declare, with `undrivable_until` (section 19.1).

| Event | What it means |
|-------|---------------|
| `nac:drawer:opened` | A `drawer` opened. |
| `nac:drawer:closed` | A `drawer` closed. |
| `nac:drawer:peek` | A drawer is partially open. |
| `nac:editor:opened` | The field editor of section 5.1.3 opened. |
| `nac:editor:closed` | The field editor closed. |
| `nac:plugin:opened` | A plugin surface opened. |
| `nac:plugin:closed` | A plugin surface closed. |
| `nac:plugin:minimized` | A plugin surface was minimized. |
| `nac:plugin:maximized` | A plugin surface was maximized. |
| `nac:plugin:restored` | A plugin surface returned to its previous size. |
| `nac:plugin:reset` | A plugin surface was reset to its initial state. |
| `nac:plugin:invalidated` | A plugin surface declared its cached description stale. |
| `nac:plugin:invoked` | A section 15 primitive was invoked on a registered plugin. |
| `nac:plugin:read` | A section 15 `read` resolved. |
| `nac:plugin:event` | A section 15 `subscribe` delivered an event. |

The last three are composed at emit time (`'nac:plugin:' + kind`)
rather than written as literals, so a scan of the runtime's string
constants cannot see them. Nine names in this section are like that
-- these three plus the `nac:authority:*` family and
`nac:action:confirmed`. `scripts/check-event-vocabulary.mjs` does
not carry a list of them: it reads the kinds off the call sites of
the three emitters that compose them, so a new one cannot slip past
a mechanical gate by being dynamic.

**`confirm` -- the gate in front of a destructive action**

| Event | What it means |
|-------|---------------|
| `nac:confirm:requested` | A confirmation was asked for; a `confirm-dialog` is now the surface. |
| `nac:confirm:confirmed` | The affirmative branch was taken. |
| `nac:confirm:cancelled` | The negative branch was taken. Failure event of `confirm-button`. |
| `nac:confirm:resolved` | The gate closed, either way. Completion of `confirm-button`. |
| `nac:action:confirm:requested` | A confirmation gate opened in front of a named action (v1.9 family, four segments). |
| `nac:action:confirm:granted` | The gate was granted. |
| `nac:action:confirm:denied` | The gate was denied. |

**`drag` -- the four events of `NAC.drag_drop()`**

The verb has been documented since 1.6.2 and its events were not. All four are about the same gesture and only the last two are terminal.

| Event | What it means |
|-------|---------------|
| `nac:drag:started` | A `draggable` was picked up. |
| `nac:drag:over` | The pointer is over a `drop-target` that would accept the drop. |
| `nac:drag:dropped` | The drop happened. Terminal. |
| `nac:drag:cancelled` | The gesture ended with no drop. Terminal. |

**`list` -- the event of `NAC.reorder()`**

| Event | What it means |
|-------|---------------|
| `nac:list:reordered` | A `list` took a new order. Carries the index that was actually applied, which is not necessarily the one asked for (section 5.1). |

**Navigation and focus**

| Event | What it means |
|-------|---------------|
| `nac:breadcrumb:navigated` | A `breadcrumb-item` was followed. Completion of `breadcrumb-item`. |
| `nac:focus:moved` | The runtime moved focus (section 17). |
| `nac:state:changed` | A `data-nac-state` value changed on an addressable element. |
| `nac:mode:requested` | A host-defined mode change was asked for. |
| `nac:authority:requested` | An elevated-authority step was asked for (section 5.1.7). |
| `nac:authority:granted` | The scope was granted. A granted `high` satisfies `medium` and `low`; a granted `low` satisfies neither of the higher two. |
| `nac:authority:denied` | The scope was refused. |
| `nac:authority:revoked` | A previously granted scope was withdrawn. Idempotent: revoking what was never granted emits nothing. |
| `nac:authority:expired` | A granted scope reached its time limit. This one arrives without anybody doing anything, so an agent that cached a capability has to listen for it. |

**Lifecycle of the runtime itself**

Two-segment names, and that is deliberate: they are not about any element, so there is no family to put them in.

| Event | What it means |
|-------|---------------|
| `nac:installed` | The runtime installed on the page. |
| `nac:v2_installed` | The v2 extension module installed. |
| `nac:registered` | A manifest was registered. |
| `nac:locale_changed` | The active locale changed (section 4.3). |
| `nac:role_registered` | A host declared a page-scoped role with `NAC.register_role()` (section 1.4). From this event on, that role resolves. |
| `nac:completion_event_declared` | A host declared which event acknowledges a canonical role that has none, with `NAC.declare_completion_event()` (section 1.4.1). From this event on, `click()` on that role waits for the declared one. |
| `nac:source_changed` | The provenance source for synthetic actions changed (section 15.7). |
| `nac:fatal` | The runtime reached a state it will not continue from. |

**Resolution warnings -- the protocol telling on the page**

These are the ones a conformance run should be read against: each one is the runtime saying it could answer, and that the answer rested on something the page should fix.

| Event | What it means |
|-------|---------------|
| `nac:duplicate_warn` | Two elements carried the same `data-nac-id`; the first in document order was used. |
| `nac:depth_warn` | Resolution crossed more nesting levels than the protocol expects. |
| `nac:disambiguation_requested` | A name matched more than one element and the runtime refused to choose (section 5.4). |
| `nac:autoregister_orphan_warn` | An element was auto-registered because no manifest claimed it. |
| `nac:adopt_failed` | An element could not be adopted into a manifest. |
| `nac:autoregister_role_underivable` | No declared role could be derived for an element, so none was written (section 1). |
| `nac:i18n_skipped` | A label was not translated because its catalogue entry was missing (section 4.3). |
| `nac:virtual_resolver_slow` | A virtualised-surface resolver took longer than its budget (section 15.12). |

**Shadow DOM**

| Event | What it means |
|-------|---------------|
| `nac:shadow_blocked` | Resolution stopped at a closed shadow root that had not volunteered exposure (section 5.1.6). |
| `nac:shadow_depth_exceeded` | Shadow nesting went past the configured limit. |
| `nac:shadow_protocol_violation` | A shadow root exposed something the protocol does not allow. |

**Cross-frame**

Seven events for one question -- is the document in that frame speaking this protocol, and can its claims be trusted (section 7).

| Event | What it means |
|-------|---------------|
| `nac:iframe_describe_received` | A framed document answered a description request. |
| `nac:iframe_handshake_timeout` | A framed document did not answer in time. |
| `nac:iframe_version_mismatch` | A framed document runs a different protocol version. |
| `nac:iframe_untrusted` | A message arrived from an origin that is not on the trust list. |
| `nac:iframe_signature_missing` | A framed claim arrived unsigned where a signature is required. |
| `nac:iframe_signature_invalid` | A framed claim arrived with a signature that did not verify. |
| `nac:iframe_no_secret_at_nac3` | A signature could not be checked because no secret was registered. |

## 7. Provenance

### 7.1 isTrusted

`event.isTrusted` is `true` for user-initiated clicks (real mouse,
real keypress, screen reader activation) and `false` for
synthesised clicks (`element.click()`, dispatchEvent of a built
MouseEvent, automation).

NAC3 MUST surface this via `event.detail.is_trusted` in the
success event. Hosts that take security-sensitive actions
(payment, deletion) MAY require `is_trusted === true` and reject
synthetic clicks. The reference demo `example-v20-full.php`
includes a button pair (`v20_panel.istrusted_real` and
`v20_panel.istrusted_fake`) that demonstrates the distinction.

### 7.2 HMAC-signed manifests

A manifest MAY carry a `provenance` block:

```js
NAC.set_provenance_secret('your-tenant-secret');
NAC.register({
  plugin_slug: 'invoice',
  ...,
  provenance: {
    signed_at: '2026-05-09T10:00:00Z',
    signed_by: 'tenant-X',
    signature: '<HMAC-SHA256 of manifest body>'
  }
});
```

The runtime computes the expected HMAC over a stable
serialisation of the manifest (excluding the signature itself)
and rejects manifests whose signature does not match. Used by
multi-tenant deployments to prevent a tenant from spoofing
another tenant's manifest.

### 7.3 Threat model

See `SECURITY.md` for the full threat model. Short version:

- NAC3 does not authenticate the **user**. That is your auth
  layer's job.
- NAC3 authenticates the **manifest** (HMAC).
- NAC3 distinguishes real clicks from synthesised clicks
  (isTrusted) so a host can refuse the latter for sensitive verbs.
- NAC3 does not protect against a malicious agent running with
  user-level access. Such an agent can do anything the user can.

---

## 8. Conformance levels

A level is written **NAC3 Conformance Level 1**, **2** or **3**. The
name of a level is not the name of the protocol: a validator, a report
or a conformance claim MUST cite a level by the identifier
`nac3-conformance-level-<1|2|3>` published in `api/latest/levels.json`,
never by a display name. Section 8.1 records the names these levels
carried before 2.5.0.

A page is at **NAC3 Conformance Level 1** if:

- Every clickable widget that an agent should be able to operate
  carries `data-nac-id` and `data-nac-role`.
- Every `data-nac-role="action"` element fires
  `nac:action:succeeded` after its side effect -- **except when that
  side effect is a navigation that unloads the document**, where there
  is no "after": nothing is left to emit the event and nothing is left
  to hear it. Such an element MAY emit BEFORE navigating, which is what
  lets an agent await a confirmation, and a validator MUST report the
  ones that do not as navigating rather than as failing. (Through 2.6
  this bullet carried no exception, so a page whose actions are plain
  `<a href>` links could not reach level 1 at all -- 31 of the 39
  actions of this project's own landing page are such links. The
  reference validator already separated them and answered
  `unverified`; what was missing was the sentence. Audit N-38, closed
  in 2.7.0.)
- The page registers at least one plugin manifest via
  `NAC.register()`.
- `NAC.click(id)` works for every advertised id.

A page is at **NAC3 Conformance Level 2** if it also:

- Declares its surface EXPLICITLY in the manifest instead of leaving
  it to be inferred from the DOM, in either published shape:
  `elements[]` with a `role` on every entry, which is the canonical
  shape of section 4, or the legacy `tabs[]` / `fields[]` /
  `actions[]` arrays. (Through 2.6 this bullet named only the three
  legacy arrays, so a page written the way section 4 documents failed
  level 2 as worded -- including this project's own landing page,
  whose two manifests use `elements[]`. Audit N-37, closed in 2.7.0.)
- Provides `label_i18n` covering all 10 NAC3 locales for every
  user-facing label.
- Implements the v2.0 brownfield primitives: scope tree,
  ephemeral capture, autoRegister.watch.
- Passes `NAC.validate_global({probe: false})` with zero
  `error`-severity findings.

A page is at **NAC3 Conformance Level 3** if it also:

- Carries HMAC-signed manifests.
- Distinguishes `isTrusted` for security-sensitive verbs.
- Passes `NAC.validate_global({probe: true})` with zero
  findings.

The NPM package's CLI (`npx nac3 validate <url>`) reports
the highest level a page reaches. (The package ships `nac3` and
`nac` bins; both resolve to the same CLI.)

### 8.1 Historical level names (v2.5)

Before 2.5.0 the three levels were written `NAC-1`, `NAC-2` and
`NAC-3`. Those names are one dash away from the protocol name `NAC3`,
so "this page is NAC-3 conformant" could not be told apart from "this
page implements NAC3", and an agent asked to report a level had no
unambiguous string to report.

The old names stay readable as historical aliases:
`api/latest/levels.json` publishes each one as `legacy_display_name`
beside the level it belonged to, so a document written before 2.5.0
can still be mapped onto a level. They are NOT normative. New text,
validator output and conformance claims use the level number or the
published identifier.

---

## 9. Versioning

NAC3 follows semver:

- **Major** bump: breaking change to public API or wire formats.
  Adopters edit code.
- **Minor** bump: new features, backward-compatible. Old code
  keeps working.
- **Patch** bump: bug fixes, doc-only changes.

Deprecation policy: a feature marked `@deprecated` in version
`X.Y.0` is removed no earlier than `(X+1).0.0`. The release notes
document every removal explicitly.

The NPM package version mirrors the spec version:
`@nac3/runtime@X.Y.Z` implements NAC3 vX.Y, with Z patch
revisions on top of it. The example is written with placeholders
on purpose -- a concrete version in this sentence goes stale the
next release, and this document used to carry `2.1.3` long after
the package had moved on.

### 9.1 Prereleases and dist-tags

A version with a prerelease tail (`-alpha.N`, `-beta.N`,
`-rc.N`) is **not** a release of this specification. It exists so
a change can be exercised before it is promised.

- **`latest` only ever points at a stable version.** `npm install
  @nac3/runtime` without a tag MUST resolve to a version with no
  prerelease tail. An adopter who installs the default never gets
  a prerelease by accident.
- **Prereleases are published under their own dist-tag** (`alpha`,
  `beta`, `rc`). Opting in is explicit: `npm install
  @nac3/runtime@alpha`.
- **Nothing in a prerelease is a promise.** Any surface introduced
  in one may change or disappear before the stable release that
  carries it. The stability guarantees of section 10 and the
  finding-code guarantees of section 12 begin at the stable
  version.
- **Prereleases are never unpublished** and never retagged into
  `latest` retroactively. The record of what was published stays
  readable.

The authoritative version of the reference runtime is the
`NAC.version` constant in `js/nac.js`, and it is published as
data: `api/latest.json` carries a separate `stable` and
`prerelease` pointer (either may be `null`), and every published
artefact carries its own `channel` field. A consumer that
requires a stable contract reads one field and refuses, with no
version string to parse and no tag to trust.

---

## 10. Validators

### 10.1 Runtime: `NAC.validate_global()`

Walks the live DOM + the registered manifests and returns an
**object of named buckets** -- one bucket per condition, each one an
array of findings. Since 2.5.0 every finding of every bucket carries
`code` and `severity`, so a CI integration can gate on a code
without parsing a message:

```ts
{
  ok:         boolean,       // false when any error-severity finding exists
  has_errors: boolean,
  probed:     boolean,       // the echo of opts.probe (since 2.7.0)
  duplicates: [{ code: 'nac_id_duplicate_across_plugins',
                 severity: 'error', nac_id, plugins: string[] }],
  orphans:    [{ code: 'nac_id_orphan_in_dom',
                 severity: 'warn', nac_id, in_dom, in_manifest,
                 plugin_root }],
  unmounted:  [{ code: 'nac_id_declared_not_mounted',
                 severity: 'warn', nac_id, in_manifest, in_dom,
                 plugin }],
  ambiguous:  [{ code: 'nac_id_ambiguous_in_dom',
                 severity: 'error', nac_id, count, plugin, hint }],
  unreachable:
              [{ code: 'nac_id_declared_not_reachable',
                 severity: 'warn', nac_id, reason, plugin, hint },
               { code: 'nac_id_undrivable_gate_unusable',
                 severity: 'error', nac_id, reason, gate,
                 gate_problem, plugin, hint }],
  gated:      [{ code: 'nac_id_undrivable_until_gate',
                 severity: 'info', nac_id, reason, gate, plugin,
                 hint }],
  convention_violations:
              [{ code: 'nac_id_missing_plugin_prefix',
                 severity: 'warn', nac_id, plugin, hint }],
  plugin_instance_violations:
              [{ code: 'duplicate_plugin_no_instance_id',
                 severity: 'error', slug, instance_count, ... }],
  tolerated:  [{ kind, nac_id, until, original }],
  plugin_count: number,
  total_ids:    number,
  timestamp:    number
}
```

The codes, their severity and what to do about each are
published as data at `api/latest/findings.json`, under
`global_buckets`. Finding codes are stable across patch releases;
new codes only in minor bumps, and a code is never reused for a
different condition (section 12, promise 4). The last four arrived in
2.7.0 and are reported only when the validator is asked to probe.

**`gated` is not a findings bucket.** An element that declares what
opens it is keeping the contract, not breaking it, so `gated` is
excluded from `ok`, from `has_errors` and from the "zero findings"
threshold of conformance level 3 (section 8). It is reported because
an agent reading a validation report is exactly who needs to know
that an id it can see needs a panel opened first.

**The `probe` option (2.7.0).** `probe: false` is the default and is
the whole of what 2.5 did: compare the registered manifests against
the ids present in the DOM, which is a comparison of two lists.
`probe: true` also asks whether each declared element can be
OPERATED, and that question is what the two new buckets answer:
`ambiguous` -- the same id on more than one node, so `find()`
resolves it by document order and re-ordering the markup changes
what an agent does -- and `unreachable` -- mounted, but behind
`aria-hidden="true"`, behind `inert`, or not displayed, which is
exactly what `NAC.click()` refuses with `NacError('hidden')`.
Probing reads the DOM and the computed style; it clicks nothing and
mutates nothing. Through 2.6 the reference runtime declared this
function with NO parameters and ignored `probe` entirely, so the
level 3 check of section 8 was the level 2 check with a stricter
threshold rather than the deeper inspection the sentence implies
(audit N-35, closed in 2.7.0).

**Versions before 2.5.0 attached no code to these buckets**, and
this section described a flat array of findings that the reference
runtime never returned (audit N-14, N-34).

**Behaviour change in 2.5.0 (audit N-33).** Before 2.5.0 the
collector behind this validator read only the legacy manifest
groups (`actions`, `fields`, `tabs`, `kpis`, `charts`, keyed by
`nac_id`) and never the canonical `elements: [{ id }]` shape of
section 4. Against a manifest written the documented way it
therefore reported `total_ids: 0`, listed every declared element as
an orphan, could not report a duplicate, an unmounted id or a
convention violation at all, and still answered `ok: true`. Both
shapes are read from 2.5.0 on. A host that gated CI on `has_errors`
may see its first failure after upgrading: that is a true positive
that was always there, not a new rule.

### 10.2 CLI: `npx nac3 validate <target>`

Wraps `validate_global` plus a static lint of HTML/manifest
coherence. Exit codes:

- `0` -- no findings of severity >= configured threshold.
- `1` -- findings.
- `2` -- the target itself failed to load.

Useful in CI: `npx nac3 validate ./dist/index.html
--severity=error`. The package exposes the CLI under two bin
names, `nac3` and `nac`; use whichever does not collide with
another tool on your PATH.

---

## 11. The system around NAC3

NAC3 is a contract layer. To turn a page that conforms to NAC3 into a
voice-driven app, you also need:

1. **A speech-to-text source** (browser SpeechRecognition,
   Whisper API, etc).
2. **An LLM intermediary** that takes user text + the page's
   `NAC.describe()` snapshot + an i18n hint and emits structured
   actions: `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id:
   'Y', value: 'Z'}]`. See `guides/LLM_WIRING.md`.
3. **A chat client** that holds the conversation and dispatches
   the actions. The reference is `js/nac-chat-client.js`.
4. **A text-to-speech sink** for spoken replies (browser
   SpeechSynthesis, ElevenLabs, etc).

NAC3 standardises only step 2's input/output shape (the
`NAC.describe()` snapshot + the action shape). Steps 1, 3, 4 are
outside the spec; you compose what you like.

### 11.1 A screenless assistant routes through the intermediary (v2.7)

A caller with no screen -- a web IVR, an assistant embedded in a device,
a voice runner with no page open -- uses the same four pieces. Exactly
two things change, and neither is a new primitive:

1. **Step 2's input is the MANIFEST.** There is no page to snapshot, so
   the capability snapshot is `NAC.describePlugin(slug)` plus the
   declared state read through `NAC.read` -- not `NAC.describe()`.
   The labels, hints, params and units of 15.11 are what make that
   snapshot speakable, which is why they exist.
2. **The dispatcher uses `NAC.call` / `read` / `subscribe`** where a
   page would have used `click` / `fill` / `tab`. The verb changes;
   the contract does not.

Step 2's OUTPUT is unchanged: the same structured intent shape. Steps 1
and 4 -- the recogniser and the synthesiser -- stay outside this spec,
and this section does not bring them in.

The application on the other side has to be in the headless profile
(section 19) for the call to be auditable at all: with no document and
no event sink there is nobody to receive the provenance row, and 19.4
refuses rather than act unobserved.

Reference: `demos/v27-headless-voice/voice-broker.mjs`, whose header
names which of the four pieces a deployment replaces and which it
keeps. Owner decision D-26 (2026-11-25) wrote this door down; it
existed before, undocumented.

---

## 12. Stability guarantees

What this spec promises:

1. The set of canonical roles in section 1 will not shrink.
   New roles MAY be added in minor versions.
2. The event family in section 6 will not be renamed.
   New events MAY be added in minor versions.
3. The verbs of `NAC.click`, `NAC.fill`, etc. will not change
   shape in minor versions. New optional `opts` fields MAY appear.
4. The `validate_global` finding codes will not be reused for
   different conditions across minor versions. Since 2.5.0 every
   bucket of that validator carries a code, and all of them are
   published with their severity at `api/latest/findings.json`:
   compare two published versions and a reused code is visible
   without reading any source.

What this spec does NOT promise:

1. Precise wording of error messages (those are i18n catalog
   strings; localisations may shift).
2. The DOM strategy for finding elements (`querySelector` today;
   may move to a faster index later).
3. The internal manifest cache layout. Treat manifests as
   write-only from the host side, read-only from the agent side.

---

## 13. Open questions

These are tracked **here**, in this section. An earlier revision
titled this "Open questions (tracked separately)" and never said
where "separately" was; there was no other register. A question
that reaches a decision moves out of the table below and into the
section it affects. A question that becomes a concrete proposal
gets an RFC, and those are indexed at
[`rfcs/README.md`](rfcs/README.md), with the process in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

Every row carries the version where it was last assessed, so a
reader can tell a live question from an abandoned one. **No row
carries a target version**: a dated promise that passes its date
is worse than an undated one, which is the mistake section 5 used
to make about `payload_schema`.

| Question | State | Last assessed | Where it stands |
|----------|-------|---------------|-----------------|
| Should `data-nac-role="navigation"` ever resolve to a tab? | **DECIDED: no** | v2.5 | Decided in 2.2.0 and enforced since: a `tab.`-prefixed id with role `navigation` raises `tab_id_manifest_role_drift`, and with `STRICT_VALIDATION` (default `true` since 2.3.0) `NAC.register` throws. `tab_by_label` resolves tabs only from `m.tabs[]` and `elements[role=='tab']`. `navigation` is a landmark region, never a switchable panel. See sections 1 and 10. |
| Should `NAC.click()` accept relative ids (e.g. `'./save'`)? | **OPEN, not implemented** | v2.5 | The resolver matches `data-nac-id` exactly and scopes by plugin -- the active one, or `opts.plugin`. That scoping already covers the case the question was asking for (`NAC.click('save', {plugin:'invoice'})`), so the pressure for a relative syntax is low and nothing is in progress. Deciding it would mean adding a path grammar to section 2, where ids are declared opaque to the runtime. |
| Should manifests support inheritance / extension across plugins (one base manifest extended by a tenant)? | **OPEN, candidate for the next major** | v2.5 | Not implemented. **Not to be confused with section 15**, "plugin extension contract": that shipped in v2.5 and is a backend-routing mechanism (`registerPlugin` / `call` / `read` / `subscribe`), not manifest inheritance. The question here is about one manifest deriving from another, which touches the id-uniqueness rules of section 2 and is why it is held for a major. |
| Should `payload_schema` enforcement be formalised and turned on? | **DECIDED: no -- it stays informational** | v2.7.0 | Decided in 2.7.0 (D-15), after three releases of being open and undated. Three reasons, in order of weight. (1) An agent cannot tell a host that validates from one that does not, so a schema that is enforced by SOME runtimes is worse than one enforced by none: the agent must validate before sending either way, which is what section 5 already tells it to do. (2) Turning enforcement on would make every manifest in the field a candidate for rejection on upgrade -- the field was accepted and never checked since 2.3, so nobody's schema has ever had to be right. (3) The grammar is a JSON-Schema-shaped subset precisely so a runtime need not ship a validator; formalising it walks that back. A host that wants payload validation does it in its `nac:action:requested` listener, where it also has the application context the schema does not. |
| Should `validate_global()` findings carry a code from the published catalogue? | **DECIDED: yes, shipped in 2.5.0** | v2.5 | Every item of every bucket carries `code` + `severity`, so section 12 promise 4 now covers a real set instead of an empty one. The five codes are published under `global_buckets` in `api/latest/findings.json`, and the generator READS them off a fixture that provokes each bucket rather than writing them by hand -- the previous version wrote `code: null` for a bucket that had carried a code since 2.5.0 and published both claims in the same file. Building that fixture is also what found audit N-33: the validator could not see a manifest written in the canonical shape. See 10.1. |

---

## 13.5 Governance

NAC3 is currently stewarded by Yujin. The spec, the docs, and
the reference runtime are all published under Apache-2.0. (The
runtime was tagged MIT in the pre-2.5 dual-repo era; it was
harmonised to Apache-2.0 across every NAC3 artefact in the
2026-05-23 consolidation. See `LICENSE` and `runtime/LICENSE`.)
Yujin commits to moving NAC3 to a neutral foundation (W3C
community group, Linux Foundation, or equivalent industry body)
if and when adoption justifies neutral governance. Until then,
spec changes follow the RFC process documented in
`CONTRIBUTING.md`, with public comment period of at least 14
days for any change that affects the public API or wire
formats.

Adopters: the uniform Apache-2.0 licensing guarantees that the
spec and runtime survive any change in Yujin's corporate status.
You can fork either, run either, and ship either, today and
after we are gone. This document records the commitment so the
path to that survival is explicit, not implicit.

---

## 14. Reference implementation

The canonical implementation is the reference runtime distributed
as the NPM package `@nac3/runtime`. The normative version source
is the runtime's own `NAC.version` constant, published as data at
`api/latest.json` (see section 9.1). This section deliberately
does not restate a version number: it carried `2.5.0-alpha.5`
while the package had already moved, which is the same class of
defect as the stale examples removed from sections 5 and 9. It
ships:

- `js/nac.js` -- the core runtime: the public imperative +
  introspection API of section 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Published as the
  package's `main`/`module`/`browser` entry (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- the brownfield + data-table
  primitives that attach onto the same `window.NAC` after the
  core loads: scope tree, autoRegister, capture ephemeral, HMAC,
  isTrusted attestation, i18n catalog (`t`/`locale`), and the
  entire `registerDataTable` / `dt_*` data-table family
  (section 5.3). Published as `@nac3/runtime/extensions`
  (`dist/nac-v2-extensions.mjs`). The core runtime does NOT carry
  the `dt_*` surface; load this module to get it.
- `js/nac-chat-client.js` -- a reference chat client that wires
  voice + LLM + dispatcher. Published as `@nac3/runtime/chat-client`.

The package also exposes a CLI under the bin names `nac3` and
`nac` (`dist/cli.js`, section 10.2).

Other implementations are welcome (Python for native automation
runners, Rust for embedded agents, etc). The spec, not the JS
code, is the authority.

---

## 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7)

Sections 1-14 assume the agent-relevant surface is **DOM**. Every
addressable element has a `data-nac-id` attribute, every verb fires
through `el.click()`, every state read comes from
`el.getAttribute(...)`. This works for apps whose chrome AND
content live in DOM nodes.

It does not work for apps where part of the surface is **canvas**
(LibreOffice / Collabora Online, Figma, Excalidraw, Miro, every
custom WebGL editor). The chrome may still be DOM (toolbars,
dialogs), but commands often need to flow through the app's own
public API (postMessage, plugin SDK, script bridge), and state may
not be readable from the DOM at all.

v2.5 adds a small set of primitives that let a NAC3 plugin declare
its own routing contract to such surfaces. The runtime stays
agnostic of any specific app -- it learns how to talk to one only
by reading the plugin's manifest.

v2.6 adds no new way to REACH an app: the backends of 15.4 already
cover the ones that exist. What it adds is the half that was missing
for a plugin to live in a repository of its own -- how an agent FINDS
a plugin it did not register (15.10) and UNDERSTANDS what its verbs
take (15.11), one real event source that is not postMessage
(`emitter-listen`, 15.4), the two reaches `sdk-call` lacked (an API
object outside `window`, and positional arguments), a fail-closed rule
for an observer with nothing to observe, and a declared code space for
a plugin's own errors (15.9). A manifest written against v2.5 needs no
changes.

v2.7 adds no primitive either, and no manifest field. What it adds is
15.12: WHICH surface enters by which of the three doors, and why --
so an adopter arriving with a virtualised grid, a map, a media player,
an embedded PDF or a 3D scene finds their own case named instead of
inferring it from silence. Nothing a v2.5 or v2.6 manifest does
changes.

### 15.1 Why a new primitive set

DOM-only `NAC.click(id)` cannot:

- Send a `Send_UNO_Command` postMessage to a sandboxed Collabora
  iframe.
- Call `figma.currentPage.selection = [...]` inside the Figma
  plugin sandbox.
- Invoke `excalidrawAPI.setElements(...)` on a React ref.
- Read whether Bold is active on the current Collabora selection
  (the toolbar reflects it; the canvas hides it).

The fix is **not** to extend `NAC.click` with backend-detection
heuristics. The fix is to add an explicit, agnostic verb that
takes a plugin slug and a verb path, and lets the plugin's
manifest declare how that verb is routed.

### 15.2 The primitives

```ts
NAC.registerPlugin(slug: string, manifest: PluginManifest): void
NAC.call(plugin: string, verb_path: string, args?: object): Promise<any>
NAC.read(plugin: string, state_path: string): Promise<any>
NAC.subscribe(plugin: string, event_path: string,
              cb: (data: any) => void): SubscriptionHandle
NAC.unsubscribe(handle: SubscriptionHandle): void

/* v2.6 -- discovery (sec 15.10) */
NAC.plugins(): PluginDescriptor[]
NAC.describePlugin(slug: string): PluginDescriptor

/* v2.6 -- API handles for objects that never land on `window` (15.4) */
NAC.registerApiHandle(name: string, obj: object): void
NAC.unregisterApiHandle(name: string): boolean
NAC.apiHandles(): string[]

/* v2.7 -- the headless profile (sec 19) */
NAC.profile(slug: string): PluginProfile
NAC.setEventSink(fn: ((row: ProvenanceRow) => void) | null): typeof fn
NAC.eventSink(): ((row: ProvenanceRow) => void) | null
NAC.provenanceStatus(): ProvenanceStatus
```

- `registerPlugin(slug, manifest)` registers a v2.5 plugin. A given
  `slug` MAY appear in both the DOM manifest registry (section 5)
  and the v2.5 extension registry; the two coexist. v2.5 calls
  resolve only through the v2.5 registry.
- `call` invokes a declared verb. Routing is chosen by the
  manifest, not by the agent. Resolves with whatever the backend
  returned (often `undefined` / `{ok: true}`); rejects with
  `NacError` if the verb is unknown, the backend fails, or the
  response shape is invalid.
- `read` returns a declared state value. The runtime walks the
  state's fallback chain in declared order and returns the first
  source that resolves; rejects only when every source in the
  chain failed.
- `subscribe` attaches a listener to a declared event. Returns a
  handle that the caller passes to `unsubscribe` to clean up.
  Events MAY be backed by a real upstream event source or
  synthesised via polling / MutationObserver -- the manifest
  declares which.

- `plugins()` returns a descriptor for every registered v2.5 plugin,
  ordered by slug; `describePlugin(slug)` returns one. Both are
  read-only: the descriptor is a COPY, so a caller cannot reach the
  live registry through it (sec 15.10).
- `registerApiHandle(name, obj)` publishes an API object under a name
  a manifest can reference with `handle`. The object itself never
  enters the manifest -- manifests stay pure JSON.

- `profile(slug)` answers whether a registered plugin needs a document
  at all, MEASURED from its bindings and not from what it claimed
  (sec 19.1). `setEventSink(fn)` installs the one bus that is not the
  DOM, so the `nac:plugin:*` family survives where no document exists;
  `provenanceStatus()` reports which buses are live and counts every
  row that reached neither (sec 19.4). All four are SYNCHRONOUS: they
  read or write local state and reach no surface.

`call` and `read` reach a surface and are therefore async
(Promise-returning). `subscribe` is **synchronous**: it validates the
plugin, the event path and the backend, attaches the listener and
returns the handle, all before returning -- so it signals failure by
THROWING a `NacError`, not by rejecting. `unsubscribe`, `plugins`,
`describePlugin` and the handle registry only touch local state and are
synchronous too; `unsubscribe` is also idempotent.

That `subscribe` is synchronous is worth stating plainly, because this
document said the opposite through v2.7 while the signature three
paragraphs above declared the truth. A consumer that believed the prose
would write `await NAC.subscribe(...)` -- which happens to work, since
awaiting a non-Promise is free -- and then guard it with `.catch()`,
which does not: the throw escapes uncaught and the page loses the very
error this protocol named for it.

### 15.3 Plugin manifest shape

```ts
interface PluginManifest {
  slug: string;
  label?: string;          /* v2.6 -- human name of the surface */
  hint?:  string;          /* v2.6 -- one line on what it is for */
  headless?: boolean;      /* v2.7 -- the profile of sec 19: every
                              binding reaches its surface with no
                              document. Absent means false. */
  verbs:  { [verb_path: string]: VerbBinding };
  state:  { [state_path: string]: StateBinding[] };
  events: { [event_path: string]: EventBinding };
}

interface VerbBinding {
  backend:       BackendKind;
  label?:        string;       /* v2.6 -- see 15.11 */
  hint?:         string;       /* v2.6 */
  params?:       ParamDecl[];  /* v2.6 -- what the verb takes */
  /* backend-specific fields (see 15.4) */
  [k: string]: any;
}

interface StateBinding {
  backend:       BackendKind;
  label?:        string;   /* v2.6 -- names the state PATH (see 15.11) */
  hint?:         string;   /* v2.6 */
  unit?:         string;   /* v2.6 -- 'degrees', 'seconds', 'page' */
  /* backend-specific fields (see 15.4) */
  extract?:      string;   /* extractor DSL string (see 15.5) */
  [k: string]: any;
}

interface EventBinding {
  backend:       BackendKind;
  label?:        string;   /* v2.6 */
  hint?:         string;   /* v2.6 */
  /* backend-specific fields */
  [k: string]: any;
}

interface ParamDecl {             /* v2.6 -- see 15.11 */
  name:      string;
  type:      'string' | 'number' | 'boolean' | 'object' | 'array';
  required?: boolean;
  unit?:     string;
  min?:      number;
  max?:      number;
  enum?:     any[];
  label?:    string;
  hint?:     string;
}

type BackendKind =
  | 'postmessage'
  | 'postmessage-listen'
  | 'sdk-call'
  | 'script-bridge'
  | 'dom-mirror'
  | 'same-origin-window'
  | 'synthetic-mutation'
  | 'synthetic-poll'
  | 'emitter-listen';     /* v2.6 */
```

Manifests are pure JSON (no JS callbacks). Forge, Sumi, and any
future tooling generates them as data; the runtime interprets the
backend names from a fixed vocabulary.

Verbs and events have **exactly one** binding. State has an
**ordered array** of bindings: the runtime walks the chain in
order, returning the first source that successfully resolved.

`headless` (v2.7) is likewise optional, and declaring it is the ONLY
way into the profile of section 19 -- it is never inferred. When it is
declared, every binding is checked against the profile at register time
(19.1); when it is absent the manifest behaves exactly as it did in
2.5 and 2.6.

Every field marked `v2.6` is OPTIONAL: a manifest written against
v2.5 stays valid without changes. What is not optional is being
well-formed WHEN declared -- a `label` that is not a string, or a
`params` entry of a type outside the vocabulary above, is rejected at
register time with `invalid` (sec 15.11).

### 15.4 Backend vocabulary

| Kind | Used for | Required fields |
|------|----------|-----------------|
| `postmessage` | Verb: post a message to an iframe via `postMessage`. | `target` (CSS selector of the iframe to send to), `message` (MessageId string), `values` (object literal interpolated with args), `values_from_args` (optional array of arg keys to forward verbatim) |
| `postmessage-listen` | Event: listen for a specific incoming `MessageId` on `window.message`. | `source` (CSS selector of the iframe to filter origin by; if omitted, accept any source), `message` (MessageId to match), `extract` (extractor DSL into the message data) |
| `sdk-call` | Verb or state: call or read a JS function / property exposed on `window` or on a registered API handle (Figma plugin, Excalidraw API, a map instance). | `path` (dotted path, e.g. `figma.currentPage.selection`), `mode` (`assign` to set the path to the args value, `invoke` to call it as a function, `read` to return the value at the path), and from v2.6: `handle` (optional -- the name of an object registered with `NAC.registerApiHandle`; the `path` is walked against THAT object instead of the global one, which is how an API that never lands on `window` is reached), `args_order` (optional -- an array of arg names spelling out the POSITIONAL argument list, so `map.setView(center, zoom)` is expressible; without it the args object travels as a single argument, which is what every v2.5 manifest does) |
| `script-bridge` | Verb or state: invoke an app's scripting bridge (Collabora's `CallPythonScript`, LibreOffice UNO bridge, Google Apps Script). | `bridge` (a backend-specific identifier like `collabora.python`), `script` (script identifier), `function` (function name to run), `args` (object literal interpolated with the call args), `response_match` (for state: the response MessageId to wait on), `timeout_ms` (optional, default 5000) |
| `dom-mirror` | State: read from a DOM element whose attribute / class / text mirrors a canvas-internal state (e.g. a toolbar button highlighted when its formatting is active on the current selection). | `selector` (CSS selector to query), `extract` (extractor DSL, see 15.5) |
| `same-origin-window` | State: read from `iframe.contentWindow.<path>` when the iframe is same-origin. The runtime detects cross-origin and falls through. | `target` (CSS selector of the iframe), `path` (dotted path into `contentWindow`) |
| `synthetic-mutation` | Event: synthesise an event by observing DOM mutations on one or more state sources and re-emitting when the observed value changes. | `observe` (array of state paths to watch; the runtime calls `read` on each and diffs across mutations), `throttle_ms` (optional, default 100), `root` (optional, v2.6 -- a CSS selector for a container to observe instead of the mirror nodes themselves; see the fail-closed rule below) |
| `synthetic-poll` | Event: synthesise an event by polling state sources. | `observe` (array of state paths), `interval_ms` (default 250) |
| `emitter-listen` | Event (v2.6): listen to a REAL event source that is not postMessage -- a JS event emitter exposed by a library (`map.on('moveend')`, `video.addEventListener('timeupdate')`, pdf.js `pagechanging`, a recogniser's `onresult`). | `event` (required -- the library's event name), `handle` (optional -- a registered API handle to listen on), `path` (optional -- dotted path to the emitter; resolved against the handle when one is declared, against the global object otherwise; omitted means the handle itself is the emitter), `method` / `off_method` (optional -- the subscribe / unsubscribe method names; when omitted the runtime detects `on`/`off`, `addEventListener`/`removeEventListener` or `addListener`/`removeListener`, in that order), `extract` (optional extractor DSL over the payload the library hands the listener), `observe` (optional array of state paths: instead of the raw payload, the runtime re-reads those states at event time and the callback receives that snapshot -- the useful shape for a continuous surface, where the event says "it moved" and the state says where to) |

Each backend MUST be implemented by the runtime as a self-contained
dispatcher (`dispatch(binding, args, context) -> Promise<value>`).
Adding a new backend type to the spec requires bumping the spec
version; runtimes ignoring unknown backends MUST reject manifests
that declare them (no silent skip). `emitter-listen` is the reason
this document is 2.6 and not 2.5.3.

**Fail-closed rule for an observer with nothing to observe (v2.6).**
`synthetic-mutation` resolves every observed state path to the DOM
element its primary `dom-mirror` binding selects. When a selector
matches no element, `subscribe` MUST refuse with
`backend_target_missing` -- by throwing, since it is synchronous (15.2)
-- naming the state paths and selectors that did not resolve. It MUST NOT return a handle: a subscription that
observes nothing resolves successfully and then never fires, which is
precisely the silent damage this protocol exists to remove -- and
until 2.5.2 that is what the reference runtime did.

A manifest whose observed node legitimately comes and goes -- the row
of a virtualised grid, which exists only while it is scrolled into
view -- declares `root`: a container that OUTLIVES the node. The
runtime then observes the container with `subtree: true` and
re-resolves the selectors on every mutation, so a subscription taken
while the node was absent fires when the node mounts. `root` itself
must resolve, for the same reason. When a subscription starts with
nothing readable and the observed state later becomes readable, that
transition is itself an emit: the move from unknown to known is the
change the caller is waiting for. While an observed state is
unreadable no event is emitted, so a manifest for which ABSENCE is
meaningful declares it as data -- a `present` extractor, or a
fallback binding in the chain.

### 15.5 Extractor mini-DSL

State backends and the `postmessage-listen` event backend often
need to pluck a field out of a larger object. The runtime ships
a tiny declarative DSL so manifests stay JSON-only:

| Syntax | Meaning | Example input -> output |
|--------|---------|-------------------------|
| `field.path.to.value` | Dotted path traversal. | `{a:{b:1}}` with `a.b` -> `1` |
| `attribute:NAME` | DOM only: read `el.getAttribute(NAME)`. | `<i data-x="hi">` with `attribute:data-x` -> `'hi'` |
| `text` | DOM only: read `el.textContent`. | `<span>hi</span>` with `text` -> `'hi'` |
| `classList.contains:CLASS` | DOM only: `el.classList.contains(CLASS)` -> boolean. | `<button class="active">` with `classList.contains:active` -> `true` |
| `value` | DOM only: read `el.value`. | `<input value="x">` with `value` -> `'x'` |
| `present` | DOM only: returns `true` if the selector resolved an element, `false` otherwise. | selector matched -> `true` |

Composition is not supported in v2.5; an extractor is exactly one
of the rows above. A manifest needing complex transformation
declares a `script-bridge` instead.

### 15.6 Fallback chain semantics for `state`

`state[path]` is an array of bindings. `NAC.read(plugin, path)` walks
the array in order. For each binding:

1. The runtime invokes the backend's dispatcher.
2. If the dispatcher resolves with a value (including `false`, `0`,
   empty string, but NOT `undefined`), `read` returns that value.
3. If the dispatcher rejects, or resolves with `undefined`, the
   runtime advances to the next binding in the array.
4. If no binding produced a value, `read` rejects with
   `NacError('state_unreadable', ...)` whose `err.attempts: [...]`
   carries one entry per attempted backend with `{backend, reason}`.

Rationale: the chain encodes the manifest author's preference
order. The fastest, cheapest, freshest source is declared first;
fallbacks degrade gracefully. The runtime never silently picks an
inferior source first.

### 15.7 Provenance for synthetic actions

Every `NAC.call` dispatch emits a `nac:plugin:invoked` event on
`document` after the backend returns. The detail payload:

```js
{
  plugin:    'collabora.writer',
  verb_path: 'uno.Bold',
  backend:   'postmessage',
  request_id: 'pi_<random hex>',
  source:    'agent',     // see sec 7
  trusted:   false,
  duration_ms: 12,
  ok:        true,
  error:     null,
}
```

Same shape for `nac:plugin:read` (after a `read`) and
`nac:plugin:event` (synthesised event re-emit). `source` defaults
to `'agent'`; hosts that wrap the runtime in a user-facing UI MAY
override via the existing `NAC.set_source(...)` mechanism (sec 7).

### 15.8 Worked example -- Collabora Writer

```json
{
  "slug": "collabora.writer",
  "verbs": {
    "uno.Bold": {
      "backend": "postmessage",
      "target":  "iframe[data-collabora-frame]",
      "message": "Send_UNO_Command",
      "values":  { "Command": ".uno:Bold" }
    },
    "doc.save": {
      "backend": "postmessage",
      "target":  "iframe[data-collabora-frame]",
      "message": "Action_Save",
      "values_from_args": ["DontTerminateEdit", "Notify"]
    }
  },
  "state": {
    "selection.isBold": [
      { "backend": "dom-mirror",
        "selector": "[data-nac-id='toolbar.bold']",
        "extract":  "classList.contains:selected" },
      { "backend": "script-bridge",
        "bridge":   "collabora.python",
        "script":   "yujin_state.py",
        "function": "GetSelectionState",
        "response_match": "CallPythonScript-Result",
        "extract":  "Values.is_bold" }
    ],
    "doc.modified": [
      { "backend": "same-origin-window",
        "target":  "iframe[data-collabora-frame]",
        "path":    "app.file.modified" }
    ]
  },
  "events": {
    "doc.modified": {
      "backend": "postmessage-listen",
      "source":  "iframe[data-collabora-frame]",
      "message": "Doc_ModifiedStatus",
      "extract": "Values.Modified"
    },
    "selection.changed": {
      "backend":     "synthetic-mutation",
      "observe":     ["selection.isBold", "selection.isItalic"],
      "throttle_ms": 100
    }
  }
}
```

The agent calls `NAC.call('collabora.writer', 'uno.Bold')`; the
runtime routes through the `postmessage` backend, posts
`Send_UNO_Command` to the iframe. To confirm the effect occurred
(see sec 17), the agent calls
`await NAC.read('collabora.writer', 'selection.isBold')`; the
runtime tries the toolbar mirror first (fast, free), falls back to
the Python script bridge if the mirror is unavailable. The agent
never knows or cares which source answered.

### 15.9 Errors

`NAC.call` and `NAC.read` reject, and `subscribe` throws (15.2), with
a `NacError` whose `code` is one of:

- `plugin_not_registered` -- the slug has no v2.5 manifest.
- `verb_not_declared` -- the verb path is not in the manifest.
- `state_not_declared` -- the state path is not in the manifest.
- `event_not_declared` -- the event path is not in the manifest.
- `backend_unknown` -- the manifest declares a backend the runtime
  does not implement. Manifest MUST be rejected at register time;
  this error only surfaces if a runtime accepts a future manifest
  format it then cannot dispatch.
- `backend_target_missing` -- the backend's target (iframe, JS
  path, DOM selector) is not findable.
- `cross_origin_blocked` -- `same-origin-window` was attempted
  against a cross-origin iframe.
- `state_unreadable` -- every binding in a state chain failed; see
  15.6.
- `timeout` -- a backend did not respond within its declared
  `timeout_ms`. The default is **5000 for verbs and 5000 for state
  reads**, and a binding sets its own with `timeout_ms`. Through 2.6
  this line published "1000 for state reads", which no release ever
  implemented: the one backend that can time out (`script-bridge`)
  reads `binding.timeout_ms || 5000` and never looks at who called it. The text is corrected
  rather than the code (D-16): cutting a read's default to 1000 would
  make a backend that answers in 1.4 s start timing out on upgrade,
  with nothing changed in the adopter's own code, and a read that
  fails slower than advertised costs latency where the other
  direction costs correctness.
- `invalid` -- argument shape is wrong (bad slug, malformed
  manifest at register time, etc).
- `no_document` (v2.7) -- a backend that reaches its surface THROUGH
  the document was dispatched where there is no document: no page, no
  iframe, no selector to resolve. Raised by the six DOM-requiring
  backends of 15.4, and -- outside this contract -- by the DOM
  primitives of sections 1 to 14, which until 2.6 let a raw
  `ReferenceError` through instead. See 19.3.
- `provenance_unobservable` (v2.7) -- a plugin that declares
  `headless: true` was reached where its `nac:plugin:*` row can
  arrive nowhere: no document AND no event sink. Refused BEFORE the
  effect, because an action nobody can audit is the silent damage this
  protocol exists to remove. See 19.4.

**The plugin code space (v2.6).** The twelve codes above are the whole
contract vocabulary, and they are deliberately about ROUTING: they say
the protocol could not get there, never why the application said no. A
plugin that needs a code of its own -- `row_not_materialized` as
something distinguishable from "that row does not exist", a document
that is locked, an export still rendering -- raises it under the
reserved prefix `plugin.`:

```js
const e = new Error('row 42 is not materialised');
e._code = 'plugin.row_not_materialized';
throw e;                       /* inside the backend the manifest routes to */
```

`NAC.call` and `NAC.subscribe` surface such a code verbatim on
`err.code`. A code that is NEITHER one of the twelve NOR under the
`plugin.` prefix is refused as `invalid`, with the refused string
preserved on `err.offending_code`: an undeclared code that travelled
anyway is how a vocabulary stops being a vocabulary. The prefix is
reserved -- the contract codes will never take it, so a plugin code can
never collide with a future one.

### 15.10 Discovery of the registry (v2.6)

Sections 15.2 to 15.9 all require the caller to already know the slug
and the path. Until 2.5.2 that was the ONLY way in: the registry was
readable by exactly three functions (`call`, `read`, `subscribe`), so
an agent that did not register the plugin itself could not learn it
exists. It read the DOM manifest (section 5), found the chrome, and
the canvas surface was invisible. For a surface that declares no DOM
at all -- a voice-only plugin -- there was nothing to find whatsoever.

```ts
NAC.plugins(): PluginDescriptor[]          /* ordered by slug */
NAC.describePlugin(slug: string): PluginDescriptor

interface PluginDescriptor {
  slug:   string;
  label:  string | null;
  hint:   string | null;
  verbs:  { verb_path: string; backend: string | null;
            label: string | null; hint: string | null;
            params: ParamDecl[] | null; handle?: string }[];
  state:  { state_path: string; backends: (string | null)[];
            label: string | null; hint: string | null;
            unit: string | null }[];
  events: { event_path: string; backend: string | null;
            label: string | null; hint: string | null;
            observe: string[] | null; event?: string }[];
}
```

Rules:

1. Both are SYNCHRONOUS. They read a local object; nothing is
   dispatched to any surface, so there is no reason for an agent to
   await a round trip to find out what is there.
2. The descriptor is a **copy**. A caller MUST NOT be able to reach
   the live registry through it and rewrite another plugin's routing.
3. Verbs, state paths and events come back sorted by path, so two
   reads of the same registry are byte-comparable.
4. An undeclared `label` / `hint` / `params` reads as `null`, never as
   a missing key: a reader does not have to tell "absent" from
   "not declared".
5. `describePlugin` on an unregistered slug rejects with
   `plugin_not_registered` (sec 15.9).

Discovery is deliberately a read of what the manifest DECLARES, not a
probe of the surface. It tells an agent what exists and how to name
it; whether the surface answers today is what `call` and `read` are
for.

### 15.11 Self-description (v2.6)

The DOM half of this protocol has carried a human name and a typed
field list since v1 (`data-nac-label`, `data-nac-a11y-hint`, `fields[]`
with a type, section 6). The plugin half carried none: a manifest
declared WHERE a verb routes and nothing about what it is called or
what it takes. On a continuous surface the actionable thing IS the
argument -- a coordinate and a zoom, an instant on a timeline, a page
and a form field, a pose in three dimensions -- and nothing declared
its shape, its unit or its range. A voice runner could not even name
the verb out loud.

`label`, `hint`, `params` (verbs), `label` / `hint` / `unit` (state
and events) close that. All optional; all read back through 15.10.

```json
{
  "slug":  "acme.map",
  "label": "Acme map",
  "verbs": {
    "view.set": {
      "backend": "sdk-call",
      "handle":  "acme.map",
      "path":    "setView",
      "mode":    "invoke",
      "args_order": ["center", "zoom"],
      "label":   "Move the map",
      "hint":    "Centres the map on a coordinate at a zoom level",
      "params": [
        { "name": "center", "type": "array",  "required": true,
          "unit": "degrees", "label": "Centre", "hint": "[lat, lng]" },
        { "name": "zoom",   "type": "number", "required": false,
          "unit": "zoom level", "min": 0, "max": 22 }
      ]
    }
  },
  "state": {
    "view.center": [
      { "backend": "sdk-call", "handle": "acme.map", "path": "getCenter",
        "mode": "invoke", "label": "Centre of the view", "unit": "degrees" }
    ]
  },
  "events": {
    "view.moved": {
      "backend": "emitter-listen", "handle": "acme.map",
      "event": "moveend", "observe": ["view.center"],
      "label": "The map stopped moving"
    }
  }
}
```

Rules:

1. A `label`, `hint` or `unit` that is declared MUST be a non-empty
   string; otherwise the manifest is rejected at register time with
   `invalid`.
2. `params` MUST be an array. Each entry MUST carry a `name` (unique
   within the verb) and a `type` from
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` and `hint` are optional, and are
   type-checked when present. Anything else is `invalid`.
3. The label of a state PATH is the first one its chain declares. A
   state path is one value with an ordered list of sources (sec 15.6),
   so it is named once, by whichever source names it.
4. `params` declares the shape of the `args` object `NAC.call`
   receives. The runtime does NOT validate args against it: the
   declaration exists so an agent can compose a call and a voice
   runner can speak it, and a surface that needs its arguments
   enforced enforces them where they land.
5. Nothing here is translated by the runtime. A label is authored in
   the language of the app; a host that speaks another one localises
   at its own layer (section 4.3).

---

### 15.12 Which surface enters by which door (v2.7)

Sections 15.1 to 15.11 say HOW a plugin reaches a surface. They never
said WHICH surfaces an adopter is expected to bring, so an evaluator
arriving with a virtualised grid, a map, a video player, an embedded
PDF or a WebXR scene found their own case in neither list -- not in
what the protocol covers, not in what it declares out of scope -- and
had to guess. Guessing in favour of the protocol is the expensive
direction: it is discovered after the migration, not before.

This section is the answer, surface by surface. It adds no primitive,
no backend and no manifest field: a manifest written against v2.5 or
v2.6 needs no changes. What it adds is a door for each surface, and
the reason.

There are three doors and only three:

- **DOM** (sections 1-14). The actionable thing is a node; the name
  resolves by querying the document.
- **This extension contract** (section 15). The actionable thing is
  not a node, or the action is not a click. A plugin declares the
  routing and the runtime stays agnostic of the app.
- **Out of scope**, declared. The surface is named as a published
  limit and the protocol refuses instead of degrading. A declared
  limit is a feature of a protocol whose whole claim is that it does
  not damage silently.

| Surface | Door | Where |
|---|---|---|
| Virtualised collections (react-window, TanStack Virtual, ag-grid) | extension contract | 15.12.1 |
| Map canvases (Leaflet, Mapbox GL, Google Maps) | extension contract | 15.12.3 |
| Media players reachable by script (Video.js, Plyr, the YouTube iframe API, a bare `<video>` or `<audio>`) | extension contract | 15.12.4 |
| The browser's own media control bar | out of scope | 15.12.4 |
| Embedded PDF in a DOM-based viewer (pdf.js and relatives) | extension contract | 15.12.5 |
| Embedded PDF in the browser's built-in viewer | out of scope | 15.12.5 |
| XR and 3D scenes (WebXR, Three.js, Babylon, Unity WebGL) | out of scope | 15.12.6 |
| Voice-only interfaces with no document (a web IVR, a screenless assistant, a voice device) | extension contract, in the headless profile of section 19 -- and the intermediary of 11.1 | 15.12.7 |
| Drawing and scene canvases (Excalidraw, Figma, Miro, Collabora, a chart painted into a `<canvas>`) | extension contract | 15.12.8 |
| The raster of a canvas (reading the bitmap, OCR over it, pointing by pixel) | out of scope | 15.12.8 |

The voice-only row is the one this table could not fill when it
shipped, and the reason it took its own decision is in 15.12.7: it was
never a routing question. The last two rows arrived with v2.11 and are
one surface seen from its two sides -- the objects of a canvas enter,
the pixels of a canvas do not (15.12.8).

#### 15.12.1 Virtualised collections

The most common surface in business software, and the one where this
protocol most resembles its own enemy: the first twenty rows answer,
row 4000 does not, because the virtualiser never mounted it. A name
that works until the user scrolls is exactly the silent damage NAC3
exists to remove.

Routing is not the hard part -- a virtualiser has an API and
`sdk-call` reaches it. The hard part is that in a virtualised
collection IDENTITY OUTLIVES THE NODE, while section 7 resolves names
by querying the document. The rules:

1. A row's name is derived from its key in the DATA -- a primary key,
   a stable ordinal -- and never from its position on screen. A name
   that means "the third visible row" is not addressable: after a
   scroll it points at a different row.
2. The DOM primitives (section 5) keep their meaning exactly. With the
   row unmounted `NAC.find` resolves nothing and `NAC.click` fails
   closed. That is correct, and a runtime MUST NOT work around it by
   scrolling on its own: moving a user's viewport to satisfy a lookup
   is a side effect nobody asked for.
3. Reaching a row that the DATA has and the DOM does not is a plugin
   call, and the plugin MUST distinguish the two failures with two
   codes of its own (15.9):
   - `plugin.row_not_materialized` -- the row exists in the
     collection and is not mounted. Retryable after materialisation.
   - `plugin.row_not_found` -- there is no such row. Retrying will
     never work.
   One code for both is the defect this rule forbids: with a single
   code an agent cannot tell "scroll and try again" from "stop".
4. Materialisation is a DECLARED VERB of the plugin and the adopter
   owns it, because only the adopter knows which scroll container and
   which API bring a row in. The verb MUST be idempotent: asking for a
   row already on screen succeeds without moving anything.
5. A subscription scoped to a row that is not mounted is a declared
   choice and never an accident. Declared WITHOUT `root`, it MUST be
   refused with `backend_target_missing` (15.4): a handle that never
   fires is a silent failure wearing the shape of a success. Declared
   WITH `root` -- a container that outlives the row -- it is accepted
   and fires when the row mounts, and that is the form a virtualised
   collection should publish.
6. A name taken while the row was on screen and used after it was
   unmounted behaves as (2) and (3) say: the name stays valid, the
   node does not, and the answer says which of the two happened.

**`declareVirtual` is the path that came before this door, and it keeps
working.** `NAC.declareVirtual(spec)` has been in the extensions module
since 2.0 -- a slug pattern with `{i}`, a count and a resolver -- and it
answers this same surface through the DOM door. It resolves a row in one
call and returns `null` for BOTH failures: the pattern that matched
nothing, and the index outside the collection. That is one code for two
answers, which is what rule 3 forbids. The owner blessed THIS door (D-30,
2026-11-27): a virtualised collection enters through the extension
contract of section 15, and that is what a new adopter writes.
`declareVirtual` is neither removed nor deprecated into a warning --
promise 7 of section 12 means code written against it in 2.0 keeps
running unchanged -- but it does not satisfy rule 3, so an agent driving
a collection through it can only retry blindly. The two are not
equivalent, and which one a tree uses is not a matter of taste.

Reference plugin and receipt: `demos/v27-virtual-grid/`, 10,000 rows
over a hand-written virtualiser, driven by
`scripts/run-demo-v27-virtual-grid.mjs`.

#### 15.12.2 Positions, instants and areas are arguments, not names

Three surfaces in the table -- maps, media timelines and 3D scenes --
share one problem that has nothing to do with how they are reached:
what the user wants to act on is a POINT IN A CONTINUOUS SPACE.
"Centre on Berlin." "Go to minute four." "Select everything within
this radius." A name cannot say that, and there are infinitely many
such points, so no registry of names can enumerate them.

NAC3 does NOT add a continuous addressing scheme. That is a decision,
not an omission. The vocabulary is the one 15.11 already publishes:

- The ELEMENT is named: the map, the player, the scene. One id.
- The POSITION is an ARGUMENT of a declared verb -- typed, with its
  unit and its range in `params` (15.11). `view.set` takes degrees;
  `media.seek` takes seconds; a radius takes metres.
- An agent composes the call from that declaration and never has to
  guess the unit, which is the whole reason `unit` exists.

**Confirming an effect on a value that moves.** Sections 6 and 18
confirm an action by observing a discrete change. A continuous value
defeats that: by the time a read returns, the value has moved, so
equality on a sampled value is not a confirmation -- it is a race the
protocol would lose at sixty frames per second. The contract:

1. If the surface emits its own settle event -- `moveend`, `seeked`,
   `ratechange` -- the plugin MUST declare it (`emitter-listen`,
   15.4) and THAT event is the confirmation. This is the preferred
   form, because the surface itself says when it stopped moving.
2. If it emits none, the plugin's verb MUST NOT resolve on an equality
   test. It resolves once its backend observed the requested value
   within a TOLERANCE the plugin owns and declares in its own
   documentation -- a seek is confirmed within a frame, not to the
   microsecond. The tolerance belongs to the plugin, never to the
   runtime: the runtime cannot know what "close enough" means on a
   surface it knows nothing about.
3. An agent MUST NOT read a continuous state twice and infer an
   effect from the difference. Something else may have moved it: the
   user, an animation, the media clock.

#### 15.12.3 Map canvases

A real map is MIXED, and the published canvas limit reads as if it
were not. The controls -- zoom buttons, layer switcher, search box --
are ordinary DOM and are covered by sections 1-14. The tiles are
always images. The markers are DOM in Leaflet and pixels in Mapbox GL
or deck.gl. So "a map is canvas, therefore excluded" is wrong in both
directions, and an adopter of Leaflet who read the limit and concluded
their map was entirely covered also had the wrong answer.

The door: the controls by DOM, everything else by this contract. The
view is set with a verb whose `params` declare degrees and a zoom
level (15.11), read back through a state path, and confirmed with the
library's own `moveend` (15.12.2 rule 1). Pixels are never read, and a
marker painted into a canvas is reachable only if the library can name
it in its own API -- which is the plugin's declaration to make, not a
promise this protocol makes for it.

Reference plugin and receipt: `demos/v26-leaflet-plugin/` against
Leaflet 1.9.4, driven by `scripts/run-demo-v26-leaflet-plugin.mjs` --
a library this project does not control and cannot adjust if the
contract does not fit.

#### 15.12.4 Media players

What is actionable in a player is half buttons and half an INSTANT.
The buttons are DOM when the player draws its own; the instant is
15.12.2. Two cases, and the line between them is not where an adopter
expects it:

- **A player reachable by script** -- Video.js, Plyr, the YouTube
  iframe API, or a bare `<video>` / `<audio>` element -- enters by
  this contract. A media element IS an API: `currentTime`,
  `playbackRate` and `textTracks` are scriptable, so even a player
  whose CONTROLS belong to the browser is drivable through its
  element.
- **The browser's own control bar** -- what `<video controls>` paints
  -- is out of scope, for the same reason as a closed shadow root: it
  is rendered by the user agent, not by the document. It exposes no
  nodes, it cannot carry an attribute, and NAC3 does not read pixels.
  An agent that asks for the pause button of the native bar does not
  get it. It gets `media.pause` on the element, which is the same
  effect through a door that exists.

Verbs declare their units: a seek takes seconds, a rate takes a
multiplier, a subtitle track takes a BCP 47 language tag.
Confirmation uses the element's own events -- `seeked`, `ratechange`,
`cuechange` -- per 15.12.2 rule 1; a player that emits none falls to
rule 2.

Reference plugin and receipt: `demos/v27-media-player/`, driven by
`scripts/run-demo-v27-media-player.mjs`.

#### 15.12.5 Embedded PDF

The only surface in the table whose honest answer depends on the
VIEWER and not on the protocol, so it gets both halves of the answer
instead of one verdict.

- **The browser's built-in viewer** -- what a bare `<embed>`, or an
  `<iframe>` pointed at a `.pdf`, gets you -- is OUT OF SCOPE. It is
  an internal user-agent surface: no nodes, no attributes, nothing a
  document can mark, and reading it would mean reading pixels. An
  agent that asks for "page 7" of that viewer gets a refusal, not a
  guess.
- **A DOM-based viewer** -- pdf.js and its relatives -- enters by this
  contract. The page is an argument with a unit (`page`), not a name,
  per 15.12.2; the text layer is real DOM; the fields of an AcroForm
  live in the document and not in the page, so they are reachable
  only through the viewer's API and the plugin declares them one by
  one or not at all.

Neither half promises OCR, layout inference or pixel reading. A PDF
that is a scan of paper carries no text to reach, and no door in this
protocol changes that.

#### 15.12.6 XR and 3D scenes

Out of scope, by its own name, and NOT as a special case of canvas --
the reason is different and an adopter deserves the real one. A WebXR
scene is painted through WebGL, so the canvas limit happens to contain
it, but pixels are not what makes it unreachable:

1. The addressable unit is an entity with a pose and an orientation in
   three dimensions, occluded by other entities. A name does not
   locate it, and 15.12.2 declares that this protocol does not address
   a continuous space.
2. There is no click. Selection is gaze, grab or controller, and it
   has duration.
3. The scene renders at 72 to 90 frames per second with no discrete
   event saying an action happened, so section 18 effect detection has
   nothing to anchor to.

There is also no DOM-shaped standard to route to: Three.js, Babylon,
A-Frame and Unity WebGL each expose a different scene tree, and none
of them is the document.

If an adopter brings a real case, the door would be this contract
against the scene tree of one engine -- A-Frame, whose entities are
elements, is the realistic target -- and that is a future decision,
not a promise made here. Spending the protocol's budget on the rarest
surface before the most common one (15.12.1) would be the wrong order.

#### 15.12.7 Voice-only interfaces, with no document at all

A voice-only interface has nothing to mark: a web IVR, an assistant
embedded in a device, a voice runner with no page open. Until 2.7 this
protocol was spoken BY voice over a document -- the voice was the input
channel and the page was still the surface.

This was the one row the 15.12 table could not fill when it shipped,
and not because the routing was hard. It asks whether a MANIFEST alone
is enough to operate an application, and the two possible answers are
two different definitions of NAC3 that cannot both be true: a markup
layer for documents, or a contract about capabilities whose most common
incarnation is a document. Owner decision D-26 (2026-11-25) chose the
second and asked for both doors to be built.

So this surface enters by two doors at once, which no other row of the
table does:

- **The application side** enters by this extension contract, in the
  **headless profile** of section 19. The manifest is the surface;
  every binding reaches it without a document; and the provenance that
  used to vanish where no document existed now travels over a bus that
  is not the DOM.
- **The agent side** enters by the **intermediary** of section 11.1.
  The capability snapshot is the manifest rather than a page, and the
  dispatcher calls `call` where a page would have called `click`.

What this does NOT bring in is speech. A recogniser and a synthesiser
are outside this spec (section 11) and stay there: a protocol that
promised to transcribe would be promising something it does not
implement, and 15.12 exists to stop exactly that.

Reference plugin and receipt: `demos/v27-headless-voice/`, driven by
`scripts/run-demo-v27-headless-voice.mjs` -- no browser, no network, no
microphone, because the absence of a screen is the surface under test.

#### 15.12.8 Drawing and scene canvases (v2.11)

The surface that gives this section its name, and the row this table
did not have until v2.11. A document editor, a design tool, a
whiteboard, a diagramming board, a chart painted into a `<canvas>`:
the host is a node, its interior is a scene graph, and none of that
interior is in the document. Owner decision D-38 (2026-11-29) sends it
through this contract.

It was the last row for a reason worth writing down, because it is not
the reason it looks like. **Routing was never the hard part.** An
editor has an API, `sdk-call` reaches it, and since v2.6
`registerApiHandle` reaches an API object that never lands on `window`
-- which is the shape a React editor has. What was missing was
**enumeration**. `narrate`, `tree`, `context` and `snapshot` resolve
by querying the document (sections 16 and 17), so a board with five
hundred objects answers with nothing, and an agent that can call verbs
on objects it cannot list is operating blind. 15.12.1 solved the
neighbouring case by declaring one state path per row key -- which
works for ten thousand rows known in advance, and does not survive a
surface where every stroke creates an object the manifest never
mentioned.

So the door is this contract plus one convention: **the index of the
interior.**

**1. The interior is reached through a state path.** A plugin whose
surface has an interior declares `objects.index`, which answers with
one entry per object the application considers addressable. A manifest
that marks a container `canvas` (section 1) and declares no index has
declared a surface nobody can enumerate; that is the condition this
subsection exists to remove.

**2. What an entry carries.** `id`, `name` and `class` are REQUIRED.
`label` and a geometry SHOULD be there when the application has them:
a `box` in the application's OWN coordinate system, whose unit is
declared in the manifest per 15.11 -- scene units for a drawing,
canvas units for a figure -- plus whatever properties the application
treats as part of the object. An entry MAY carry `in_viewport` (see
rule 5) and MAY name relations between objects, as an arrow names its
two ends.

**3. Identity comes from the DATA, never from the screen.** This is
rule 1 of 15.12.1 applied to an object that never had a node, and it
is the load-bearing rule of the whole convention: a name that means
"the third shape from the left" is not addressable, because the fourth
shape becomes the third as soon as anything moves. The application MAY
rebuild an object -- a label that no longer fits is re-laid out, and
the library's own handle changes -- and the NAME an agent holds MUST
survive that. A plugin that cannot offer a stable name says so in its
hint rather than offering one that silently drifts.

**4. Coordinates travel as arguments, never as names** (15.12.2). A
verb takes `x` and `y` in declared units; nothing is addressed by
where it is.

**5. The two refusals.** An object the index does not carry is
`plugin.object_not_found`. An object that IS in the index and is
outside what the user can see -- scrolled away, zoomed past, on a
hidden layer or in a hidden series -- is `plugin.object_offscreen`.
They are different answers for the same reason 15.12.1 separates a row
that does not exist from a row that is not painted: one means stop,
the other means bring it into view and retry, and an agent that cannot
tell them apart will do the wrong one.

**6. The raster stays out, declared.** No primitive reads the bitmap,
no verb points by pixel coordinate, nothing here does OCR over what
was painted. That is the line between this protocol and an agent
working from screenshots, and a limit that is written down is a
feature of a protocol whose whole claim is that it does not damage
silently. An application whose interior exists ONLY as pixels -- a
raster image, a scanned page, a video frame -- has no index to declare
and does not enter by this door.

**7. What this door does NOT give.** `narrate`, `tree`, `context` and
`snapshot` stay blind to the interior: they resolve against the
document, the interior has no nodes, and they require a document at
all (section 19.3). An agent enumerates a canvas by reading
`objects.index`. This is declared rather than fixed on purpose --
teaching three published functions to answer for plugin interiors
would change the behaviour of calls that today return a known empty,
and section 12 promise 3 is worth more than the convenience.

**8. It adds no primitive, no backend and no manifest field.** Every
piece above is a convention over what 15.2 to 15.9 already define; a
manifest written against v2.6 keeps working untouched. This matters
beyond tidiness: 15.4 declares that adding a backend raises the
mechanism version, and nothing here does.

**The verb names a plugin SHOULD use**, so that two canvases written
by two teams look the same to an agent: `object.create`,
`object.connect`, `object.move`, `object.resize`, `object.style`,
`object.label`, `object.select`, `object.delete`, `scene.clear`,
`view.fit`, `view.scroll_to`. A surface that only reads declares only
the index and the verbs it really has; declaring a verb that is not
implemented is the silent damage, not omitting one.

Reference plugins and receipts, both against libraries this project
does not control:

- `demos/v29-excalidraw-canvas/`, driven by
  `scripts/run-demo-v29-excalidraw-canvas.mjs` -- a real Excalidraw
  board: the agent draws a twelve-object diagram, enumerates it, and
  changes the colour, size, position, label and selection of the
  objects it drew. Asserted on every run: while twelve objects are on
  the board, the editor contributes zero addressable nodes to the DOM
  and `NAC.tree()` finds none of them.
- `demos/v29-chartjs-canvas/`, driven by
  `scripts/run-demo-v29-chartjs-canvas.mjs` -- a real Chart.js figure:
  one `<canvas>` element in the document, three series and fifteen
  points in the index, each with the number the chart painted. Its
  classes are the roles section 1 already declares for the same
  concepts, `chart-series` and `chart-point`.

---

## 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02)

Hierarchical command navigation primitives for assistive flows and
voice runners that need to describe what they can do from the
current focus.

**API surface:**

- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Walks up from `document.activeElement` through ancestor elements
  carrying `data-nac-id`, stopping at the plugin root. Returns an
  empty breadcrumb if nothing is focused inside the plugin. Each
  crumb's `label` comes from `narrate` (sec 17).

- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumerates the IMMEDIATE addressable children of `rootId` (or the
  plugin root if omitted). "Immediate" means no other `data-nac-id`
  element lies between the start and the child. For each entry:
  - `label` resolved via `narrate`
  - `opens` mirrors the `data-nac-opens` attribute when present
  - `leaf` is `true` when `data-nac-leaf` is present

**Authoring attributes:**

- `data-nac-opens="<target-nac-id>"`: declares this node opens /
  drills into the element identified by the target id. Lets agents
  follow the navigation chain without guessing names.
- `data-nac-leaf`: explicit terminal marker; downstream agents know
  no further drill is possible.

**Errors:** `tree` returns `[]` for an unknown rootId (silent
empty, not an error). `context` always returns
`{ breadcrumb: [] }` for unknown plugins.

---

## 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03)

Canonical human-readable label resolution. One function for screen
readers, TTS, voice flows, audit logs, mobile assistive surfaces.

**API surface:**

- `NAC.narrate(plugin, nac_id) -> string | null`
  Returns `null` if the plugin or nac_id cannot be found. Otherwise
  the label following this strict priority order:

  1. **`aria-label`** -- a11y-first; respected unless whitespace-only.
  2. **visible text** -- `textContent` of the element excluding any
     nested `data-nac-id` subtrees (those have their own narrate
     resolution; they get excluded so spoken output stays scoped).
  3. **`data-nac-label`** -- explicit author override; useful when
     visible text contains icon glyphs or i18n keys.
  4. **`nac_id` fallback** -- worst case; signals "no label authored".

  Whitespace-only values at any tier collapse to the next tier.

**Validation:** `validate_global()` may emit warnings in the
`plugin_instance_violations` bucket for ordinal-shaped nac_ids
(`btn-1`, `btn-2`, ...) lacking any of the upper-tier labels.

---

## 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04)

Closes the "silent damage" gap: an agent confirms the EFFECT of
an action, not just that the command was emitted. Both primitives
compose with `NAC.read()` so any V25-01 backend works (postmessage,
sdk-call, dom-mirror, ...).

**API surface:**

- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Polls `NAC.read(plugin, statePath)` until the comparator returns
  truthy or the deadline fires. Resolves with the resolved value;
  rejects with `NacError('timeout', ...)` on deadline.

  Read failures during polling are retried until the deadline
  (treated as "not yet observable", not as a hard error).

  Options:
  - `timeout_ms` (default `5000`)
  - `poll_ms` (default `100`)
  - `comparator` (default `(cur, want) => cur === want`)
    Receives `(current, expected)`, returns boolean.

- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Reads state, awaits `actionFn()`, reads state again. Returns
  both snapshots and a `changed` boolean computed via JSON-stringify
  compare (so `undefined`-vs-value still flags as changed).
  Read failures collapse to `undefined`.

**Composition notes:** `diff` only captures the START and END
snapshot; it does NOT observe intermediate states inside the
action. Use `expect` if your concern is "the state passes through
some specific value at some point".

---

## 19. Headless profile -- the manifest as the surface (v2.7)

Sections 1 to 14 address nodes. Section 15 addresses a surface a node
cannot reach. Neither says what happens when there is no document AT
ALL, and 15.12.7 sends that case here.

This section adds no primitive and no backend. What it says is that the
extension contract ALREADY is a capability interface: a plugin whose
every binding reaches its surface without a document is operable with
no document, and `plugins()` + `describePlugin()` are the resolution
surface, because they read the manifest and never the page. What was
missing was not routing. It was the declaration, the refusals, and one
thing that was genuinely absent -- a provenance bus that is not the DOM.

**What this decides about the protocol**, because the two statements
cannot both be true: NAC3 is a contract about CAPABILITIES. The
document is its most common incarnation, the one every section before
15 is written for, and the one an adopter should still reach for when a
page exists -- but it is not the definition. A name resolves against
whatever the contract says it resolves against: a node, where there is
a document; a declared verb, state or event path, where there is not.

### 19.1 The profile is declared, and the predicate is mechanical

A manifest enters the profile by declaring it:

```json
{ "slug": "clinic", "headless": true, "verbs": { }, "state": { }, "events": { } }
```

Of the nine backends of 15.4, three reach their surface without a
document and six do not. This is a property of what each one does, not
a policy:

| Backend | In the profile? | Why |
|---|---|---|
| `sdk-call` | yes | walks a dotted path on a registered API handle, or on the global object |
| `emitter-listen` | yes | subscribes to the library's own emitter |
| `synthetic-poll` | inherits | re-reads the state paths it observes; DOM-free exactly when all of them are |
| `postmessage` | no | posts to the `contentWindow` of an iframe a CSS selector matched |
| `postmessage-listen` | no | filters `window.message` by that same iframe |
| `script-bridge` | no | posts to the `contentWindow` of an iframe a CSS selector matched |
| `dom-mirror` | no | reads a DOM element a CSS selector matched |
| `same-origin-window` | no | reads into an iframe's `contentWindow` |
| `synthetic-mutation` | no | observes DOM mutations with a `MutationObserver` |

The rules:

1. **The profile is never inferred.** `headless` absent means outside
   it, which is every manifest written before 2.7. Declared, it MUST be
   a boolean: the string `"true"` is a typo that would silently leave
   the plugin outside the profile it meant to enter, so it is refused
   and not coerced.
2. **A declared manifest is CHECKED at register time.**
   `registerPlugin` MUST reject with `invalid` when any binding needs
   a document, naming the offending ones -- the reference runtime also
   hands back the whole list on `err.dom_required`. The adopter learns
   on the bench, not on a device with no screen.
3. **A state chain is checked WHOLE, not at its first link.** A chain
   whose fallback is a `dom-mirror` works in a browser and degrades to
   nothing without one. Outside the profile that is a legitimate
   fallback chain (15.6); inside it, it is a declaration error.
4. **`synthetic-poll` inherits the question** from every state path it
   observes, and an observed path the manifest does not declare is
   itself refused: a poll over an undeclared state resolves and then
   never fires, which is the failure shape 15.4 already refuses.
5. **`profile(slug)` answers for ANY registered plugin**, declared or
   not, and separates the two questions:
   `declared_headless` is what the manifest claimed; `headless` is
   what its bindings measure. They differ when a manifest would work
   with no page and never said so, which is a thing an agent can
   usefully discover.
6. **The descriptor carries it.** `plugins()` and `describePlugin()`
   expose `headless`, so an agent that discovered a plugin does not
   need a second call to learn whether it needs a page.

### 19.2 Resolution without a document

The id space of this profile is the manifest's own paths -- verbs,
state, events. There are no `data-nac-*` attributes, because there is
nothing to put them on.

An agent therefore resolves in three steps, all of which already
existed: `plugins()` to discover, `describePlugin(slug)` to read the
shape (the labels, hints, params and units of 15.11 are what make it
speakable), `call` / `read` / `subscribe` to act. There is no
`describe()` snapshot, because there is nothing to snapshot: the
manifest IS the snapshot, and unlike a page it does not change while
the agent is reading it.

### 19.3 The DOM primitives fail closed

With no document, the primitives of sections 1 to 14 MUST refuse with
`no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` and anything else that resolves a
name by querying the document. The refusal names the way in that does
exist (`call` / `read` / `subscribe`).

Two notes, because the previous behaviour was worse than useless:

- Through 2.6 those primitives threw a raw
  `ReferenceError: document is not defined` from whichever line
  happened to touch it first. That is not a code a caller can branch
  on, and it reads like a bug in the runtime rather than a refusal.
- `validate_global()` returned `{ok: true}` for a tree that does not
  exist. A false green is worse than a crash: a build step could
  report a conformant page where there was no page.

What this does NOT change: importing the runtime where no document
exists -- Node, a worker, an SSR build -- is still supported and still
silent, as it has been since 2.2.1. Only CALLING a DOM primitive
refuses, and it refuses by name.

### 19.4 Confirmation and provenance without DOM events

The `nac:plugin:*` family of 15.7 is dispatched on `document`. With no
document, every release through 2.6 lost it: the dispatch sat inside a
`try/catch`, the call reported success, and nothing anywhere said a row
had been dropped. An unauditable action is the silent damage section 7
exists to remove, and the runtime was committing it.

- **`setEventSink(fn)` installs a bus that is not the DOM.** The sink
  receives `{type, detail}` with the SAME type names and the SAME
  detail shapes as the DOM family: the bus changes, the contract does
  not. It is ADDITIVE -- where a document exists the events still reach
  it, so installing a sink to collect an audit log takes nothing away
  from an existing consumer.
- **A sink MUST NOT throw.** The effect has already happened when the
  row is emitted, so a runtime MUST NOT undo it and MUST NOT retry.
  What it owes the caller is the count: a row lost to a throwing sink
  is reported in `provenanceStatus().sink_errors`.
- **Inside the profile, no bus means no call.** When a plugin declares
  `headless: true` and there is neither a document nor a sink,
  `call` / `read` / `subscribe` MUST refuse with
  `provenance_unobservable` BEFORE dispatching. The refusal names
  `setEventSink` as the way out.
- **Outside the profile, the loss is COUNTED.** A manifest that never
  declared the profile keeps the 2.6 behaviour exactly -- the call goes
  through and the row is dropped -- but the drop lands in
  `provenanceStatus().dropped`. Counting is the floor; refusing would
  turn an upgrade into a breaking change for every adopter who runs the
  runtime server-side today.
- **Effect confirmation is the rule of 15.12.2 again.** The effect of
  an action is confirmed by the surface's own event, through
  `emitter-listen`, or by reading declared state with `expect` /
  `diff` (section 18). Never by a DOM event: there is none.

### 19.5 What the profile does not promise

- **No speech.** Recognition and synthesis are outside this spec
  (section 11) and this profile does not bring them in.
- **No transport.** A headless plugin is not automatically remote. How
  the agent and the application reach each other -- in process, over a
  socket, across a queue -- is the adopter's, exactly as it was for a
  page.
- **It is not a permission system**, for the same reason the DOM
  profile is not: a declared verb is an intent-level signal and the
  server still authorises every call.
- **It does not say a voice application SHOULD be headless.** A page
  that exists and is marked up is the common case and the cheaper one.
  This profile is for the case where there is no page at all.

Reference plugin and receipt: `demos/v27-headless-voice/`, driven by
`scripts/run-demo-v27-headless-voice.mjs`. It books an appointment end
to end in a process with no `document` and no `window`, loading the
runtime from the published package entry; the evidence of a screenless
run is a transcript and an audit trail, not a screenshot.

---

*This document is the canonical NAC3 v2.5 specification.
Sections 0-14 are unchanged from v2.4 stable. Sections 15-18 ship
in v2.5; section 19 ships in v2.7. Edits to this file constitute spec
changes and require an RFC; see `CONTRIBUTING.md`.*
