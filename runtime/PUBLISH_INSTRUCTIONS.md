# How to publish `@nac3/runtime`

Rewritten 2026-10-28. The previous version of this file described a
one-time first publish from a directory that no longer exists
(`packages/nac/`), at a version that is nine releases old (2.2.0), into
an organisation the package is not published under (`@yujin`). None of
it was true any more. If you are looking for that history, it is in
`git log` -- not here.

Updated 2026-11-27: the package is **no longer published by hand**. The
owner decided criterion 1 of PRE-3 (D-32, "SI"), so CI publishes it --
after the deploy, from the same commit, only when the registry does not
already have that version. What is left for a person is cutting the
release commit and bumping the version. The section "Publishing a
stable release" below is what that now looks like; the manual path is
kept under "Publishing by hand" because a token can expire and a
registry can be down, and the recipe for the day CI cannot do it must
not have to be reinvented.

---

## What is true today

| Fact | Value | Where it is declared |
|---|---|---|
| Package name | `@nac3/runtime` | `runtime/package.json` |
| Version | the single source of truth is `runtime/package.json` | enforced by `scripts/check-version-coherence.mjs` |
| Directory to publish from | `runtime/` | this file's own location |
| Access | public, registry `registry.npmjs.org` | `publishConfig` in `runtime/package.json` |
| Published files | `dist/`, `README.md`, `LICENSE`, `SPEC.md`, `CHANGELOG.md`, `contract-head.json`, `package.json` | the `files` array |
| Licence | Apache-2.0 | `LICENSE` and the dist headers, which must agree |
| Second delivery channel | `https://yujin.app/nac-spec/js/nac.js`, published by CI on push | `.github/workflows/deploy.yml` |

Both channels are part of the delivery contract: the protocol must be
obtainable by `npm install @nac3/runtime` **and** by the script tag, and
both must match this repository after every change
(`docs/ELIGIBILITY.md`, owner answer Q5b).

## The three automatic checks around a publish

You do not have to remember these. They run themselves, and each one
refuses rather than warns.

1. **Before** the publish -- `prepublishOnly` runs the build, then
   `check-version-coherence.mjs`, then the whole runtime test suite. The
   version coherence gate is the lock written after the alpha.5
   incident: the version is declared once and every consumer of it in
   the tree must agree, or the publish does not start.

2. **After** the publish -- `postpublish` runs
   `scripts/verify-npm-publication.mjs --mode post-publish`, which
   downloads the package you just published **back from the registry**
   and compares every file against this tree, plus the tarball bytes
   against the integrity hash the registry recorded. It retries for
   about forty seconds, because the registry takes a few seconds to
   serve a version it has just accepted. If what landed is not this
   tree, you find out immediately, from the same command.

3. **On every push** -- CI runs the same program in
   `--mode release --witness-release`. A version in the tree that is not
   published yet passes with a notice; a version that IS published and
   no longer matches **what the repository declared when it released
   that version** fails the build. The witness is the `release(<version>)`
   commit, not today's tip, because between releases the tree moves on
   and that is not a divergence. If the witness cannot be resolved the
   gate stops rather than guessing. So a divergence cannot sit unnoticed
   between releases, and ordinary work does not turn CI red.

Both modes of the gate, and the eight ways it must refuse, are proven in
`scripts/test-npm-publication-gate.mjs` -- which also runs in CI,
because a gate nobody proved red is a decoration.

## Publishing a stable release

Since D-32 this is four steps and none of them is `npm publish`.

```bash
# 1. The version lives in one place. Bump it there and nowhere else.
#    Everything that repeats it is derived and checked by the gate.
#    runtime/package.json -> "version": "2.10.0"

# 2. From the repository root: the full release chain.
#    Integrity, stylesheets, version coherence, contract API, the
#    translation gates, the live-landing self test, and the npm channel.
npm run check:release

# 3. Sign the contract index (offline key, needs the passphrase since
#    D-33) and cut the RELEASE COMMIT. Its subject MUST begin with
#    "release(<version>)": that is how the post-publish gate finds the
#    tree to compare the published tarball against, and the publisher
#    REFUSES to publish a version that has no such commit.
node scripts/sign-contract-api.mjs --sign
git add -A && git commit -m "release(2.10.0): <what changed>"

# 4. Push. That is the publication.
git push
```

The push runs `.github/workflows/deploy.yml`: the battery on two
platforms, the deploy, and then the `publish-npm` job, which runs
`scripts/npm-publish-if-new.mjs`. That program asks the registry first
and does nothing when the version is already out -- so an ordinary push
is not a publication and is not red either.

To see what it would decide, without publishing:

```bash
npm run publish:npm -- --dry-run
```

### If anything lands between step 3 and step 4

**Cut the release commit again.** Steps 3 and 4 are written as if they
were consecutive, and when they are not, the witness goes stale: the
post-publish gate compares the published tarball against the tree **at
the release commit**, so work that touches what the package contains
after the cut makes the gate report a divergence that is not one. That
happened on 2026-11-28 with the 2.9.0 -- the cut was three hours older
than the tree that really got published, and the gate could only say so
*after* the irreversible act (PND-159).

Since that day it is a lock rather than a habit:
`scripts/check-release-witness.mjs` runs in `check:release` and in CI
before the upload, and `scripts/npm-publish-if-new.mjs` refuses to
publish with a stale witness. It compares the release commit against
HEAD on everything that decides the tarball -- what ships, and what
regenerates what ships (`js/`, `SPEC.md`, the build itself: the publish
rebuilds `dist/`, so a commit touching `js/` alone still changes the
published bytes). It stays silent for a version that is already out, and
for a tree with no release commit.

```bash
npm run check:witness           # what it would say right now
```

## Publishing by hand

For the day the token is expired, the registry refused the automated
job, or a prerelease has to go out off-cycle. It is the same two
commands it always was, and the same checks still run around them:

```bash
cd runtime
npm publish --access public      # prepublishOnly and postpublish run here
```

If the postpublish check printed a red, STOP and read it. It names the
file and the first differing line. A published version cannot be
replaced -- it can only be superseded -- so the fix is a new patch
version, not a retry.

To re-run the post-publish check on its own, from the repository root:

```bash
npm run verify:npm                      # the version in the tree
node scripts/verify-npm-publication.mjs --version 2.5.2 --mode post-publish
```

## Publishing a prerelease

Prereleases go to the `alpha` tag so that `npm install @nac3/runtime`
keeps resolving to the stable line:

```bash
cd runtime
npm publish --access public --tag alpha
```

Promoting one later is a dist-tag move, not a republication:

```bash
npm dist-tag add @nac3/runtime@2.5.3 latest
```

After any dist-tag move, run `npm run verify:npm` again: the tag changes
what adopters resolve, and the gate is what confirms that what they now
resolve is this tree.

## If the publish fails

* **403 Forbidden** -- 2FA not satisfied for this session, or the token
  in use has no write access to `@nac3`. Log in again with
  `npm login --scope=@nac3 --auth-type=web`.
* **402 Payment Required** -- the scope defaulted to private.
  `--access public` is in the command above for exactly this reason.
* **E403 cannot publish over the previously published versions** -- that
  version is already taken. Bump the patch version and start again from
  step 1. Never try to reuse a version number.
* **The postpublish check is red** -- the publication is wrong, not the
  check. Read which file it names. The usual causes: publishing from a
  dirty working copy, from the wrong branch, or without re-running the
  build after a source change.
* **"the registry is unreachable"** -- that is not a divergence and the
  gate says so in those words. Re-run it when you have a network;
  `--allow-offline` exists for deliberate offline work and is never used
  in CI.

## The decision that closed this (D-32, 2026-11-27)

Acceptance criterion 1 of PRE-3 (`docs/PENDING.md`) asked for one build
producing both channels from the same tree, with neither published by
hand. It was open for a month because closing it needed something only
the owner can decide: an automation token living in GitHub.

He decided it, and the token is **granular and publish-only** -- it can
publish `@nac3/runtime` and it cannot do anything else to the account.
It is the `NPM_TOKEN` secret of this repository, read by exactly one
job, `publish-npm`.

What that changes, stated plainly. Before: a divergent publication could
not go **unnoticed** (the publish command reported it, and CI reported
it on every later push) but it could still **happen**, because nothing
prevented a human from publishing at the wrong moment, from a dirty
tree, or from a branch. Now the only publisher is a job that starts from
a clean checkout of the pushed commit, refuses a version with no release
commit, refuses a registry it cannot reach, refuses a registry that is
ahead of the tree, and runs the whole battery before anything leaves the
runner.

What it does NOT change, and this is the part worth keeping straight:
**the contract signing key is still offline and still never a CI
secret** (PND-034 option A). CI can publish a package. It cannot sign a
contract. The two credentials answer different questions, and only one
of them is now in GitHub.
