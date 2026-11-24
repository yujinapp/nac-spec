# @nac3/runtime

**Native Agent Contract** -- a small public spec + reference runtime
that lets web UIs be driven by AI assistants, voice runners, and
accessibility tools without per-app glue code.

```
npm install @nac3/runtime
```

## What you get

- The reference runtime (`window.NAC` API).
- The v2.0 brownfield extensions (scope tree, ephemeral capture,
  HMAC, isTrusted).
- A reference chat client that wires voice + LLM + dispatcher.
- A CLI (`npx nac validate <dir>`) that statically lints HTML/PHP
  for NAC contract violations.
- TypeScript types.

## Hello world (vanilla)

```html
<script type="module">
  import '@nac3/runtime';
  // Now window.NAC is ready.
  NAC.register({
    plugin_slug: 'demo',
    nac_version: '2.1',
    elements: [
      { id: 'demo.greet', role: 'action',
        actions: [{ verb: 'greet',
                    label_i18n: { es: 'Saludar', en: 'Greet',
                                  pt: 'Saudar', fr: 'Saluer',
                                  it: 'Saluta', de: 'Begrussen',
                                  ja: '挨拶', zh: '问候',
                                  hi: 'namaste', ar: 'حيي' } }] }
    ]
  });
</script>

<button data-nac-id="demo.greet" data-nac-role="action"
        data-nac-action="greet" onclick="alert('hi')">
  Greet
</button>
```

Now any agent can drive the button:

```js
await NAC.click('demo.greet');
// or by verb:
await NAC.click_by_verb('demo', 'greet');
```

## React

See `guides/REACT.md` in the spec repo for the full story; minimal
shape:

```jsx
import { useEffect } from 'react';
import '@nac3/runtime';

export function Greet() {
  useEffect(() => {
    window.NAC.register({
      plugin_slug: 'demo', nac_version: '2.1',
      elements: [{ id: 'demo.greet', role: 'action',
                   actions: [{ verb: 'greet', label_i18n: {/* ...10 locales... */} }] }]
    });
  }, []);

  return (
    <button
      data-nac-id="demo.greet"
      data-nac-role="action"
      data-nac-action="greet"
      onClick={() => alert('hi')}
    >
      Greet
    </button>
  );
}
```

## CLI

```
npx @nac3/runtime validate ./src
```

Static lint over your HTML/PHP. Reports:

- `tab_role_drift` -- a `data-nac-id="tab.X"` without
  `data-nac-role="tab"`.
- `manifest_role_unknown` -- a manifest element with a role outside
  the canonical set.
- `manifest_dom_role_mismatch` -- the manifest declares a role that
  contradicts the DOM role on the same id.
- `tab_id_manifest_role_drift` -- manifest entry id like `tab.X`
  but the entry's role isn't `'tab'`.

Exit codes:

- `0` -- no findings at the configured severity (default `error`).
- `1` -- findings at or above the configured severity.
- `2` -- target not found / argument error.

## Subpath imports

```js
import NAC               from '@nac3/runtime';
import '@nac3/runtime/extensions';     // v2.0 brownfield primitives
import '@nac3/runtime/chat-client';    // reference voice + chat client
```

## Status

- **v2.4.0 stable** (2026-05-21). Zero-silent-damage strict resolution
  + disambiguation contract: `click_by_verb` / `tab` / `tab_by_label`
  throw `NacError` with `err.candidates` and emit
  `nac:disambiguation_requested` instead of guessing the wrong element.
  See `CHANGELOG.md` for the full migration note.
- Previous stable: v2.3.1 (payload-bearing actions, F1-F7).
- Earlier: v2.2 (strict validator, bindAction), v2.1 (data-table),
  v2.0 (scope tree + ephemeral capture).

## Spec

`SPEC.md` is included in the package. The canonical spec lives at
[yujin.app/nac-spec](https://yujin.app/nac-spec/).

## License

Apache-2.0. See `LICENSE`.

## What the tarball contains

`npm install @nac3/runtime` gives you the **built** artefacts and the
documents that describe them -- nothing else:

```
dist/                 the runtime, the extensions, the chat client, the CLI
README.md  LICENSE  NOTICE  SPEC.md  CHANGELOG.md  contract-head.json
```

That is the whole published file set (`files` in `package.json`), and
it is deliberate: what an adopter needs is the artefact plus the text
that governs it.

**So two of the package's own scripts do not work from an install, and
that is by design rather than an oversight:**

| Script | Needs |
|---|---|
| `npm run build` | the repository -- it reads `js/nac.js` (the authoritative version constant), `SPEC.md` and `scripts/`, none of which ship |
| `npm test` | the repository -- the 22-suite battery lives in `test/`, which does not ship |

`prepublishOnly` and `postpublish` reach `../scripts/` for the same
reason. They only ever run on `npm publish`, which only happens from a
checkout, so they are correct where they run and impossible anywhere
else.

To build or test, clone the repository:

```sh
git clone https://github.com/yujinapp/nac-spec.git
cd nac-spec/runtime
npm run build
npm test
```

This section is not a convention anyone has to remember:
`test/battery-coverage.mjs` refuses a `package.json` with a script
that reaches outside the published file set without a written reason,
and it checks that this heading still exists.

## Repository

[github.com/yujinapp/nac-spec](https://github.com/yujinapp/nac-spec)
(directory: `runtime/`)

## Author

[Yujin](https://yujin.app)
