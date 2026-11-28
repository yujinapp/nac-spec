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
- A CLI (`npx nac validate <target>`) with three modes: a static
  lint over your markup, a **harness** mode that mounts a page in Node
  and decides the conformance requirements that do not need a browser,
  and a URL mode that drives a real one.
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

Three modes, and they do not pretend to be each other.

### 1. Static lint -- reads files, executes nothing

```
npx @nac3/runtime validate ./src
```

It reads 28 markup and template extensions (`--ext=.foo` adds more),
**says how many files it read**, and refuses when it read none -- a
tree it could not open must not look like a conforming one. Reports:

- `tab_role_drift` -- a `data-nac-id="tab.X"` without
  `data-nac-role="tab"`.
- `manifest_role_unknown` -- a manifest element with a role outside
  the canonical set.
- `manifest_dom_role_mismatch` -- the manifest declares a role that
  contradicts the DOM role on the same id.
- `tab_id_manifest_role_drift` -- manifest entry id like `tab.X`
  but the entry's role isn't `'tab'`.

- `no_lintable_files` -- it read ZERO files, so it is reporting
  nothing about this tree. Not the same as a clean tree, and it says
  so instead of printing `Total findings: 0`.

Exit codes:

- `0` -- no findings at the configured severity (default `error`).
- `1` -- findings at or above the configured severity.
- `2` -- target not found / argument error.

### 2. Harness -- mounts the page in Node

```
npx @nac3/runtime validate ./page.html --harness --requirements
```

It parses the markup into a synthesised document, loads the runtime,
**runs the page's own scripts** in a sandbox with no network, and then
asks the runtime the same questions the browser mode asks -- with the
same observer and the same decider table, so the two modes cannot form
two opinions about what the contract says.

> **Only point `--harness` at HTML you trust.** The sandbox is a Node
> `vm` context with no network, no filesystem and no storage beyond a
> stub, which is a long way from nothing -- but a `vm` is not a
> security boundary, and a script that reaches a constructor can leave
> it. Running this mode over a page you did not write is running that
> page's code. The plain directory mode (`validate <dir>` with no
> flag) never executes anything and is the one to use on markup from
> elsewhere.

Of the eleven requirements of SPEC.md section 8 it **decides five** and
**declares the other six**, each with the reason it cannot:

- three are a human judgement no tool makes (which widgets an agent
  *should* be able to operate is the author's call);
- two are behavioural -- the completion event comes from your handler,
  so they need the page driven (`--drive`, mode 3);
- and one is `validate_global({probe: true})`, which asks the document
  whether an element is *reachable*. A synthesised document answers
  whatever its stub decides, not what a browser would, so deciding it
  here would be measuring the stub.

A mode that decided eleven of eleven would be lying about at least one
of them. What it *can* decide it decides for real, including in the
negative: an id your manifest advertises that nothing paints makes
"`NAC.click(id)` works for every advertised id" **false** without
driving anything.

It **executes your page**, which is the difference between this mode
and the lint above. The lint still touches nothing.

Exit codes:

- `0` -- nothing decidable fails at level 1 (the normal answer: no
  level can be *asserted* from Node, and that is not a failure of your
  page).
- `1` -- a level 1 requirement was decided to FAIL. A decided failure
  at level 2 or 3 is printed and does not fail the run: a page that
  never aimed at level 3 is not broken for lacking an HMAC.
- `2` -- nothing to mount, or more than one page and no `index`.

### 3. URL -- drives a real browser

```
npx @nac3/runtime validate https://example.org/app --drive
```

Needs Playwright, which is **not** a dependency of this package
(`npm i -D playwright && npx playwright install chromium`). This is
the only mode that can report a conformance level, because three of
the four requirements of level 1 are about what the page DOES.

## Subpath imports

```js
import NAC               from '@nac3/runtime';
import '@nac3/runtime/extensions';     // v2.0 brownfield primitives
import '@nac3/runtime/chat-client';    // reference voice + chat client
import '@nac3/runtime/mcp-interop';    // optional: drive a SECOND app by name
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
