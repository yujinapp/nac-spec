# V27-03 -- a voice-only interface: no page, no node, the manifest is the surface

The reference plugin for **SPEC section 19** (the headless profile) and **section
11.1** (the screenless broker), the two halves of the answer the owner gave on
2026-11-25 to the seventh surface of the 15.12 table: *do both*.

There is no document in this demo. Not a hidden one, not an empty one -- the
process that runs it has no `document` and no `window`, which is why the runner's
first assertion is that premise and its last two **measure** that no file here
touches either.

## Run it

```
npm run demo:v27-headless-voice
```

No browser, no network, no microphone and no provider key. Unlike the grid, the
map and the player, this demo must NOT run in Chromium: the absence of a screen
is the surface under test, and a browser would defeat the point. Evidence lands
in `evidence/v27-headless-voice/<date>/` -- and the evidence of a screenless run
is a **transcript** plus an **audit trail**, not a screenshot:

```
transcript.txt    what the caller said and what the assistant said back
provenance.json   every nac:plugin:* row of the session
run-log.{json,txt}
```

Last measured: **35 of 35 assertions** (2026-11-25, runtime 2.7.0, loaded from
`runtime/dist/nac.mjs` -- the artifact an adopter installs, not the source).

## The four files

| | |
|---|---|
| `clinic-app.mjs` | An appointment line. Pure state, async methods, its own emitter. It knows nothing about NAC3 -- the contract is declared outside it. |
| `clinic-manifest.json` | The contract, as **data**. `headless: true`, four verbs, four state paths, two events. It could be shipped to a device as a file, which is what makes a screenless host able to carry it at all. |
| `voice-broker.mjs` | The intermediary of section 11, wired for a caller with no screen. Its comment header says exactly which of the four pieces a deployment replaces. |
| `../../scripts/run-demo-v27-headless-voice.mjs` | The runner and its assertions. |

## What the receipt covers

| | What it proves |
|---|---|
| **H-1** | The published package loads and works with no document, and the v2.7 surface (`profile`, `setEventSink`, `eventSink`, `provenanceStatus`) is really on the artifact. |
| **H-2** | `profile()` measures the manifest as headless with nothing needing a page -- the predicate is mechanical, not a claim in prose. |
| **H-3** | A manifest that **declares** the profile and reaches for a page is refused **at register time**: the adopter finds out on the bench, not on a device with no screen. |
| **H-4** | With no document and no sink, a call on a headless plugin is refused with `provenance_unobservable` **before the effect** -- and the application is measured untouched. Until 2.7.0 that call went through and its provenance row vanished, which is the silent damage section 7 exists to remove, committed by the runtime itself. |
| **H-5** | A whole task end to end with the eyes closed: four utterances, an appointment booked, the slot withdrawn from the offer. Every assertion reads the **application's** state, never the protocol's bookkeeping. |
| **H-6** | The agent discovers the capability from `describePlugin()` -- the manifest -- and the words it speaks come from the declared labels, not from a list inside the agent. |
| **H-7** | The confirmation arrives through the **application's own emitter** (`emitter-listen`), because there is no DOM event to wait for. |
| **H-8** | Three refusals a caller can act on, each with the plugin's own code (`plugin.slot_not_offered`, `plugin.nothing_held`), and none of them changed the application. |
| **H-9** | An agent that assumes a page gets a **refusal by name** (`no_document`) from `find`, `describe`, `narrate`, `tree`, `context`, `click` -- not a `ReferenceError`. `validate_global` used to answer `{ok: true}` for a tree that does not exist; it now refuses. |
| **H-10** | The session is auditable: five invocations, the reads, one event, every row carrying the 15.7 shape, both failures in the trail with their message, and **zero** dropped. |

## What this demo does NOT prove

Said plainly, because the opposite claim is the easy one to make by accident:

* **It is not evidence that a model plans well.** `plan()` in the broker is a
  deterministic matcher standing in for the LLM of section 11 step 2. What the
  protocol fixes is that step's INPUT and OUTPUT -- the capability snapshot in,
  a structured intent out -- and that is what this exercises. Whether a given
  model picks the right verb is a different measurement, and it needs a provider
  key and real spend (`PND-040`).
* **There is no speech here.** No recogniser and no synthesiser: the runner hands
  the broker the strings a caller would say and collects the lines it would
  speak. A microphone is the one thing a demo cannot fake, and faking it would
  make the receipt worth less, not more.
* **It does not say every voice application should be headless.** A page that
  exists and is marked up is the common case and the cheaper one. This profile
  is for the case where there is no page at all.

## Why the profile is opt-in

Nothing above happens unless the manifest says `headless: true`. A manifest
written against 2.5 or 2.6 behaves exactly as it did -- including keeping the old
behaviour where a provenance row with no document is lost, which the runtime now
at least **counts** (`provenanceStatus().dropped`) instead of swallowing. Turning
a refusal on for every existing adopter would have been a breaking change
disguised as a safety improvement.
