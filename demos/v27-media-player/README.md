# V27-02 -- a media player: the instant is an argument, the event is the confirmation

The reference plugin for the surfaces **SPEC sections 15.12.2 and 15.12.4**: a
player where half of what is actionable is a button and the other half is an
INSTANT IN TIME, which a protocol that names elements cannot express as a name.

## Run it

```
node scripts/run-demo-v27-media-player.mjs
```

No network, no media file: the audio is a 12-second WAV the page synthesises in
memory and the subtitles are a `Blob`. The runner serves this repository, drives
Chromium, and writes screenshots plus `run-log.{json,txt}` under
`evidence/v27-media-player/<date>/`.

Last measured: **25 of 25 assertions** (2026-11-25, runtime 2.7.0).

## What the receipt covers

| | What it proves |
|---|---|
| **M-1** | The instant is an ARGUMENT, declared with its unit (`second`) and its range, measured from the media itself -- so an agent composes the call without guessing seconds from milliseconds. |
| **M-2** | A seek resolves only AFTER the element's own `seeked` event. The assertion checks the ORDER, not just the outcome. |
| **M-3** | The confirmation carries a tolerance the plugin owns (0.25 s), and an instant past the end answers `plugin.position_out_of_range` without moving anything. |
| **M-4** | A subtitle track is chosen by its BCP 47 tag from a declared enum, and the effect is read back from the element's own `textTracks`. |
| **M-5** | Two reads of the same continuous state while playing give two DIFFERENT answers. That is the measurement behind rule 3 of 15.12.2, which forbids inferring an effect from a difference. |
| **M-6** | The browser's own control bar exposes ZERO addressable nodes. The declared limit is measured, not asserted in prose -- and the same effect is shown to be reachable through the element, which is the door that exists. |

## Files

| File | What it is |
|---|---|
| `index.html` | the page: the player, the two doors, the native control bar as the declared limit, and a log |
| `media-nac-plugin.js` | the plugin: the WAV synthesiser, the glue that confirms on real events, and the manifest |
| `../../scripts/run-demo-v27-media-player.mjs` | the receipt |

Apache-2.0, same as the runtime it attaches to.
