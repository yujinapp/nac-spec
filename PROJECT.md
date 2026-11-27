# NAC3 -- Project orientation + programming norms

> **Read this file first** before touching any code in this directory.
> If you're a fresh Claude Code session opening the NAC3 tree, this is
> what you need to know before you make any change.

---

## 1. Repo topology

As of the 2026-05-23 consolidation, NAC3 lives in **one** repo --
this one. Knowing which repo is which remained non-optional during
the migration; mixing yujinapp/nac-spec up with the historical
rpaforce-crm working copy caused real production incidents before
that date and the rule that prevented recurrence (read PROJECT.md
first) stays in force.

| Location | Role | Push policy |
|---|---|---|
| `github.com/yujinapp/nac-spec` (THIS repo) | **Canonical + development.** Sole source of truth from 2026-05-23 onward. NPM, the landing page, every "made with NAC3" reference, every adopter URL points here. Spec + runtime + RFCs + tests + landing + demos all live here. Local working dir: `c:/yujin-nac-spec/`. | Direct push to main is fine for iteration. Tag releases when promoting alpha -> stable. Force-push needs an explicit recovery tag pushed first (precedent: `pre-v25-consolidation-2026-05-23`). |
| `npm: @nac3/runtime` | The published npm package. | `npm publish` from `runtime/` of a clean clone (or working tree). Must match canonical SPEC.md at publish time. Alpha tags publish with `--tag alpha`; stable promotion via `npm dist-tag add @nac3/runtime@X.Y.Z latest`. Last published: **`2.6.0`** (2026-11-11, `latest`). The tree is at **2.8.0** and that version is NOT published yet (PND-119 / PND-067); the distance is two minor versions, both additive. Corrected 2026-11-27: this cell said `2.5.0-alpha.5` for six months. |
| `github.com/pkuschnirof/rpaforce-crm` (sibling, NOT a NAC repo) | **CRM monorepo, sibling project.** Held a NAC3 development copy under `packages/nac/` + `yujin.app/nac-spec/` until 2026-05-23 commit `0ff3afa`, which deleted both. **No NAC code lives there now.** Cross-references only (Sumi Discord KB build script + the unified agent under `agent/unified/`). | Do NOT push NAC commits there. The dirs do not exist anymore. |

**Historical mapping (pre-2026-05-23, kept for archaeology + for
translating older issue / PR / chat references):**

| rpaforce-crm path (DELETED 2026-05-23 in commit `0ff3afa`) | yujinapp/nac-spec path (canonical now) |
|---|---|
| `packages/nac/` | `runtime/` |
| `yujin.app/nac-spec/` | repo root (`SPEC.md`, `js/`, `demos/`, `docs/`, ...) |

If you see a path matching the rpaforce-crm column in any in-flight
work item, that work was authored pre-migration. Translate via the
table above before touching anything.

**Rule (`feedback_project_md_required`):** if you are the model
opening this project, **read this PROJECT.md before any edit**. If
you cannot reconcile what you see with what this file says, **ask
before assuming**. The May 2026 repo confusion cost a full
afternoon of work + one unintended npm publish; this rule exists to
prevent recurrence.

---

## 2. RFC process

Every spec-affecting feature analysis becomes an RFC. **No
"design-by-commit"** -- writing the implementation before the RFC is
captured is the same as not doing the RFC.

### 2.1 Where RFCs live

- **Canonical location**: `rfcs/` at the root of `yujinapp/nac-spec`
  (and the equivalent `yujin.app/nac-spec/rfcs/` in rpaforce-crm).
- RFC index at `rfcs/README.md` is the **single source of truth for
  which RFCs exist and what state they are in**.
- Each RFC is one MD file: `RFC-V<MAJOR>-<NN>-<short-title>.md`.
- RFCs MAY also have a rendered HTML companion under `docs/RFC_V*.html`
  for browser viewing on the landing.
- Older RFCs that were proposed but discarded stay in `rfcs/` with
  status `Cancelled` -- never deleted.

### 2.2 RFC states

Every RFC declares ONE of five states, prominently at the top:

| State | Meaning | Code in runtime? |
|---|---|---|
| **(a) Proposed** | Spec drafted, design under review. Comment period open. | No |
| **(b) In implementation** | Spec approved, code in flight on a branch (or in the working tree). Not yet shipped to any npm version. | Partial, on a feature branch |
| **(c) Implemented** | Code merged to main but not yet published. Reviews underway, tests passing locally. | Yes, in main, unreleased |
| **(d) Alpha** | Published to npm as `X.Y.Z-alpha.N`. Real adopters can opt in. Bugs allowed, contract may tighten before GA. | Yes, in an alpha tag |
| **(e) Production** | Published as stable `X.Y.Z`. Contract frozen. Breaking changes require a new RFC + major bump. | Yes, in a stable tag |

A status change in the index requires the corresponding RFC file to
be updated in the same commit.

### 2.3 SPEC + RFC sync invariant

**SPEC.md is ALWAYS in sync with the RFC index.** If an RFC moves to
state `Implemented` / `Alpha` / `Production`, SPEC.md MUST document
the feature in normative language at the same time. If an RFC moves
back to `In implementation` (rare), SPEC.md MUST be reverted to the
pre-RFC text.

### 2.4 Docs that MUST update on every RFC state change

This is the **doc-update invariant**: every RFC state transition is a
no-op until ALL of the following are also updated in the same commit
(or the same PR if work is split). No "I'll do the docs later" -- the
docs ARE part of the feature.

| Doc | Updated when | What to update |
|---|---|---|
| `rfcs/RFC-V<NN>-*.md` | every transition | bump the status line at the top + add a dated note explaining the transition |
| `rfcs/README.md` (RFC index) | every transition | move the row to the new state column / update the "Shipped in" cell |
| `SPEC.md` | `In implementation` -> `Implemented` | add the normative spec section; drop any "(planned)" markers |
| `runtime/CHANGELOG.md` -- the ONLY changelog | `Implemented` -> `Alpha` and `Alpha` -> `Production` | add the version entry referencing the RFC ids. Corrected 2026-11-27: this row also named `packages/nac/CHANGELOG.md` as a mirror, and that path has not existed since the 2026-05-23 consolidation deleted it -- which section 1 of this same file says. |
| `README.md` (canonical and runtime) | `Alpha` -> `Production` | update the "Status" + "Made with NAC3" sections |
| `index.html` (landing) | `Alpha` -> `Production` | bump version pill, footer date, asset cache-busts, demo card if a new example PHP exists |
| `docs/V<X>_STATUS.md` | every transition during a release cycle | tick the row for the RFC |
| The user-facing manual -- today `docs/NAC_TEST_MANUAL.md` and `docs/MANUAL_NAC3_FEATURES.html` | `Implemented` or later (whichever introduces user-visible behavior) | section on how the feature behaves from the user's perspective + screenshots / GIFs. **Corrected 2026-11-27:** this row named `docs/USER_MANUAL.md`, which has never existed in this tree; the two documents named here are what a reader actually has. |
| The technical design -- today `SPEC.md` (normative) plus `docs/SEMANTIC_TREE.md` (the recovered map of the system) | `Implemented` | architecture-level description: where the feature lives in the runtime, what state it owns, what events it fires, how it interacts with other features. Aimed at integrators and contributors. **Corrected 2026-11-27:** this row named `docs/TECHNICAL_DESIGN.md`, which has never existed either. A single design document may still be written when the method asks for it; naming one that does not exist is what made this whole list stop being read. |
| `IMPLEMENTATION_GUIDE.md` | `Alpha` or later | adopter-facing how-to: minimal manifest snippet, common pitfalls, migration notes |
| `README_DEMOS.md` + `demos/index.html` (lista de demos) | when a new `example-v*.php` ships | add the new demo card / entry + screenshot link |
| `benchmark/index.html` / `methodology.html` | when an RFC changes any measurable behavior (success rate, latency, silent damage) | re-run the relevant benchmark slice + update the published numbers + add an entry to `docs/BENCHMARK_PROVENANCE.md` |
| `PROMO_WEEK_*.md` / launch posts | `Production` of a major feature | draft the post for HN / Show HN / Discord / Twitter as part of the release commit |
| Sumi Discord KB (`tools/discord-setup/worker/nac3-knowledge.generated.mjs` -- regenerated by `build-knowledge.mjs`) | `Implemented` or later | re-run `node build-knowledge.mjs` so the /sumi command answers from the new SPEC |

If a doc on this list doesn't exist yet, **create it in the same
commit** as the first RFC that needs it. Don't park the doc as
"TODO".

### 2.5 Release flow (atomic per release)

When you ship a release:

1. RFC index is updated (state moves to next phase).
2. The RFC file itself is updated (notes per phase).
3. SPEC.md is updated to reflect what's in the runtime now.
4. CHANGELOG entry references the RFCs by id.
5. README + landing updated.
6. All docs from sec 2.4 above updated.
7. All in a SINGLE PR (no "I'll sync the spec later").

CI gate (target, currently manual): a linter that fails the build if
SPEC.md mentions a feature whose RFC is `Proposed`, or if an RFC is
`Production` but SPEC.md has no corresponding section, or if a doc
in sec 2.4 was not touched in the same PR as the RFC transition.

---

## 3. Programming norms

These are the non-negotiable rules for any code that lands in NAC3.

### 3.1 Tests

"100% tests" in NAC3 means THREE layers. They are NOT
interchangeable -- each answers a question the other two cannot --
but they do NOT cost the same per run, and until 2026-11-27 this
section said "none of them is optional" next to a chain that ran one
of the three. That was discrepancy D-07, decided under the owner's
delegation of 2026-11-26; what follows is the measured reparto, and
it is the rule:

- **Layer 1 runs on every push.** 38 suites, inside
  `npm --prefix runtime test`, which `check:release` and the deploy
  chain both call. A red suite stops a deployment.
- **Layer 2 has one runner per demo** (13 today,
  `scripts/run-demo-*.mjs`). The ones that guard a surface the
  package publishes are IN the chain, named step by named step; the
  rest are dated evidence per block. `node scripts/run-all-demos.mjs`
  runs all of them in one command and prints which are which --
  because a receipt nobody runs stops being a receipt (PND-124: the
  only receipt for section 15 against a real application sat at 33 of
  37 for days and nothing said so).
- **Layer 3 needs a real agent and spends money per run**, so it is
  dated evidence per block and NOT a per-push gate. That is a
  decision, not an oversight: a rule that cannot be afforded is
  weaker than a smaller rule that is kept.
  `node scripts/run-all-demos.mjs --pilot` is the command.

#### Layer 1 -- Unit tests

- Every public function in `js/nac.js` (anything exposed on
  `global.NAC.*`) has a test in `runtime/test/`. After the
  2026-05-23 consolidation there is no longer a parallel test dir
  under rpaforce-crm; the single source of truth lives in
  `runtime/test/`.
- `npm test` returns exit code 0 with zero FAIL lines. Pre-existing
  failures are NOT acceptable -- fix or delete the test. There is
  no "known-failing-but-not-our-fault" status.
- TDD per feature: write a test file that fails RED for the new
  behavior, then implement, then commit. Acceptable to skip TDD
  only for trivial extractor / formatter changes where the test
  would be a 1:1 mirror of the impl.

#### Layer 2 -- Visual demos with Playwright + screenshots

- Every RFC that ships `Implemented` or later carries at least one
  demo page that exercises it end-to-end visually (browser-rendered,
  not headless-only). Demos live in `demos/<feature>/` with their
  own README, are listed in `README_DEMOS.md`, and are linked from
  the landing.
- Each demo has its OWN Playwright runner,
  `scripts/run-demo-<feature>.mjs`, which drives the documented flow
  and asserts the end state. One runner per demo on purpose: a single
  enumerator inside the chain would hide WHICH demo broke behind one
  red step. `scripts/run-all-demos.mjs` enumerates and runs all of
  them outside the chain, and says for each whether the chain already
  runs it.
- Run output lives in `evidence/<feature>/<run-date>/*.png` +
  `run-log.txt`. The screenshots are CAPTURED AS EVIDENCE; no runner
  compares them against a baseline, so there is no screenshot-drift
  detection in this project today. Said plainly because this bullet
  claimed otherwise until 2026-11-27 (D-07): what a runner fails on
  is an assertion, never a pixel.

#### Layer 3 -- Pilot-driven visual tests with high-complexity statements

- A real Yujin Pilot agent (not a Playwright stub) drives each
  demo via high-complexity multi-step natural-language
  instructions, e.g. *"open the syncPlugin demo, register the
  manifest, mutate the DOM three times, replay the registration,
  and confirm the manifest entries did not duplicate"*. The agent
  resolves the instruction into NAC3 verb calls through its own
  reasoning loop; the demo's expected end-state must hold.
- Coverage objective: every NAC3 RFC `Implemented` or later is
  exercised by at least one Pilot statement that is NOT a
  pre-canned one-liner -- the statement reads as a sentence a
  human adopter might genuinely say, and the agent must navigate
  the chain.
- Pilot run output lives alongside Layer 2's evidence:
  `evidence/<feature>/<run-date>/pilot-run-log.md` (the model's
  reasoning trace), plus screenshots of the intermediate steps.
- A Pilot-driven test that ends in the same final-state assertion
  as the Layer 2 Playwright run constitutes the EVIDENCE that the
  contract works for a real agent, not just for a scripted driver.

#### Layer-coverage invariant

Any RFC promoted to `Production` carries a CHANGELOG citation of
all three layers' tests by file path:

  - unit (Layer 1): `runtime/test/stage<NN>-<feature>.mjs`
  - visual + Playwright (Layer 2): `demos/<feature>/` +
    `evidence/<feature>/<latest-run>/`
  - Pilot-driven (Layer 3): `evidence/<feature>/<latest-run>/pilot-run-log.md`

Promotion `Alpha` -> `Production` (i.e. `latest` npm dist-tag)
requires Pablo's explicit OK after he reviews the Layer 2 + Layer 3
evidence. This gate was instituted 2026-05-25.

### 3.2 Architecture

- **Agnostic by default.** The runtime knows about NAC primitives:
  roles, ids, verbs, manifests, backend kinds. It knows NOTHING
  about any specific application (Collabora, Figma, the CRM,
  whatever). Application-specific logic lives in plugin manifests
  + decoration tooling (Forge), never in the runtime.
- **Zero internal fallback.** No `if (newImpl) {...} else
  {legacyImpl}` for the same system. If the new code fails, fix
  it; don't silently degrade to the deprecated path. Fallback
  between DIFFERENT systems (DOM mirror -> postMessage ->
  script-bridge in V25-01) is allowed because they are different
  systems; fallback within the same system is regression in
  disguise. See `feedback_no_fallback_to_legacy`.
- **Zero silent damage.** When the runtime cannot satisfy a
  request (ambiguous, not found, blocked), it MUST throw a
  structured NacError + emit a structured event. It MUST NOT
  guess + dispatch + hope. V2.4 strict resolution + V24-05
  authority + the disambiguation contract all encode this.
- **Industrial quality.** Naming clear, errors structured,
  provenance emitted, docs in spec + RFC + CHANGELOG. Nothing
  hardcoded that belongs in a manifest. Nothing that a reviewer
  could call a shortcut.

### 3.3 Code style

- ASCII-pure JavaScript in `js/*.js`. No unicode arrows, em-dashes,
  smart quotes (legacy GoDaddy PHP 8.3 constraint inherited from
  the CRM; keep the discipline even though NAC itself runs in the
  browser).
- Function declarations (not arrow expressions) at top level of
  the IIFE. Arrow expressions OK for inline callbacks.
- camelCase JS variables; PascalCase classes; snake_case JSON
  fields + `data-nac-*` attributes (DOM convention).
- Comments explain WHY, not WHAT. Default to no comment; add one
  only when the WHY is non-obvious (hidden constraint, subtle
  invariant, surprising workaround, spec reference).

### 3.4 Build + deploy

- `runtime/build.mjs` reads from `js/*.js` (one level up from
  `runtime/` -- the canonical JS source for the runtime) and emits
  `runtime/dist/*` bundles + syncs `SPEC.md` / `LICENSE` into
  `runtime/`. **No JS runtime source lives outside `js/`.** The
  build script was rewritten on 2026-05-23 for the new topology
  (was `../../yujin.app/nac-spec/js/` in the historical
  rpaforce-crm world; now `../js/`).
- `npm test` in `runtime/` runs the full suite (37 suites as of
  2026-11-27). **Continuous integration is not a plan: it is the only
  door to production.** `.github/workflows/deploy.yml` runs the whole
  battery on every push to `main` -- 49 steps, Chromium installed for
  the browser gates -- and the deploy step runs only after all of them
  pass. `npm run check:release` is the same battery locally, and
  `scripts/check-chain-coherence.mjs` refuses a tree where the two
  lists disagree, so a gate cannot be added to one of them only.
  *(This bullet read "CI gate (when GitHub Actions is wired)" until
  2026-11-27, in a project where that chain had been the only path to
  production for months.)*
- Release flow: bump `runtime/package.json` -> `npm run build`
  -> `npm test` -> commit + tag -> `npm publish` (with `--tag alpha`
  for pre-releases) -> verify by fresh clone + re-run tests.
  Mirror-to-other-repos is no longer part of the flow; this repo
  IS the canonical mirror.

### 3.5 Multi-language (DOM contract side)

NAC user-facing labels in manifests carry `label_i18n` with all 10
supported locales: `es, en, pt, fr, ja, zh, hi, ar, de, it`.
Manifests missing locales fail validate(). This rule comes from the
Yujin CRM mainline (CLAUDE.md rule 7); NAC3 inherits it so plugins
generated by the CRM work cross-locale by default.

### 3.6 Provenance

Every action the runtime dispatches emits a structured event on
`document`. The schema is consistent: `{plugin, source, trusted,
duration_ms, ok, error}` plus role-specific fields. This is what
lets external auditors trace agent activity. **Do not silently
suppress provenance events**, even on failure paths.

---

## 4. Cycle of work

Standard cadence for any feature (from initial idea to shipped):

1. **Discuss + propose.** Open issue or chat with maintainer
   (Pablo). Outcome: RFC drafted as state `Proposed` in `rfcs/`.
2. **Spec.** Draft SPEC.md section behind a `(planned in RFC V-NN)`
   marker.
3. **Implementation.** Tests RED -> runtime impl -> tests GREEN.
   RFC moves to `In implementation`.
4. **Merge.** Commit + push to monorepo main. RFC moves to
   `Implemented`.
5. **Alpha.** Bump to `X.Y.Z-alpha.N` -> `npm publish --tag alpha`.
   RFC moves to `Alpha`. SPEC.md section loses the `(planned)`
   marker.
6. **Soak.** Real adopters opt into the alpha. Bugs fixed in
   `-alpha.M+1` patches.
7. **Production.** Promote alpha -> stable: bump `X.Y.Z`, publish
   `latest` tag. RFC moves to `Production`. Tag the git release.
8. **Mirror.** Force-push the consolidated state to
   `yujinapp/nac-spec` (after #34 verification step succeeds).
9. **Cleanup.** Delete `packages/nac/` + `yujin.app/nac-spec/` from
   monorepo -- canonical now lives only in `yujinapp/nac-spec`.
10. **Pull-clone validation.** Fresh clone of `yujinapp/nac-spec`
    + run `npm test` end-to-end. If 100% green, cycle closed.

---

## 5. Cross-reference index

| Topic | Doc |
|---|---|
| Spec (normative) | `SPEC.md` |
| RFC index | `rfcs/README.md` |
| Changelog | `runtime/CHANGELOG.md` (canonical, single copy as of 2026-05-23) |
| Implementation guide for adopters | `IMPLEMENTATION_GUIDE.md` |
| NPM publish runbook | `NPM_PUBLISH_RUNBOOK.md` |
| V2.5 status checkpoint | `docs/V2.5_STATUS.md` |
| V2.5 release handover (alpha.1, dated) | `docs/V2.5_ALPHA_1_RELEASE_HANDOVER_2026_05_23.md` |
| Benchmark methodology + provenance | `benchmark/methodology.html` + `docs/BENCHMARK_PROVENANCE.md` |
| Runtime audit (2.3.0 snapshot) | `docs/RUNTIME_AUDIT_2.3.0.md` |
| Promo / launch playbook | `PROMO_WEEK_2026_05_18.md` |
| Performance test plan | `PERFORMANCE_TEST_PLAN.md` |
| Collabora Asistivo (sibling project consuming NAC3) | `c:/collabora-asistivo/PROJECT.md` (local), GitHub repo TBD |

---

## 6. Open issues / decisions in flight

(Updated per release. Outdated entries get moved to
`docs/V<X>_STATUS.md` archives.)

- **Migration to single source of truth: DONE 2026-05-23.**
  Consolidation + cleanup of legacy rpaforce-crm copy complete.
- **V2.5 line complete and PUBLISHED 2026-05-25.**
  alpha.5 (`1616cc7`) ships Blocks B (tree nav) + C (narrate) +
  D (expect/diff). All 8 SHIPPED RFCs of the v2.5 series:
  V24-01, V24-02, V24-04, V24-05, V25-01, V25-02, V25-03, V25-04
  -- each with runtime code + Layer 2 visual (Playwright + screenshots)
  + Layer 3 Pilot LIVE (Claude sonnet-4-6) evidence. Total across
  all three layers: ~470+ PASS / 0 FAIL.
- **Published.** `@nac3/runtime@2.6.0` on npm (2026-11-11, `latest`).
  The tree is at `2.8.0`, unpublished: 2.7.0 added the surface doors
  (SPEC 15.12) and the screenless profile (SPEC 19), 2.8.0 the
  vocabulary (65 roles, 7 declared aliases, 132 named events). Both
  additive. The publication is still a MANUAL step -- automating it
  needs an `NPM_TOKEN` as a repository secret (PND-067) -- and the
  contract index has to be signed by the owner before 2.8.0 goes out
  (PND-119). A divergent publication cannot pass unnoticed, though:
  `scripts/verify-npm-publication.mjs` fetches the published tarball
  back and compares every file against the tree of that version.
  *(This bullet said `2.5.0-alpha.5` until 2026-11-27.)*
- **Sumi Discord KB path update**: the build script in
  `rpaforce-crm/tools/discord-setup/worker/build-knowledge.mjs`
  still reads from the deleted `yujin.app/nac-spec/SPEC.md`
  path. Needs an update to fetch from this repo. Tracked for the
  next CRM maintenance pass.
- **Collabora pilot unblocked spec-side.** All assistive primitives
  (narrate + context/tree + expect/diff) shipped + V25-01
  canvas+API contract live. Fase 0 (DOM inspection) still gated
  on Pablo's Docker Desktop bringup. Fase 1-2 (NAC manifest +
  implementation) can begin against the source-only inspection
  done in Fase 0b.

---

*Last reviewed: **2026-11-27** -- four statements corrected, and
nothing else touched (PND-072, discrepancy D-08, under the owner's
delegation of that date; the owner's decision of 2026-10-30 keeps this
file as the norms manual and not the map). The four: the published npm
version (said `2.5.0-alpha.5`, is `2.6.0`, tree at `2.8.0`), continuous
integration as a future tense (it has been the only door to production
for months), a changelog mirror at a path deleted in May, and two
documents the table declared mandatory that have never existed. The
map of the system is `docs/SEMANTIC_TREE.md`; the living state, with
the command behind every number, is `docs/STATUS.md`. Previously
reviewed 2026-05-25 (v2.5 line complete, alpha.5 published to npm
latest, Blocks B/C/D shipped with Layer 2 + Layer 3 LIVE evidence).
Update this file in the same commit as any topology / norm change.*
