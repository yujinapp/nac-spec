# STATUS -- nac-spec (NAC3), living state

**Refreshed: 2026-11-28** by Forge (sections 1 and 2 -- the **2.9.0 release
DELIVERED by both doors**: signed, deployed and published, and both verified from
outside rather than deduced). Before that, 2026-11-27: the 2.8.0 release; owner
decision D-29, which emptied the ladder; and the 2.9.0 cut. Every other section still
carries its own measurement date).
Map: `docs/SEMANTIC_TREE.md` · Discrepancies: `docs/DISCREPANCIES.md` ·
Owner's decisions: `docs/DECISIONS.md` ·
Contract: `docs/WORKING_AGREEMENT.md` · Session bootstrap: `CLAUDE.md`.

This file is the **state**, not the story. Every number below was produced by
running the command next to it on the date next to it. A number with no command
and no date does not belong in this file (working agreement rules 5 and 14).

---

## 1. What is published right now

**Read the first two rows together.** As of 2026-11-28 00:45 UTC they say the
same thing -- **tree, registry and live site all 2.9.0** -- and this time it is
not a few-hour coincidence: the owner signed the contract index that night, the
push deployed it, and the package went out behind it. The distance between the
tree and the two channels is **zero**. What the two rows still have to say,
because it is the thing a green deploy does not prove, is WHERE each number was
measured: both doors were read from the owner's machine, and the CI prober can be
withheld by the host (PND-157, PND-158). The
two exit gates of `CLAUDE.md` section 2 both coincide with the tree, and both
were verified from the outside rather than deduced.

| Thing | Value | How it was checked |
|---|---|---|
| Authoritative version IN THE TREE | **2.9.0** (2026-11-27, the evening cut: the document vocabulary of PND-152 and the lint that follows a `<script src>`, PND-153) | the `version:` constant of the `NAC` export at the end of `js/nac.js`, line 10216 |
| Last version PUBLISHED to npm | **2.9.0**, published **2026-11-28 00:45 UTC** with the `latest` tag, and **verified back from the registry**: 29 of 29 files identical to the tree, 0 differing lines, tarball bytes matching the integrity the registry declares (685861 bytes). Two things about HOW it got out, and neither is cosmetic. (a) **CI tried first and could not**: the `publish-npm` job of D-32 ran for the first time in its life, did everything of its own correctly (asked the registry, resolved the `release(2.9.0)` commit, ran the whole battery in `prepublishOnly`, built the 29-file tarball) and the registry answered `npm error 404 Not Found - PUT https://registry.npmjs.org/@nac3%2fruntime` -- which is what npm answers when the token cannot WRITE that package, deliberately, so as not to reveal that it exists. The token needs read AND write on `@nac3/runtime`; **PND-067 stays open on the token, not on a decision**. So it was published by hand, by the path `runtime/PUBLISH_INSTRUCTIONS.md` keeps for exactly this day. (b) **npm accepted it and took 21 minutes to serve it** ("your package is being processed"), so the post-publish gate waited its 10 minutes, went red, and said the right thing rather than guessing: do not republish, wait and run `npm run verify:npm`. Which is what happened, and it passed. Previously: **2.8.0**, published 2026-11-27 17:22:55 UTC. Measured the same evening: rebuilding `runtime/dist/` on this machine moves **zero bytes** against the committed copy, which is what makes a build on the runner comparable at all -- but the equality ACROSS the two platforms is decided by the post-publish gate inside `npm publish`, not by this line, and the first automated publication is the first time it will be asked. **2.7.0 was never published** and never will be: it was cut, it grew, and it was folded into 2.8.0 before any `npm publish`. The distance between the tree and the channel is **zero** for the first time in sixteen days | `npm view @nac3/runtime version` -> 2.8.0; `npm view @nac3/runtime time`; and the lock itself, `node scripts/verify-npm-publication.mjs --mode release`: "tarball bytes match the registry integrity (658342 bytes)", "25 of 25 published files identical to the repository, 0 differing lines", "The published npm package is this tree" |
| Spec version | **2.9** -- moved with the runtime minor (this repository aligns the two rather than inventing a second convention). 2.7 carries the probe semantics of 10.1, the `label_i18n` fallback chain of 4.3, the corrected 15.9 timeout and the closed question of 13, the surface doors of 15.12 (D-25) and the headless profile of 19 (D-26); **2.8 adds the closed vocabulary** -- 65 roles in section 1, 7 legacy spellings in 1.5, `register_role` in 1.4 and the 131 events of 6.4 (D-27, D-28) | `SPEC.md` line 3, `npm run check:version` -- 23 slots agreeing |
| Why a minor and not 2.6.1 | 2.6.1 was staged on 2026-11-24 and **never published**. The release then grew two new `validate_global` finding codes -- and 10.1 publishes that new codes arrive only in minor bumps -- plus six new runtime functions. Renumbered before any `npm publish` | `runtime/CHANGELOG.md` 2.7.0, `docs/DECISIONS.md` D-17 |
| Site | `https://yujin.app/nac-spec/` serving this tree, **under the mount `/nac-spec/`, which is a written rule** (owner decision D-02). **The tree at 2.9.0 IS deployed**, 2026-11-28: run `46091716340` on commit `e6b05c6`, **all three jobs green** -- the Windows battery, the deploy with its seven browser steps, and the npm publisher, which printed its normal path in CI for the first time ("2.9.0 is already on the registry: nothing to publish") after the hand publication. **Three runs died before it and the host caused two of them**, which is the thing to know about this door: `46084830967` (23:52) failed closed on a correct tree because the prober read a bot challenge as "the host serves DIFFERENT bytes" (fixed in `8b5b01c`); `46087069550` (00:17) deployed fine and its publish job hit `404 Not Found - PUT` from npm, a token without write; and `46090510278` (01:00) is where the **fix was measured in production** -- the host withheld the HTML and all three pinned scripts, the step printed "NOTHING was read from this vantage" instead of six false refusals and the deploy went on, and then the host escalated to a flat **403** on `api/index.json` one second later, which the contract verifier read as "there is no published contract API" (fixed in `e6b05c6` with a control request against the base). Earlier: 2.8.0 deployed 2026-11-27 by run `46038152983` on commit `988b4d9`. Two runs died before it, both **closed** -- no `rsync` ran and the live site kept serving the previous tree: first the `ubuntu-latest` label rotated to Ubuntu 26.04 and Playwright 1.60 refuses it (the runner is now pinned to 24.04; **PND-147** registers that the pin expires and nothing warns), then a real one-platform defect of the package that this Windows machine could not see (**PND-148** registers that nothing runs the battery on both platforms) | probed from the outside, not deduced: the full external smoke from the owner machine, 2026-11-28 00:50 UTC: 13 of 13 OK, "The host is serving this tree" -- the page (111944 bytes), the `v2.9.0 - stable` badge, the three SRI pairs, the immutable path served, the 15 limits ids and the two licences. `node scripts/check-mount-path.mjs` -- green 2026-11-27 |
| Contract API | `api/latest/` mirrors **2.9.0** (stable), head `sha384-ym0DA2AZ95nC...`, **signed by the owner** 2026-11-27 23:42:33 UTC with the key `nac3-contract-2026` -- which that same night became an **encrypted** key (D-33), same key material, so nothing rotated and every earlier signature still verifies. Verified from outside, against the SITE, from the owner machine 2026-11-28: chain recomputes over 9 entries, 27 artefacts match over the bytes the server sent, the latest pointer agrees, the signing key matches the independent witness and the signature verifies over the SERVED index. The previous head was the 2.8.0 `sha384-SXMXI/DYUS5h...`, **signed**: the owner signed it on the morning of 2026-11-27, which closed **PND-119** -- the single red this chain had carried since 2026-11-11. Until the deploy landed, the live endpoint still served the 2.6.0 chain, so `verify-contract-api --expect-head-from-repo` was failing against the SITE for the right reason | probed from the outside: `curl https://yujin.app/nac-spec/api/latest.json` -> `chain_head sha384-SXMXI/DYUS5h...`, the exact head the repository expects. `node scripts/build-contract-api.mjs` -- green |
| Pinned runtime copies | `js/2.5.0`, `js/2.5.0-alpha.5`, `js/2.5.1`, `js/2.5.2`, `js/2.6.0`, `js/2.6.1`, `js/2.7.0`, `js/2.8.0`, each with its SRI hash. **Two of the eight are frozen copies of versions that were never published**: `js/2.6.1` and now `js/2.7.0` | `js/integrity.json`, `npm run check:integrity` -- green 2026-11-27 |
| Last commit on `main` | `92d47ac` (2026-11-27, owner decision D-29: the Urazuke ladder parked). 204 commits on `main`, 1277 tracked files | `git log`, `git rev-list --count main`, `git ls-files` |
| Deployed surface | 40 files fewer per deploy since 2026-11-25: `/e2e/` and `/packages/` are excluded (PND-075). Three of them were HTML pages reaching the live server -- a CLI fixture and two source entries of the demos | `.github/workflows/deploy.yml`, step *Stage files for upload* |

---

## 2. The chain (which is the characterization battery -- there is no test environment)

Measured 2026-11-27 on the DELIVERED 2.8.0 tree -- deployed and published -- every
command run. The rows that still say 2026-11-25 carry that date on purpose.

| Gate | Command | Last result |
|---|---|---|
| Full pre-push gate | `npm run check:release` | **58 of 58 green, EXIT 0** 2026-11-28, run end to end four times that night on the delivered 2.9.0 tree -- the last at 01:08 UTC with both halves of the PND-157 fix in it. One of those four was **red for a real reason worth keeping**: the npm gate refused the published tarball against the `release(2.9.0)` commit of the afternoon, because the round of D-30 to D-34 had moved `runtime/` after that cut (the four MCP interop entries of D-31, plus SPEC, CHANGELOG, README and the contract head). What was published is what the owner decided; what was stale was the WITNESS, re-cut as `3538412`. Nothing warns about that window before publishing -- **PND-159**. It is the second time this chain has had no red, and what closed the last one is what closed it in the morning: the owner signed the contract index. Previously **57 of 58 steps green, 1 red, 7 min 0 s** 2026-11-27 21:14 UTC, on the 2.9.0 cut AFTER the round of D-30 to D-34, run **step by step** (a throwaway runner that splits the script on `&&` and runs each step on its own -- the chain is joined by `&&`, so a red HIDES the steps behind it). The one red is step 15, `build-contract-api.mjs`: the **signature of the contract index**, stale because D-30 edited the normative text and the normative text is one of the inputs of the contract chain. The two steps that took the chain from 56 to 58 are of that round and both are the red of their own gate: `test-contract-signing-key.mjs` (30 assertions, the red of `--encrypt-key`, D-33) and `test-npm-publish-ci.mjs` (23 assertions against a local registry, the red of the publisher, D-32). Previously: **55 of 56 steps green, 1 red, 5 min 51 s** 2026-11-27 19:50 UTC, on the 2.9.0 cut, run **step by step** rather than end to end. The one red is the **signature of the contract index**, which is the owner's act and the normal shape of a release cut here: a cut moves the chain, and a signature is the one thing a build cannot produce for itself (`node scripts/sign-contract-api.mjs --sign`). The chain grew from 51 to 56 steps the same day: the runner pin gate and its red (PND-147), the sitemap gate and its red (PND-063), and `build-sitemap --check`. Three reds found during the cut were fixed in it and are green on their own: the version slot the new documentation comment introduced (a literal version in a generator is forbidden, and that IS the N-17 root cause), its gate's suite, and the receipt of SPEC 1.4, whose assertion had the role count typed by hand. Earlier the same day, before the cut: **51 of 51 steps green, EXIT 0, 4 min 11 s** 17:33 UTC, run end to end AFTER the publish. **It is the first time this chain has had no red**, and what changed is not the tree: the owner signed the contract index that morning (PND-119), and a signature was the one thing a build could never produce for itself. Because the chain is joined by `&&`, that single red had been HIDING the 25 steps behind it -- they had to be run one by one to be counted at all. Earlier the same day: **47 of 48 green, 1 red** 2026-11-27 (the red is the contract signature, PND-119, and nothing else; the six steps added since the 42 are the brownfield browser check of PND-135, the Leaflet demo of PND-130 -- which was not in the chain and is the lesson of PND-124 -- the red of the link normalizer of PND-126, and the two vocabulary gates of 2.8.0 with their reds). Previously **41 of 42 green** 2026-11-25, RE-MEASURED after D-26 -- the red is the contract signature (PND-119) and nothing else. D-26 added no step: it grew the surfaces gate from 71 to 94 checks and its red suite from 20 to 29 cases, and it moved three dated numbers (the section count of the spec, the runtime battery, the contract head), each of which a gate then checked. FOUR steps joined the chain earlier that day: two with owner decision D-24 (the docs publication gate and its red) and two with D-25 (the surface doors gate and its red). The chain is joined by `&&`, so the red HIDES everything after it: the 42 were run one by one to get this number |
| Runtime suites | `npm --prefix runtime test` | **green** 2026-11-27 on the 2.9.0 cut -- **38 suites, 1573 assertion lines, 0 failing**, and green on **both platforms** for the first time: the deploy now depends on a `battery-windows` job (PND-148, owner decision D-30), so a defect that only shows on one platform stops a release instead of reaching an adopter. The 32 lines it grew are the `<script src>` family of PND-153 and its two new red mutations. It was **38 suites, 1541 assertion lines** (`grep -cE "^(PASS|RED)"` over the battery output). It was **35 suites, 1149** on 2026-11-25; the three that joined are `role-vocabulary` and `autoregister-roles` (the 2.8.0 vocabulary, D-27/D-28) and the thirteen assertions PND-145 added to `lint-rules`, whose last three are red mutations of the three mechanisms that decide what counts as a call. Plus four suites that print only their own total (150 more). The count is the PASS/RED lines the battery prints; the badge said 565 earlier, which was a stale number from a smaller surface. The 34th suite is `undrivable-gate`, added with the field it locks; the 35th is `headless-profile` (D-26), **74 assertions of which 13 are red mutations** -- each lock of SPEC 19 seen failing against a runtime mutated in memory, in a sandbox with NO document at all (the harness learned a `headless` option, because a stub that answers "no elements" is still a document and the thing under test is the absence) |
| New suites of 2.7.0 | `test:hmac`, `test:source`, `test:frozen` | **green** -- 60 + 27 + 39 verifications, **27 mutants confirmed red** between them |
| Global validator gate | `npm run test:validate-global` | **green** -- 56 verifications, 11 of them red cases, 7 buckets provoked by one fixture |
| CLI conformance levels | `npm run test:cli-levels` | **green** -- 42 verifications in a real browser, including two cases that could not exist before 2.7.0: a page that signs its manifest makes the first requirement of level 3 **pass**, and a page whose actions are links is no longer failed for a completion event a navigation cannot emit |
| The landing's own level | `node runtime/dist/cli.js validate <url> --drive` | **NAC3 Conformance Level 2**, re-measured 2026-11-25 after `undrivable_until` (D-20). It reported level 1 before the two section-8 sentences were corrected (audits N-37 / N-38). **L3-4bdc1b16 now PASSES**: "0 findings of any severity (probed ...; 7 declared-and-gated element(s) were reported outside the findings, each naming the id that opens it)" -- the seven chat ids declare the toggle that opens them, so a gated panel stopped being a defect. ONE machine-checkable requirement still fails at level 3, L3-cc540e31: no manifest carries a provenance block. That one is not an oversight -- a public page with no tenants has no tenant secret to sign with, and putting one in the page source would be theatre |
| Published-package lock | `npm run check:npm` | **green** 2026-11-27, and for the first time it is comparing against something real instead of reporting an empty channel: it fetches the tarball back from the registry, checks its bytes against the integrity the registry declares, unpacks it and compares every file in BOTH directions -- "witness: the release commit for 2.8.0 (`988b4d9`)", "tarball bytes match the registry integrity (658342 bytes)", "**25 of 25 published files identical to the repository, 0 differing lines**". On 2026-11-25 the same command said only "the npm channel has nothing to contradict: 2.7.0 is not published yet". Its red proof `npm run test:npm-gate` refuses every case. **Read the witness, not the version**: with `--witness-release` the lock compares the published tarball against the tree AT THE RELEASE COMMIT, which is what lets work continue after a release without the lock going red; the same script without that flag witnesses the WORKING tree, and those two answers diverge the moment anyone edits a file that ships inside `runtime/` |
| Spec translations | `npm run stats:translations` | **green** 2026-11-27 -- canonical **506 units / 107 sections**; all nine locales 506/506, 107/107, no orphans. The 2.9.0 cut added five units (the **Document** group of SPEC 1.2) and moved two (the version header and the list of 6.4): the five were translated into the nine languages in the same commit, and the two that already existed were PATCHED over the previous translation read from git rather than retyped, so no line of a paragraph that did not change could be lost. It was **383 / 101** on 2026-11-25. It was 344/93 earlier the same day (and 307/86 before that); owner decision D-26 added section 19 with its five subsections, 15.12.7 and 11.1, and **the nine stores followed in the same commit**: 45 new units each, six orphans dropped, identities checked by the project's own comparator. Before that, owner decision D-25 added 15.12 and its six subsections, and **the nine stores followed in the same commit**: 39 new units each (the seven new sections plus the two header units the decision reworded), translated, identities checked by the project's own comparator, two orphans dropped. `scripts/test-spec-translations.mjs` carries the section count as a DATED measurement rather than deriving it, so growing the spec is a deliberate edit where someone has to decide whether the nine follow |
| Integrity, stylesheets, mount path, version coherence, contract surfaces, landing i18n, translation banners, code hygiene, chain coherence | each in `check:release`, each with its own red proof | **green** 2026-11-25 |
| Page id gate | `npm run check:page-ids` | **green** 2026-11-25 with an **EMPTY exemption list** -- 298 pages covered, 31237 ids, every one resolving to a single element. It was born the day before with 26 declared offenders and "129 ambiguous elements"; re-measured against a real browser, four of those pages never had the defect (the scanner was reading escaped code samples and `querySelector` strings as markup) and the other 22 were fixed by `scripts/normalize-page-ids.mjs`, 237 ids renamed, first occurrence of each untouched (D-22) |
| Scanner-vs-browser parity | `node e2e/page-ids-browser-parity.mjs` | **green** 2026-11-25 -- 287 pages loaded in a real browser, **32498 painted ids**, agreement in both directions: no ambiguity the scanner reports is absent from the DOM, and no ambiguity the DOM has is missed. This is the instrument that measures the claim a regex over HTML can only approximate. Browser gate, like the other five |
| In-tree link lock | `npm run check:tree-links` | **GREEN** 2026-11-25 -- 326 pages, 1779 in-tree references, every one resolving. It was 57 references across 21 missing targets on 2026-11-07; it is now **inside `check:release`**, which is what PND-085 asked for |
| The five browser gates | `test:limits`, `test:landing-contract`, `test:snippet`, `test:fill-setter`, `test:translations` | **green** 2026-11-25, run by hand on Windows -- **and they run in CI too**, since 2026-11-24 (TF-C07): `.github/workflows/deploy.yml` installs Chromium and runs all five plus the runtime battery and the CLI level gate, before the upload. That closes **PND-049**, which this file claimed was still open until it was measured today |

| Section 15 against a real app | `npm run demo:v26-leaflet-plugin` | **green 38/38, ten runs in a row** 2026-11-27, runtime 2.8.0, Leaflet 1.9.4. It was **2 green of 8** on 2026-11-25 and **5 of 8** on 2026-11-27 before the fix: **PND-130**, now closed, and the diagnosis in that item was incomplete in both halves. (a) THE TIMING. The three E-5 assertions were not rAF-dependent in the end: Leaflet **drops a `setView` issued while it is animating a zoom**, silently and reporting success (`_tryAnimatedZoom` opens with `if (this._animatingZoom) { return true; }` and `setView` takes that `true` for "moved"). Instrumented: the map arrived at E-5 with the animation of the previous step still running -- `NAC.expect` had confirmed the zoom VALUE, which is correct, and the library keeps animating after setting it -- the move never happened, and the three assertions reported a **protocol** failure for a viewport that had never changed. The runner now waits for the library to go QUIET on its own public events before touching it, and the **38th assertion is that precondition**: that the map really moved. Measured which half carries the weight: with either wait in place the demo is green three runs of three; with **both** removed it is red three of three. `animate:false` on the move is defence, not a lock -- removing it alone changes nothing. (b) THE NETWORK. This machine is **not** offline: unpkg answers and the library under test really loads. What fails is `tile.openstreetmap.org`, 16 requests a run, and the runner now **serves every tile itself** from a 1x1 PNG in its own bytes (54-63 a run). So the correction to D-25's "the three need no network" is narrower than that item assumed: this demo needs a network **for the library**, by design -- a local copy of Leaflet would be a different claim -- and **not** for the map. The published page keeps the real tile layer, because that page is what an adopter copies. And it is **in the chain** now (`check:release` + the workflow), which is the lesson of PND-124: the only receipt against a third-party library was the one nobody ran. |
| Surface doors (D-25 + D-26) | `npm run check:surfaces` | **green** 2026-11-25 -- **94 checks**, up from 71 when D-26 filled the seventh row. It is the only machine-readable producer of which surface enters by which door, and it compares that table against SPEC 15.12, **the seven normative sections of the two doors the voice surface enters by (19 and its five subsections, plus 11.1)**, the landing page, the ten catalogues, the decision log, four reference plugins, the receipt each landing card QUOTES against the runner that produces it, and the figures the comparison paragraph quotes from the bench data. It also refuses a tree that brings back any of the **three sentences D-26 replaced** -- the ones that defined this protocol as markup over a document. Its red is `npm run test:surfaces-gate`, **29 of 29** cases, each planting one real violation in a copy of this tree -- including the control case that asserts the untouched copy is green |
| Section 15.12.1 against a virtualised grid | `npm run demo:v27-virtual-grid` | **green 29/29** 2026-11-25, runtime 2.7.0, no network (the virtualiser is written by hand). The receipt that the most common surface in business software has an answer: with row 4000 unmounted `NAC.click` fails closed and the runtime does NOT scroll on the user's behalf, `plugin.row_not_materialized` is distinguishable from `plugin.row_not_found`, materialisation is the adopter's own idempotent verb, a name taken before the scroll works again after it, and a row-scoped observer is refused without `root` and fires with one. Every assertion reads the application's own state, not the protocol's bookkeeping |
| Sections 15.12.2 + 15.12.4 against a media player | `npm run demo:v27-media-player` | **green 25/25** 2026-11-25, runtime 2.7.0, no media file (the WAV is synthesised in the page). The receipt for the continuous-space rule: the instant travels as an argument with its unit and range, the seek resolves only AFTER the element's own `seeked` event (the ORDER is asserted, not just the outcome) and inside the declared 0.25 s tolerance, two reads of a moving value really differ, and the browser's native control bar is **measured** at zero addressable nodes rather than claimed |
| Conformance decided without a browser | `node runtime/dist/cli.js validate <page> --harness --requirements` | **5 of the 11 requirements decided, 6 declared with their reason** 2026-11-27 (PND-141, PLAN_LUNES). The CLI had two modes and answered `NOT DECIDABLE IN THIS MODE` for a directory -- correct reasoning, conclusion too strong: between reading bytes and driving Chromium is the rung this project already built eighteen times, the runtime mounted in Node. The new mode parses the markup, loads the runtime, RUNS THE PAGE SCRIPTS in a sandbox with no network, and reuses the browser mode's own observer and decider table (exported, not copied). What it does NOT claim is the point: three requirements are a human judgement, two are behavioural, and one -- `validate_global({probe: true})` -- is declared undecidable HERE because a synthesised document answers reachability however its stub decides, so deciding it would be measuring the stub. **A mode that decided 11 of 11 would be lying about at least one**, and the one it would lie about is `isTrusted`. Decides in both directions: an advertised id nothing paints makes the click requirement FALSE without driving anything. Three fixtures as controls, 45 assertions, 5 mutations caught |
| Section 1.4 against a page that declares its own role | `npm run demo:v28-register-role` | **green 32/32** 2026-11-27, runtime 2.8.0, no network. The receipt `register_role` shipped without (**PND-132**, closed): the API had 68 assertions over a stub DOM and no demo on a page. A Gantt widget declares `gantt-bar` at runtime and in `nac3.roles.json` beside its markup, and the runner drives the three bars one by one -- each confirms with `nac:gantt:bar_moved` in milliseconds instead of timing out on the `action` family, and the application's own state moves. It runs the BUILT CLI over the demo directory to check the two declarations agree, then copies the directory without the JSON and checks the validator refuses: a pass that cannot fail is not a receipt. Five refusals exercised in the browser. **And writing it found a defect in the shipped validator**: the lint looked for `nac3.roles.json` at the lint ROOT only, while 1.4 says "next to the markup" -- so linting a PARENT (which the battery does, `nac validate demos`) reported every `register_role` in the tree as undeclared, at `error`, over a registry beside the page. Fixed: the registry is the chain from the root down to the file, nearest wins |
| Section 19 + 11.1 with no document at all | `npm run demo:v27-headless-voice` | **green 35/35** 2026-11-25, runtime 2.7.0 loaded from `runtime/dist/nac.mjs` (the published entry, not the source), **no browser, no network, no microphone**. The only reference plugin that must NOT run in Chromium: the absence of a screen is the surface under test, and the runner asserts that premise first (`typeof document === 'undefined'`) and MEASURES it last (no file of the demo touches `document` or `window`, comments stripped). It books an appointment end to end from four utterances, refuses a call whose provenance nobody could receive BEFORE the effect, and proves the eight DOM primitives now refuse with `no_document` instead of a `ReferenceError`. The receipt of a screenless run is a transcript plus an audit trail, not a screenshot |
| Protocol vs screenshot agents | `npm run bench:screenshot` | **measured** 2026-11-25, raw data in `bench/screenshot-vs-protocol.json` and linked from the landing. Opening row 4000 of the 10,000-row grid: the protocol **3 steps, 2,701 bytes read, 5 ms**, confirmed by reading the app's own state; the pixel path **261 frames, 300.7 megapixels, 19.5 s of capture alone** (the loop runs for real, with the DECIDING step replaced by ground truth, which understates the pixel cost). Where screenshots WIN, with its number: **76 of 76** interactive elements of the landing carry a name and a camera sees all 76 -- that is **2026-11-27**, closing PND-128. It was **36 of 73** on 2026-11-25, and the gap was the item: the bench COUNTED and nobody had LISTED, so the thirty-seven were listed in a browser first. The classification corrected the item's own guess -- none of them was chrome of the chat widget; all thirty-seven were this page's own header, language selector, card calls to action, builders links, governance pair and footer -- and once listed the decision was the easy one: the landing of a protocol about discoverability names everything a reader can touch. The total is 76 and not 73 because the page grew between the two measurements. The ARGUMENT the figure serves did not change, and the prose now says so in all ten locales: a camera needs no cooperation from any author, and naming all of them was a decision about THIS page. Frame instability came out **1 distinct frame of 20** captures of an idle page -- it does NOT support an instability argument in a headless browser, and it is published as measured anyway. What is NOT measured: whether a vision model succeeds, its silent-damage rate and its inference cost (**PND-127**), declared in the data's own `not_measured` section |
| Deploy staging list | the `rsync` of `.github/workflows/deploy.yml`, dry, against a clean checkout of HEAD | **green** 2026-11-25, re-measured the same day AFTER owner decision D-24 (the whitelist): **901 files** stage, down from **1154** under the old rules -- **253** stop being uploaded, and the diff is exactly 60 files of `docs/`, 70 translated copies under `i18n/<loc>/docs/` and the 123 pilot captures of `evidence/`. Nothing else changed and nothing was added (`comm` both ways over the two staged trees). `rsync` is reachable through WSL, which is what closed a blind spot this file had been carrying. The earlier number on this row was 1182, measured hours before the decision; it is history now. Two findings came out of the first run and both were fixed: `lista-tmp.txt` -- 46 KB of an internal working document, tracked at the root and published at a guessable URL -- was deleted, and `/.forge/` was excluded (D-23) |
| What `docs/` publishes | `npm run check:docs-pub` | **green** 2026-11-25 -- **9 public document families**, 121 files uploaded, 137 withheld, 9 of them still linked from a published page and therefore redirected rather than 404'd. **838** uploaded files read for a personal address: zero. Its red is `npm run test:docs-pub-gate`, **16 of 16** (the first run of it failed for the right reason: the suite's own fixture address would have been published) |
| The `.htaccess` redirect | `npm run probe:htaccess` | **green** 2026-11-25 -- the tree's own `.htaccess` served by `httpd:2.4` in a container, **10 of 10** requests as declared: the landing and the public documents 200, the de-published documents and the pilot captures 301 to the landing, and a missing file OUTSIDE the rule still 404 -- which is the one that would have been easy to get wrong. First time anything in this repository has ever read that file. Not in the chain: it needs a container runtime |

**The blind spot the previous turn declared, closed with a measurement.**
Thirteen entries of `docs/internal/CANVAS_HOOKS_AUDIT_2026-11-11.md` were
reported as delivered and had not been re-measured. They were, on
2026-11-25, against this tree: the six hooks are all in the runtime and
exported (E-1 `list_registered_plugins` + `describe`; E-2 `label` /
`hint` / `params` / `unit` validated per verb and per state; E-3 the
ninth backend `emitter-listen`; E-4 `args_order` plus
`registerApiHandle` for an object that never lands on `window`; E-5
`synthetic-mutation` failing CLOSED on a selector that resolves to
nothing; E-6 the plugin error-code namespace), `NAC.set_source` exists
(D-09), and the whole runtime battery is green. **Twelve of the
thirteen held. The thirteenth did not:** the Leaflet demo that is
PND-095's receipt reported 33 of 37, not 37 of 37 -- see the row above. The count is **38** since 2026-11-27: the assertion added by PND-130 is the precondition of the three that kept flipping.
That is what re-measuring is for, and it is the reason the previous
turn said so instead of counting it as green.

**What "green" does not mean, said once:** the contract signature is a manual
step the owner has to take, so a tree that passes everything above is still
**unpublished and unsigned**. And a correction worth leaving visible: the line
above said the browser gates did not run in CI, which was copied from the
pending item's text instead of measured. The workflow has been running them
since 2026-11-24. Rule 14 exists for exactly this, and this file broke it.

---

## 3. Shape of the repository (re-measured 2026-10-30, `git ls-files`)

| Item | Value |
|---|---|
| Tracked files | 1036 |
| JavaScript sources (`*.js`) | 34 |
| Tooling and tests (`*.mjs`) | 78 |
| PHP reference demos | 13 |
| HTML documents | 308, of which **236** are localised copies under `i18n/` |
| Markdown | 343 total, 53 of them under `docs/` |
| Runtime dependencies | **zero** |
| Root dependencies | `playwright` (dev only) |
| Branches | `main` plus 4; three are 0 commits ahead (history markers), one is stale (H-2) |
| Commits on `main` | 123 |

The previous measurement (2026-10-24, `docs/INITIAL_SURVEY.md` v1) read 914
tracked files; the growth is the per-locale translation store, the new locks and
their red proofs, and the Urazuke documents.

---

## 4. Where the method is

| Item | State |
|---|---|
Re-measured **2026-11-27**, after owner decision D-29. Every row of this section
had been carrying its 2026-10-30 figures, and one of them had become false.

| Item | State |
|---|---|
| Ladder | `WFL-001`, Urazuke for an inherited system, **parked and empty** since 2026-11-27 (owner decision **D-29**, textual in `docs/DECISIONS.md`). Its 25 open rungs were **deleted** from the registry, not closed: none of them had been walked, and a close would have claimed otherwise. The instance is `closed`. Their full text -- including the four history notes of `PND-004`, the only one ever worked -- is archived in `docs/ARCHIVO_URAZUKE_WFL-001_2026-11-27.json`, tracked in git and withheld from the site. The method is not repealed: the switch in *Settings > Urazuke* is still off, D-08 still stands, and `yujin.urazuke.*` / `yujin.evidence.run` still answer "Urazuke is disabled for this Forge" |
| Station N0 (eligibility) | **closed** 2026-10-28 with the owner's GO (`PND-002`, kept) |
| Station N1 (working agreement) | **closed** 2026-10-30; contract v1.2 accepted in full (`PND-003`, kept) |
| Station N2 (the reading) | its five artefacts exist, and its discrepancy ledger is now **13 entries, 12 closed, 1 open**: two by the owner (D-01, D-02), three by his decision D-09, two by the task force under his delegation of 2026-11-24 (D-09 via D-17, D-11 via D-16), and **five more on 2026-11-27** -- D-03 and D-05 by MEASUREMENT, because the state they described had ended, and D-04, D-07 and D-08 under his delegation. The one still open is **D-06**: the spec demands ten languages per label and 46 of the demos' 80 labels carry two. It has never been brought to him | `docs/DISCREPANCIES.md`, measured by parsing its own `Estado` lines |
| Sizing gate (G9) | **missing** -- load-bearing construction is blocked until the owner gives the volumetry, the retention and the hardware envelope. Unchanged since 2026-10-30, and nothing here has needed it: this system keeps no data of its own |
| Open pending items | **20** (`yujin.pending.list`, 2026-11-27 17:28 UTC), down from **44** the same hour. The 24 that left are the 25 deleted ladder rungs minus `PND-149`, the item that recorded the deletion. The previous figure on this row, 45, was 2026-10-30, and its second half -- "25 are the remaining ladder tasks" -- is what D-29 made false |
| Top three by priority | `PND-146` (deliver 2.8.0 -- **done 2026-11-27**, both gates verified from the outside), `PND-067` (publish from CI, needs a repository secret, owner), `PND-056` (the contract signing key has no passphrase, owner). `PND-030` left this row: it was closed on 2026-11-25 |

---

## 5. What is red today, in one list

0. **The staged 2.7.0 is unsigned and unpublished, and that is the top of this
   list.** One command, and it is the owner's: `node
   scripts/sign-contract-api.mjs --sign` (**PND-119**). The private key is not a
   repository secret and lives offline by the owner's own decision (PND-034), so
   CI verifies signatures and cannot make them. Until it is signed, the deploy
   workflow stops at the contract gate.
1. **The npm channel is published by hand.** The lock now refuses a divergent
   publication from three places, so a divergence cannot pass unnoticed -- but it
   can still happen. Needs an `NPM_TOKEN` repository secret (PND-067, owner).
2. **Six of the thirteen discrepancies are waiting for a decision**
   (`docs/DISCREPANCIES.md`, 7 of 13 decided). D-01 and D-02 were decided by the
   owner on 2026-10-30; D-10, D-12 and D-13 were closed by his decision D-09 on
   2026-11-11; and **D-09 and D-11 were closed on 2026-11-25** by the task
   force under his delegation of 2026-11-24 (decisions D-17 and D-16). What the
   first two left open is PND-072 (D-01) and PND-074 plus PND-075 (D-02).
3. **The landing does not declare half of its own surface**: 116 painted ids
   against 50 declared in its manifest (PND-038), and **five** declared actions
   never confirm, so an agent calling them eats a five-second timeout (PND-048 --
   the count was re-measured as five, not six, on 2026-11-24).
4. **The signing key of the contract API lives without a passphrase** on a
   machine where several agent sessions run, so the signature is not technically
   attributable to the owner (PND-056, owner).
5. ~~**The whole of `docs/` is served publicly**~~ -- **closed 2026-11-25** by
   owner decision D-24 (PND-068). Only the documents the site itself points a
   reader at are uploaded; the other 60, their 70 translations and the 123 pilot
   captures stopped going up, the de-published URLs 301 to the landing, and the
   default under `docs/` is now DENY with a gate and its red. **TEN families
   since 2026-11-27, not nine** (PND-126, below). What remains of this shape:
   the root-level names are still excluded by hand, and `scripts/` is published
   whole.
   - **The nine links the decision left behind are repaired** (PND-126, closed
     2026-11-27). D-24's own gate found them: nine links in pages that are STILL
     published, pointing at documents that stopped being, so a reader clicked and
     landed on the home page with no explanation -- better than a 404 and worse
     than an honest sentence. They were two different problems and got two
     different answers. **Eight** were the human-OK checklist, cited in eight
     locales by the accessibility contract AND the coverage matrix as the
     executable form of their MAN column: it is **published** now, the tenth
     family, declared in `sitemap.xml` so "public is what the site signals a
     reader" stays literally true. Measured before publishing it: no personal
     address, no commercial reading, nothing internal. **The ninth** was the May
     launch plan, which carries the owner's personal address and must not be
     published: its sixteen citations (eight locales, `.md` and `.html`) stopped
     being links and became the document's repository path. By a **producer**,
     not by hand -- `scripts/normalize-unpublished-links.mjs`, idempotent and
     re-runnable, with its red at `scripts/test-normalize-unpublished-links.mjs`
     in the chain -- because these manuals have no generator in this repository
     and a hand edit is how the orphaned May translations happened (D-05). The
     HTML repair keeps the element's `data-nac-id` and changes its role from
     `action` to `value`: the id inventory of a published page does not move, and
     the attribute stops promising an agent that something opens. Measured after:
     **10 public families, 137 files uploaded, 121 withheld, 0 of them still
     linked**, and the rewriter reports nothing to do on a second pass. Its red
     found one real defect before the script was believed: a `../../../` that
     climbed out of the repository was being clamped at the root, so a link this
     tree does not own would have been rewritten.
6. **The benchmark numbers have not been re-run** on the current release, and the
   landing says so out loud (PND-040).
7. **Nothing, where this list used to name the browser gates.** They DO run in
   CI since 2026-11-24 (TF-C07) -- Chromium is installed in the deploy workflow
   and all five run before the upload, together with the runtime battery and
   the CLI level gate. PND-049 is closed. The entry stays here, crossed out
   rather than deleted, because the lesson is the one this project keeps paying
   for: the claim was still in this file two tandas after it stopped being
   true, because it was read instead of measured.

---

## 6. How to refresh this file

Run these, in this order, and write what came back with today's date:

```
npm run check:release          # the whole gate, 14 scripts
cd runtime && npm test         # 14 suites; count the PASS lines
npm run stats:translations      # the nine locales, per unit and per section
npm run check:npm              # the published package against the tree of its version
gh run list --limit 1          # the last CI run and its conclusion
git ls-files | wc -l           # the shape of the tree
```

A value that comes back different from the one above is not an error of this
file: it is the new state, and this file is wrong until someone updates it. A
value that **cannot be reproduced** gets retired rather than rounded (working
agreement rule 14).
