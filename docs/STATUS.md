# STATUS -- nac-spec (NAC3), living state

**Refreshed: 2026-11-25** by Forge (sections 1 and 2 only -- the 2.7.0 release
staged by the bug task force; every other section still carries its own
measurement date).
Map: `docs/SEMANTIC_TREE.md` · Discrepancies: `docs/DISCREPANCIES.md` ·
Owner's decisions: `docs/DECISIONS.md` ·
Contract: `docs/WORKING_AGREEMENT.md` · Session bootstrap: `CLAUDE.md`.

This file is the **state**, not the story. Every number below was produced by
running the command next to it on the date next to it. A number with no command
and no date does not belong in this file (working agreement rules 5 and 14).

---

## 1. What is published right now

**Read the first two rows together.** The tree and the registry do not say the
same thing today, on purpose and visibly: the work is staged and unpublished.

| Thing | Value | How it was checked |
|---|---|---|
| Authoritative version IN THE TREE | **2.7.0** (2026-11-25) | the `version:` constant of the `NAC` export at the end of `js/nac.js` |
| Last version PUBLISHED to npm | **2.6.0** (2026-11-11) | `node scripts/verify-npm-publication.mjs --mode release --witness-release` -- "the npm channel has nothing to contradict: 2.7.0 is not published yet" |
| Spec version | **2.7** -- moved with the runtime minor (this repository aligns the two rather than inventing a second convention). 2.7 carries the probe semantics of 10.1, the `label_i18n` fallback chain of 4.3, the corrected 15.9 timeout and the closed question of 13, the surface doors of 15.12 (D-25) and the headless profile of 19 (D-26) | `SPEC.md` line 3, `npm run check:version` |
| Why a minor and not 2.6.1 | 2.6.1 was staged on 2026-11-24 and **never published**. The release then grew two new `validate_global` finding codes -- and 10.1 publishes that new codes arrive only in minor bumps -- plus six new runtime functions. Renumbered before any `npm publish` | `runtime/CHANGELOG.md` 2.7.0, `docs/DECISIONS.md` D-17 |
| Site | `https://yujin.app/nac-spec/` serving this tree, **under the mount `/nac-spec/`, which is a written rule** (owner decision D-02). The tree at 2.7.0 is **not deployed yet**: deploy runs on push to `main` | `node scripts/check-mount-path.mjs` -- green 2026-11-25, every page and declaration agrees |
| Contract API | `api/latest/` mirrors 2.7.0 (stable), **7 entries** in the chain, head `sha384-tg8qWxHdYsId...` (it moved on 2026-11-25 when D-26 added four functions to the 2.7.0 surface). **The index is NOT signed for this head**: the last signature covers 5 entries up to 2.6.0 | `node scripts/build-contract-api.mjs` -- one FAIL, the signature, which is **PND-119** and is the owner's offline key |
| Pinned runtime copies | `js/2.5.0`, `js/2.5.0-alpha.5`, `js/2.5.1`, `js/2.5.2`, `js/2.6.0`, `js/2.6.1`, `js/2.7.0`, each with its SRI hash. `js/2.6.1` is a frozen copy of a version that was never published | `js/integrity.json`, `npm run check:integrity` -- green 2026-11-25 |
| Last commit on `main` | `2d745de` (2026-11-25, the section-8 half of tanda 5) | `git log` |
| Deployed surface | 40 files fewer per deploy since 2026-11-25: `/e2e/` and `/packages/` are excluded (PND-075). Three of them were HTML pages reaching the live server -- a CLI fixture and two source entries of the demos | `.github/workflows/deploy.yml`, step *Stage files for upload* |

---

## 2. The chain (which is the characterization battery -- there is no test environment)

Measured 2026-11-25 on the staged 2.7.0 tree, every command run.

| Gate | Command | Last result |
|---|---|---|
| Full pre-push gate | `npm run check:release` | **47 of 48 steps green, 1 red** 2026-11-27 (the red is the contract signature, PND-119, and nothing else; the six steps added since the 42 are the brownfield browser check of PND-135, the Leaflet demo of PND-130 -- which was not in the chain and is the lesson of PND-124 -- the red of the link normalizer of PND-126, and the two vocabulary gates of 2.8.0 with their reds). Previously **41 of 42 green** 2026-11-25, RE-MEASURED after D-26 -- the red is the contract signature (PND-119) and nothing else. D-26 added no step: it grew the surfaces gate from 71 to 94 checks and its red suite from 20 to 29 cases, and it moved three dated numbers (the section count of the spec, the runtime battery, the contract head), each of which a gate then checked. FOUR steps joined the chain earlier that day: two with owner decision D-24 (the docs publication gate and its red) and two with D-25 (the surface doors gate and its red). The chain is joined by `&&`, so the red HIDES everything after it: the 42 were run one by one to get this number |
| Runtime suites | `npm --prefix runtime test` | **green** 2026-11-25 -- **35 suites, 1149 assertion lines, 0 failing**, plus four suites that print only their own total (150 more). The count is the PASS/RED lines the battery prints; the badge said 565 earlier, which was a stale number from a smaller surface. The 34th suite is `undrivable-gate`, added with the field it locks; the 35th is `headless-profile` (D-26), **74 assertions of which 13 are red mutations** -- each lock of SPEC 19 seen failing against a runtime mutated in memory, in a sandbox with NO document at all (the harness learned a `headless` option, because a stub that answers "no elements" is still a document and the thing under test is the absence) |
| New suites of 2.7.0 | `test:hmac`, `test:source`, `test:frozen` | **green** -- 60 + 27 + 39 verifications, **27 mutants confirmed red** between them |
| Global validator gate | `npm run test:validate-global` | **green** -- 56 verifications, 11 of them red cases, 7 buckets provoked by one fixture |
| CLI conformance levels | `npm run test:cli-levels` | **green** -- 42 verifications in a real browser, including two cases that could not exist before 2.7.0: a page that signs its manifest makes the first requirement of level 3 **pass**, and a page whose actions are links is no longer failed for a completion event a navigation cannot emit |
| The landing's own level | `node runtime/dist/cli.js validate <url> --drive` | **NAC3 Conformance Level 2**, re-measured 2026-11-25 after `undrivable_until` (D-20). It reported level 1 before the two section-8 sentences were corrected (audits N-37 / N-38). **L3-4bdc1b16 now PASSES**: "0 findings of any severity (probed ...; 7 declared-and-gated element(s) were reported outside the findings, each naming the id that opens it)" -- the seven chat ids declare the toggle that opens them, so a gated panel stopped being a defect. ONE machine-checkable requirement still fails at level 3, L3-cc540e31: no manifest carries a provenance block. That one is not an oversight -- a public page with no tenants has no tenant secret to sign with, and putting one in the page source would be theatre |
| Published-package lock | `npm run check:npm` | **green** 2026-11-25 -- "the npm channel has nothing to contradict: 2.7.0 is not published yet", and its red proof `npm run test:npm-gate` refuses every case |
| Spec translations | `npm run stats:translations` | **green** 2026-11-25 -- canonical **383 units / 101 sections**; all nine locales 383/383, 101/101, no orphans. It was 344/93 earlier the same day (and 307/86 before that); owner decision D-26 added section 19 with its five subsections, 15.12.7 and 11.1, and **the nine stores followed in the same commit**: 45 new units each, six orphans dropped, identities checked by the project's own comparator. Before that, owner decision D-25 added 15.12 and its six subsections, and **the nine stores followed in the same commit**: 39 new units each (the seven new sections plus the two header units the decision reworded), translated, identities checked by the project's own comparator, two orphans dropped. `scripts/test-spec-translations.mjs` carries the section count as a DATED measurement rather than deriving it, so growing the spec is a deliberate edit where someone has to decide whether the nine follow |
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
| Ladder | `WFL-001`, Urazuke for an inherited system, 27 tasks |
| Station N0 (eligibility) | **closed** 2026-10-28 with the owner's GO |
| Station N1 (working agreement) | **closed** 2026-10-30; contract v1.2 accepted in full |
| Station N2 (this reading) | **in flight.** The five artefacts exist; **1 of 8 discrepancies decided** (D-01, owner, 2026-10-30, in `docs/DECISIONS.md`); it closes when the owner decides the other seven |
| Sizing gate (G9) | **missing** -- load-bearing construction is blocked until the owner gives the volumetry, the retention and the hardware envelope |
| Open pending items | **45** (`yujin.pending.list`, 2026-10-30): 25 are the remaining ladder tasks, 20 are work |
| Top three by priority | PND-067 (publish from CI, needs a repository secret), PND-030 (execute the external audit remediation), PND-056 (the contract signing key has no passphrase) |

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
