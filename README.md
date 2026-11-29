# NAC3 -- Native Agent Contract

> The small public contract that lets web UIs be driven by AI
> agents, voice runners, RPA bots, and accessibility tools --
> without per-app glue code.

[![Status: stable](https://img.shields.io/badge/status-2.10.0_stable-green)](https://yujin.app/nac-spec/)
[![Spec: v2.10](https://img.shields.io/badge/spec-v2.10-blue)](SPEC.md)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache--2.0-green)](LICENSE)
[![npm: @nac3/runtime](https://img.shields.io/npm/v/@nac3/runtime?label=npm)](https://www.npmjs.com/package/@nac3/runtime)
[![Tests: passing](https://img.shields.io/badge/tests-1762_passing-success)](runtime/test/)

> **2.10.0** (2026-11-28) -- a MINOR release, additive from end to end:
> **eight roles and one verb**, with nothing renamed, nothing deprecated and
> no default moved. Every one of the eight is the missing leaf of a family
> this protocol had already declared: `data-table` and `row` were declared
> and `cell` and `column-header` were not -- while `dt_set_cell()` and
> `nac:dt:cell_edited` have named that concept since 2.1, so the
> implementation read something the vocabulary could not name. `menu` had no
> `menu-item` (113 entries of this tree were written as `option`, whose own
> definition says *inside a field*), `avatar` is a specialised image and the
> general case had no name, and the three annotations an agent reads BEFORE
> operating a control -- what a `badge` counts, what a `tooltip` explains, how
> far a `progress` indicator got -- had no word at all. Section 1 now declares
> **78 roles**; seven of the eight are read-only and `menu-item` answers with
> the `action` contract, exactly as `button` has since 2.7.
>
> **And the absence of a completion event stopped being a dead end.** Of the
> 70 roles of 2.9, 24 had one and 46 did not -- and five of those 46 are
> clickable in any real application (`row`, `list-item`, `menu`,
> `chart-point`, `timeline-item`). `click()` on one of them waited out the
> full five-second timeout and then refused, and the refusal was CORRECT: this
> protocol has no event for a row selection, and declaring one in the
> specification would have been the worse defect -- an event the document
> names and no runtime emits is what a conformance run has to refuse. The host
> knows which event its widget fires, so now it can say so:
> `NAC.declare_completion_event(role, events)` (1.4.1), page-scoped, refusing
> a role that already has a canonical family, a role that is not canonical at
> all, an event outside `nac:*` and an empty list. A host that declares
> nothing gets exactly the 2.9 behaviour, timeout message included -- which
> now also names the door. Receipt:
> `runtime/test/declare-completion-event.mjs`, **70 checks, 7 of them red
> mutations** planted in the runtime's own bytes.
>
> **2.9.1** (2026-11-28) -- a PATCH, and every line of it came from an
> adversarial review of the published 2.9.0: nine findings, nine fixes, no new
> capability and no change to the vocabulary. Two were security defects with a
> proof of concept that ran before the fix -- `edit_field` built its title
> with `innerHTML` and so executed the `nac_id`, and the interop sent the
> host's bearer to the URL the peer chose. See `runtime/CHANGELOG.md`.
>
> > **2.9.0 staged** (2026-11-27) -- a MINOR release, additive, and the one the
> project found by measuring ITSELF. The vocabulary of 2.8.0 closed the gap
> between what the text declared and what this tree USED -- in manifests and
> in scripts. It did not close the one in the MARKUP THE SITE SERVES: run the
> published validator over the whole tree and **45 677 elements across 526
> pages carried a role section 1 did not declare**, every one of them written
> by a single producer, the generator that renders this specification as a
> NAC3 page. The document that declares the vocabulary was being served in
> words it did not declare, 354 times per page. Section 1.2 now declares the
> **five document roles** -- `heading`, `list-item`, `code`, `code-inline`,
> `note` -- so section 1 declares **70 roles** and 6.4 lists **46** with no
> completion event. They are read-only and nothing changed meaning.
>
> **And the lock that would have seen it**: the role gate now confronts NINE
> registries, not seven. The two new ones are the markup the site serves --
> which is what nothing was reading -- and the prose list of 6.4, which was a
> hand-written count nobody compared with the runtime.
>
> **The validator also follows a reference now.** Until 2.9.0 a
> `NAC.register_role()` call living in the file a page names with
> `<script src>` was invisible to the static lint, which reads one file at a
> time -- so an adopter who puts their plugin in its own file, the normal
> thing to do, had no lock in either direction: a real asymmetry went
> unreported, and a legitimate `nac3.roles.json` was reported as an orphan.
> The lint now follows a reference that is relative, resolves inside the
> linted root and exists; when it does NOT read one and that could change the
> verdict on a page, it says so (`script_not_read`) instead of going quiet.
>
> **2.8.0** (2026-11-27) -- a MINOR release, and the largest addition
> of surface the protocol has had: **the vocabulary**. The normative text
> declared 20 roles while this tree used 67, so **52 roles were in use and
> declared nowhere** -- which was not cosmetic. `NAC.click()` picks the event
> it waits for from the role on the target, so a click on a widget that
> answers with `nac:map:marker_selected` fell back to the `action` family,
> waited five seconds, and then reported that **the widget** had not
> acknowledged. Section 1 now declares **65 roles**, 1.5 declares **7
> aliases** (a spelling that once worked still works), 6.4 names the **132
> events** the runtime emits, and `NAC.register_role()` (1.4) lets a page
> declare a role of its own without touching the protocol. Two gates hold it:
> one confronts the registries where the role vocabulary lives (seven at that
> cut, nine since 2.9.0), the
> other the events in both directions, each with its red proof.
>
> **Additive throughout.** No canonical role changed meaning, no published
> event was renamed, and a manifest written against 2.6.0 registers and runs
> unmodified. Receipts measured on the cut: `npm run check:release` green end
> to end -- **51 gates, EXIT 0**, 2026-11-27 -- with the runtime battery (38
> suites) among them and `demos/v28-register-role/` (32/32) driving the new
> door through a real browser.
>
> **2.7.0 was never published on its own**: it was cut in the tree and its
> changes reach adopters inside this release, so an install coming from 2.6.0
> jumps two minors, both additive. The 2.7.0 note below says what they were.
> **2.7.0 staged** (2026-11-25) -- a MINOR release that makes three published
> promises true, and it carries the corrections that were staged as 2.6.1 on
> 2026-11-24 (**2.6.1 was never published**; the renumbering is earlier than any
> `npm publish`, and the reason is in `runtime/CHANGELOG.md`). The three:
> **HMAC-verified manifests**, which section 7.2 of the specification has
> described with a worked example since 1.9 while the runtime looked at no
> manifest at all -- `NAC.register()` now verifies a signature against the
> tenant secret the host registered, synchronously, and refuses the manifest if
> it does not match, which is what finally lets a tool decide the first
> requirement of conformance level 3 (audit N-36); **`NAC.set_source()`**, which
> section 15.7 told hosts to use since 2.5 and which did not exist, so a
> dispatch a person made was indistinguishable in the log from one an agent
> made; and **`validate_global({probe: true})`**, whose signature was published
> in 2.5 and whose argument the function never read -- probing is defined now,
> and it reports the two failures a comparison of lists cannot see: one id on
> two DOM nodes, and a declared element that is mounted but cannot be touched.
> Four published promises that could not be kept are withdrawn in writing
> instead of being left standing: the "removed in v2.0" on six legacy event
> fields that the event matcher actually READS, the "removed in v2.6" on the two
> migration switches (both escape hatches are permanent now), the undated open
> question about `payload_schema` (decided: it stays informational), and the
> state-read timeout the text put at 1000 ms and no release ever implemented.
> And **two sentences of section 8 that no page could satisfy** are corrected,
> which is what finally makes two conformance levels reachable: level 2 asked for
> the LEGACY manifest shape, so a page written the way section 4 documents failed
> it as worded -- this project's own landing page included; and level 1 asked
> every action to fire a completion event *after* its side effect, which a
> navigation cannot do, because nothing survives the unload to emit it (31 of the
> 39 actions of that same landing are plain links). Measured consequence on the
> one page nobody can call a convenient fixture: **the landing now reports NAC3
> Conformance Level 2** under `npx nac3 validate <url> --drive`, where it used to
> report level 1 with the level-2 requirement failing.
> The release then grew the two owner decisions of 2026-11-25 about WHICH
> SURFACES an adopter may bring. **D-25** wrote the door of each one into
> `SPEC.md` 15.12 -- virtualised grids, map canvases and script-reachable media
> players enter by the plugin extension contract, each with a reference plugin
> and a run receipt; the browser's own control bar, its built-in PDF viewer and
> XR/3D are declared out of scope rather than degraded; and agents that read
> pixels are not a surface but the competing way in, so they are met with a
> **measured** comparison instead of an argument. **D-26** then closed the one
> row D-25 left open, the voice-only interface with no document at all, and it
> was never a routing question: it asked whether a MANIFEST alone is enough to
> operate an application. It is, and that settles what this protocol is --
> **a contract about capabilities, whose most common incarnation is a document,
> not its definition.** The application side enters by the **headless profile**
> (`SPEC.md` 19: `headless: true`, opt-in and never inferred, checked against
> every binding at register time) and the agent side by the **intermediary**
> (11.1). What was actually missing were two defects of this very runtime,
> measured before they were written up: with no document every `nac:plugin:*`
> provenance row **vanished silently** while the call reported success, and a DOM
> primitive crashed with a `ReferenceError` instead of refusing by name --
> `validate_global()` went as far as answering `{ok: true}` for a tree that does
> not exist. Both are closed: `NAC.setEventSink()` carries the same events over
> a bus that is not the DOM, a row that reaches neither bus is **counted**, and
> the eight DOM primitives now refuse with `no_document`.
>
> **A manifest written against 2.6.0 registers and runs unmodified.** Receipts:
> **1149 assertions in the runtime battery, 0 failing, 35 suites**, the red
> proofs among them included; the level-3 case is driven through a real browser;
> and the surface doors carry four reference plugins -- `demos/v27-virtual-grid/`
> (29/29), `demos/v27-media-player/` (25/25), `demos/v26-leaflet-plugin/`
> (38/38 against a Leaflet this project does not control) and
> `demos/v27-headless-voice/` (35/35 in a process with no `document` and no
> `window` at all). **Never published to npm on its own**: it was cut in the
> tree and its changes ship inside 2.8.0 above.

> **2.6.0 shipped** (2026-11-11) -- a MINOR release that completes the plugin extension contract of section 15 for surfaces that live OUTSIDE this repository. Six hooks (RFC V26-01): an agent can now **discover** a plugin it did not register (`NAC.plugins`, `NAC.describePlugin`) and **understand** what its verbs take (`label`, `hint`, typed `params` with units and ranges); `emitter-listen` is the ninth backend and the first real event source that is not postMessage; `sdk-call` reaches an API object that never lands on `window` (`NAC.registerApiHandle`) and can pass **positional** arguments; a plugin raises its own errors under the reserved `plugin.` code space; and `synthetic-mutation` **fails closed** instead of returning a subscription that never fires. The receipt is a real third-party library, not a mock of ours: `demos/v26-leaflet-plugin/` drives Leaflet 1.9.4. A manifest written against 2.5.2 needs no changes. The 2.5.2 note below is the release before this one.

> **2.5.2 shipped** (2026-10-27) -- a patch release with no runtime behaviour change. The nine translations of the specification are **complete**: 83 of 83 sections, up from 34, produced from a per-locale unit store instead of being hand-kept files from May. They stay **non-normative** -- the English text governs -- and section 4.3.2 was rewritten to say so without calling them "partial", which the completion made false, and to state the rule the decision required: a translation that is behind the English never blocks the publication of the English. The 2.5.1 note below is the release before this one.
>
> **2.5.1 shipped** (2026-10-26) -- a patch release with two surface fixes and no runtime behaviour change. The SPEC header stopped contradicting itself: its Status line restated a prerelease as the promoted version, which the promotion to stable falsified, and a new slot in the version lock keeps that line from ever naming a version again. And the specification now declares, in section 4.3.2, that the English text is normative and the nine published translations are not -- each of them says so at the top, in its own language, with the revision it translates and how much of the current text it carries. The 2.5.0 entry below is the release that completed the v2.5 line.
>
> Unifies the two parallel dev lines that diverged during May 2026 and
> establishes `yujinapp/nac-spec` as the SOLE source of truth for NAC3
> from this commit forward. Adds **V25-01** plugin extension contract
> for canvas+API surfaces (Block A: 8 backends -- postmessage,
> postmessage-listen, sdk-call, script-bridge, dom-mirror,
> same-origin-window, synthetic-mutation, synthetic-poll); ships
> **V24-02** `syncPlugin` for the first time in code (was announced in
> 2.3.x but never landed); ships **V24-05** agent authority + sudo
> elevation primitives (`confirm_action`, `request_authority` with TTL,
> scope rank, `set_confirm_handler`); enforces **V24-01** plugin slug
> uniqueness via `data-nac-plugin-id` at register time + boot pass +
> CI gate. Read [PROJECT.md](PROJECT.md) for the orientation +
> programming norms; [CHANGELOG](runtime/CHANGELOG.md) for the full
> entry; [rfcs/](rfcs/) for the RFC state index.

---

## What

NAC3 is what ARIA would have been if it had been designed in
2026 with LLMs in mind. A handful of HTML attributes
(`data-nac-id`, `data-nac-role`, `data-nac-action`) plus an
optional JS manifest let any caller -- a voice runner, a
Playwright spec, an LLM intermediary, a screen reader, an RPA
bot -- address the same UI by name, not by visual coordinate or
CSS selector.

## Quick install

```bash
npm install @nac3/runtime
```

```html
<!-- or via CDN -->
<script src="https://yujin.app/nac-spec/js/nac.js"></script>
<button data-nac-id="invoice.save"
        data-nac-role="action"
        data-nac-action="save">Save</button>
```

```js
// From any caller:
await NAC.click('invoice.save');
// -> emits 'nac:action:succeeded' when done.
```

## See it in action

[**Atlas Pro voice ad demo**](https://yujin.app/nac-spec/ads-demo/atlas-pro/?lang=es) -- an ad that closes its own sale by voice. The visitor speaks, the agent listens in 10 languages, fills the form against a NAC3 manifest, submits the lead to a CRM. Zero clicks. Three seconds.

The voice ad is the visceral case. The same five attributes also drive meeting schedulers, ERP forms, dashboards, admin panels, RPA bots, and Playwright specs -- one contract, every caller.

## Why NAC3

| Today's pain | NAC3 fix |
|--------------|----------|
| CSS selectors break on every redesign | `data-nac-id` is stable across redesigns |
| Locale-dependent label selectors break across translations | Dispatch by id, not label; label_i18n is the LLM's concern |
| Screen readers + voice control + RPA all need separate integrations | One contract; every caller speaks the same verbs |
| LLM agents hallucinate DOM structure | Manifest declares exactly what the page accepts |
| Cross-app workflows need per-pair glue | v2.3 interop layer routes between NAC3 apps |

## Made with NAC3

| App | Type | NAC3 version |
|-----|------|--------------|
| [Yujin CRM](https://yujin.app) | Production reference | v2.5 |
| [Reference demos](https://yujin.app/nac-spec/) | Live: 13 vanilla PHP examples (v1.3 -> v2.4: primitives showcase, data-table, interop, shadow DOM, field editor, disambiguation, ...) + 10 framework/RFC demos under `demos/` (React, Angular, v24-* + v25-* RFC walkthroughs) + the Atlas Pro voice ad | v2.5 |
| [Atlas Pro voice ad](https://yujin.app/nac-spec/ads-demo/atlas-pro/) | Voice-driven advertisement closing the sale via NAC3 | v2.5 |
| Your app | [Bounty program](https://yujin.app/bounty) -- $200-500 per OSS PR | -- |

## Status

- **2.5.2** -- shipped 2026-10-27, **stable**. Patch release, no
  runtime behaviour change. The nine SPEC translations went from 34 of
  83 sections to 83 of 83 (decision D-05, option B), produced from a
  per-locale unit store keyed by the sha256 of each English unit, so a
  later English edit moves only the units it touches -- measured on the
  real document: 281 of 283 units untouched when one paragraph changes.
  Section 4.3.2 stopped calling them partial, which the completion made
  false, and now states the no-veto rule: a stale translation never
  blocks the publication of the English. The lock is
  `scripts/test-spec-translations.mjs`, which compares every identifier,
  link, URL, number, table row, list item and section number against the
  English without reading the prose.

- **2.5.1** -- shipped 2026-10-26, **stable**. Patch release, no
  runtime behaviour change. Two published surfaces that contradicted
  themselves: the SPEC `**Status:**` line (it restated `2.5.0-alpha.5` as the
  promoted version, true until the promotion and false after it -- audit
  N-45) and the nine translations, which never said they were partial,
  non-normative, or frozen at an older revision (decision D-03, option C).
  Both now have a lock: the Status line may name no version at all, and
  `scripts/build-translation-banners.mjs` produces and verifies the nine
  banners byte for byte.
- **2.5.0** -- shipped 2026-10-26, **stable**. **v2.5 line complete.**
  All 8 SHIPPED RFCs of the v2.5 series have runtime + Layer 2
  visual + Layer 3 Pilot LIVE evidence:
  - V24-01 plugin slug uniqueness
  - V24-02 idempotent syncPlugin
  - V24-04 snapshot versioning + OCC (STRICT_VERSIONING defaults true)
  - V24-05 agent authority + sudo elevation
  - V25-01 plugin extension contract for canvas+API (8 backends)
  - V25-02 tree navigation (context + tree + data-nac-opens/leaf)
  - V25-03 assistive labels (narrate)
  - V25-04 effect detection (expect + diff)

  Promoted to the npm dist-tag `latest`, which section 9.1 of the
  SPEC reserves for a stable version. The five 2.5.0-alpha.N
  prereleases that led here stay published under the `alpha` tag and
  are never purged. `yujinapp/nac-spec` is the SOLE source of truth
  (rpaforce-crm working copy removed since the first alpha).
- **v2.4** -- shipped 2026-05-23. Zero-silent-damage strict resolution
  + disambiguation contract. `click_by_verb` / `tab` / `tab_by_label`
  throw `NacError` with `err.candidates` and emit
  `nac:disambiguation_requested` instead of guessing. Headline change
  for assistive-software callers. Stable in 2.5; behaviour unchanged.
- **v2.3** -- shipped 2026-05-13. Payload-bearing actions
  (`NAC.invoke(id, payload)`, `NAC.utter(id, {text, lang})`), F1-F7
  primitives (bindTab, edit_field GA, auth-aware caps).
- **v2.2** -- shipped 2026-05-10. `NAC.register` strict validator,
  `bindAction` helper, locale-detector hardening.
- **v3.0** -- roadmap. Mobile-native dialect
  (`accessibilityIdentifier` on iOS, `contentDescription` on
  Android) for non-DOM widgets.

## Documentation

| Audience | Start here |
|----------|------------|
| Anyone | [SPEC.md](SPEC.md) -- canonical contract |
| Anyone | [ABOUT.md](ABOUT.md) -- 2-minute pitch |
| Adopter (React) | [guides/REACT.md](guides/REACT.md) |
| Adopter (Angular) | [guides/ANGULAR.md](guides/ANGULAR.md) |
| LLM backend wiring | [guides/LLM_WIRING.md](guides/LLM_WIRING.md) |
| AI agent migrating an app | [guides/AI_PLAYBOOK_MIGRATION.md](guides/AI_PLAYBOOK_MIGRATION.md) |
| AI agent starting fresh | [guides/AI_PLAYBOOK_NEW_PROJECT.md](guides/AI_PLAYBOOK_NEW_PROJECT.md) |
| QA / Playwright | [guides/RPA_PLAYWRIGHT.md](guides/RPA_PLAYWRIGHT.md) |
| RPA (UiPath / AA / BluePrism) | [guides/RPA_UIPATH.md](guides/RPA_UIPATH.md) + siblings |
| Security review | [SECURITY.md](SECURITY.md) |
| Accessibility | [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) |

English is the source language (the docs at the repo root).
Translated docs ship for 9 further locales (es, pt, fr, it, de,
ja, zh, hi, ar) under `i18n/<locale>/` -- machine-translated
baseline + native-speaker reviewed for ja/zh/ar/hi. (Note: the
manifest `label_i18n` contract still requires all 10 NAC3 label
locales including `en`; that is a separate, in-spec requirement
from the doc translations -- see SPEC.md sec 4.3.)

## Open standard, open governance

NAC3 is currently stewarded by Yujin. The spec, the docs, and
the reference runtime are all Apache-2.0 (the runtime was tagged
MIT in the pre-2.5 dual-repo era; harmonised to Apache-2.0
across every NAC3 artefact in the 2026-05-23 consolidation).
Yujin commits to moving NAC3 to a neutral foundation (W3C
community group, Linux Foundation, or equivalent) if and when
adoption justifies neutral governance. Spec changes follow the
RFC process in [CONTRIBUTING.md](CONTRIBUTING.md) with at least
14 days of public comment for any public API or wire-format
change.

The uniform Apache-2.0 licensing guarantees the spec + runtime
survive any change in Yujin's corporate status. Adopters can
fork either, run either, and ship either, today and after
Yujin no longer exists.

## Roadmap, commercial tools

NAC3 itself is and will remain free + open. Yujin sells two
commercial tools that build on top of it -- both BYOK (you pay
your own AI provider, we cover the tooling):

- **Yujin Forge** ($19/mo) -- the IDE for building NAC3 apps.
  Claude Code curated + scaffolding + auto-deploy + `forge
  publish`. Coming Q3 2026.
- **Yujin Pilot** ($5/mo, free w/ Forge) -- the controller for
  NAC3 apps. Voice + chat + cross-app routing. Coming Q3 2026.

[Sign up for the waitlist](https://yujin.app/nac-spec/#waitlist).

## Contributing

PRs welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the RFC
process for spec changes.

Bounty program for adopters:
[yujin.app/bounty](https://yujin.app/bounty).

## License

- Specification + docs: Apache-2.0.
- Reference runtime (`runtime/`): Apache-2.0 (was tagged MIT in the
  pre-2.5 dual-repo era; harmonised to Apache-2.0 across all NAC3
  artefacts as of the 2026-05-23 consolidation).
- Demos at the repo root + under `demos/`: Apache-2.0.

## See also

- Live spec: https://yujin.app/nac-spec/
- npm: https://www.npmjs.com/package/@nac3/runtime
- GitHub: https://github.com/yujinapp/nac-spec
- Discord: https://discord.gg/FH3xEmGm
- Status page: https://yujin.app/nac-spec/docs/COVERAGE_REPORT_2026_05_10.md
