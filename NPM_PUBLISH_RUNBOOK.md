# npm publish runbook -- @nac3/runtime@2.3.0

**Status:** ready to publish. Tarball already validated via `npm pack --dry-run`.
**Last updated:** 2026-05-20

> **The body of this runbook is from May and still says 2.3.0 everywhere.** It was
> written for one publication and never re-generalised. The commands are still the
> right ones; the version numbers in them are not. Read the section immediately
> below first --- it is current, and it is the part that would otherwise be
> forgotten. (Last publication: **2.8.0**, 2026-11-27 17:22:55 UTC, `latest`.)

---

## 0. ALREADY IN THE TREE, RIDING THE NEXT CUT -- do not re-do them

Two changes to `runtime/package.json` are **applied in the tree and not yet
published**. They need no action at the next publish; they travel with it. This
section exists so nobody applies them twice or reverts them thinking the tree
drifted.

**(a) The npm showcase --- PND-088, applied 2026-11-27.** The published page
carried the description and the 10 keywords from May, and the one word missing
was the public name itself: `nac-spec`. GitHub's 20 keywords and its description
had been measured and agreed on 2026-11-07 and are better. The window went by
unused at the 2.8.0 publish earlier the same day --- the second release it had
missed --- so the edit is now **in the tree**, where a cut cannot forget it:

* description -> `a few HTML attributes that let AI agents, voice runners, RPA
  bots and screen readers drive any web UI by name instead of by CSS selector`
* keywords -> the 20 of the GitHub showcase: `nac-spec`, `nac3`, `nac`,
  `native-agent-contract`, `agent-protocol`, `ai-agents`, `agentic-ai`,
  `browser-automation`, `web-automation`, `ui-automation`, `rpa`, `voice-ui`,
  `screen-reader`, `a11y`, `accessibility`, `semantic-html`, `html-attributes`,
  `ui-contract`, `specification`, `yujin`

**(b) The post-publish retry window --- PND-150, applied 2026-11-27.**
`postpublish` gave up after **40 seconds**. npm now processes a publication
asynchronously and says so in its own output ("Your package is being processed
and may take a few minutes to become available"), so on 2026-11-27 the publish
succeeded and `postpublish` exited 1 anyway, reporting "the registry does not
publish @nac3/runtime@2.8.0". A false red, at the one irreversible step of the
release --- which is how a lock gets switched off within the week. The window is
now **ten minutes** (`--retries 40 --retry-delay 15000`), and when it does run
out the refusal names what it waited, says the asynchronous window is the
likelier explanation, points at `npm run verify:npm` for later, and says what
must NOT be done: publish again. Four assertions in
`scripts/test-npm-publication-gate.mjs` case 9 lock that text; they were red
before the sentences existed.

**What this does to the delivery contract, measured rather than assumed.** The
tree now differs from the published 2.8.0 inside `runtime/`, which is the first
thing `verify-npm-publication.mjs` is asked about. The two witnesses answer
differently **on purpose**, and both answers are right:

* `npm run check:npm` (`--mode release --witness-release`) -> **green**, because
  it witnesses the tree AT THE RELEASE COMMIT: "25 of 25 published files
  identical to the repository, 0 differing lines". This is the one in the chain,
  and the one that answers "is the published package the tree it was cut from?"
* the same script with **no witness flag** -> witnesses the WORKING tree, and
  prints "The published npm package is NOT this WORKING TREE ... Any line
  `runtime/` has gained since 2.8.0 was cut appears here as a divergence and is
  not one", **exit 0**. It explains itself and does not cry wolf. Worth knowing
  before reading it as a problem: an earlier draft of this runbook claimed it
  would report a difference and that was the stated reason for not applying
  (a) --- measured, it does not.

## 0.1 AFTER the publish succeeds: tag the release commit

The runbook already says this at the bottom and it had stopped happening: of the
five versions published since May, **only 2.8.0 has a tag**. A published version
with no tag cannot be located in the history by anyone who starts from npm.

```bash
# The tag goes on the RELEASE COMMIT -- the tree that was really published --
# which is the one verify-npm-publication resolves as its witness, NOT main's HEAD:
node scripts/verify-npm-publication.mjs --mode release --witness-release   # prints it
git tag -a v<version> <release-commit> -m "..."
git push origin v<version>
```

---

## Pre-flight (do once)

### A. Check npm session

```bash
cd /c/nac3-bench/vendor/nac-spec/runtime

# Are you logged in?
npm whoami
```

Three possible outcomes:

- **Prints a username (e.g. `yujin-npm`)**: you're logged in. Skip to "Verify package access" below.
- **Prints `npm ERR! code ENEEDAUTH`**: not logged in. Run:
  ```bash
  npm login --scope=@nac3 --auth-type=web
  ```
  Browser opens. Sign in. 2FA prompts (you have 2FA on the account per
  the original PUBLISH_INSTRUCTIONS). Close the tab when it says
  "you can close this tab". Re-run `npm whoami` to confirm.

- **`npm ERR! code E404` on the registry**: someone changed the
  registry config. Reset:
  ```bash
  npm config set registry https://registry.npmjs.org/
  ```

### B. Verify the @nac3 scope exists + you have publish access

```bash
npm access list packages @nac3 2>&1 | head -10
```

If empty / 404:
- The `@nac3` org doesn't exist yet, OR you're logged in to the wrong account.
- Create the org at https://www.npmjs.com/org/create with slug `nac3`,
  free tier (unlimited public packages).

If listed and shows `@nac3/runtime`: existing package. You'll bump its version.

If listed but no `@nac3/runtime` yet: this is the first publish.

---

## Publish (the actual command)

```bash
cd /c/nac3-bench/vendor/nac-spec/runtime

# 1. Final sanity check
cat package.json | grep '"version"'
# expect: "version": "2.3.0",

cat dist/nac.cjs | grep -E "version: *'2\." | head -2
# expect: version: '2.3.0',
# expect: spec_version: '2.3',

# 2. Dry run -- review the tarball contents
npm publish --dry-run --access public
# Inspect the file list at the bottom. Should include:
#   dist/nac.{cjs,mjs,browser.js,d.ts}
#   dist/nac-v2-extensions.{cjs,mjs,browser.js,d.ts}
#   dist/nac-chat-client.{cjs,mjs,browser.js,d.ts}
#   dist/cli.js + dist/cli-lint.mjs
#   package.json + README.md + LICENSE + SPEC.md + CHANGELOG.md
# Tarball size ~ 332 kB (verified 2026-05-20).

# 3. THE PUBLISH (irreversible).
npm publish --access public
# You'll be prompted for 2FA code. Enter it.
# Expect: + @nac3/runtime@2.3.0
```

---

## Post-publish verification

```bash
# 4. Confirm npm has it
curl -sS https://registry.npmjs.org/@nac3%2Fruntime | jq '.["dist-tags"]'
# expect: { "latest": "2.3.0" }

# 5. Install from a clean dir as a smoke test
cd /tmp && rm -rf npm-smoke && mkdir npm-smoke && cd npm-smoke
npm init -y >/dev/null
npm install @nac3/runtime
node -e "console.log(require('@nac3/runtime/package.json').version)"
# expect: 2.3.0
```

---

## Git tag (after npm publish succeeds)

```bash
cd /c/nac3-bench/vendor/nac-spec

# Find the commit that the tag should point at (current main HEAD).
git log --oneline -1

# Create the tag at HEAD.
git tag -a v2.3.0 -m "release: @nac3/runtime@2.3.0 -- benchmark + syncPlugin + plugin-id"

# Push the tag.
git push origin v2.3.0

# Confirm on GitHub:
# https://github.com/yujinapp/nac-spec/releases/tag/v2.3.0
```

The tag matches the runtime commit. The `BENCHMARK_PROVENANCE.md`
already documents the equivalence.

---

## Optional: create a GitHub release

After the tag is pushed, GitHub shows `Draft a new release` on the
releases page. Title: `v2.3.0 - 600-run benchmark + syncPlugin`.
Copy the v2.3.0 entry from `runtime/CHANGELOG.md` into the body.
Click "Publish release".

This is cosmetic but it's what adopters scroll through on GitHub.

---

## If something goes wrong

| Symptom | Likely cause | Fix |
|---|---|---|
| `403 Forbidden` | No 2FA, or wrong account | Enable 2FA at npmjs.com, login again |
| `402 Payment Required` | Scope private by default | Already handled by `--access public` flag |
| `E403 You cannot publish over previously published versions` | Version already taken | Bump `package.json` "version" to `2.3.1` and retry |
| `EOTP` (one-time password) | 2FA token expired between dry-run and publish | Re-enter, no other action needed |
| Tarball includes node_modules or .env | `files` field in `package.json` is broken | Check `package.json` "files" array, should list only what you want shipped |

---

## After publish, do NOT forget

1. Update the landing's npm-install command if it pins a version.
   Currently `index.html` says `npm install @nac3/runtime` (no pin) -- fine as is.
2. Announce in `#nac-spec` or wherever you announce.
3. The benchmark page already documents the manifest checksum and
   provenance; no changes needed.

---

## TL;DR copy-paste sequence

```bash
cd /c/nac3-bench/vendor/nac-spec/runtime
npm whoami                           # confirm logged in
npm publish --dry-run --access public  # review
npm publish --access public          # ship it (2FA prompt)

cd ..
git tag -a v2.3.0 -m "release: @nac3/runtime@2.3.0"
git push origin v2.3.0

curl -sS https://registry.npmjs.org/@nac3%2Fruntime | jq '.["dist-tags"]'
# expect: { "latest": "2.3.0" }
```

Five commands. Roughly 60 seconds wall-clock once authenticated.
