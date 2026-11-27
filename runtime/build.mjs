/**
 * NAC npm package build.
 *
 * Single source of truth: ../js/*.js (one level up from this
 * runtime/ dir, inside the yujinapp/nac-spec repo). The build
 * reads those files and produces ESM + CJS + browser + d.ts
 * wrappers in dist/. SPEC.md and LICENSE are likewise sourced
 * from one level up.
 *
 * (Pre-2026-05-23 the SRC_DIR was ../../yujin.app/nac-spec/js
 * because runtime lived inside the rpaforce-crm monorepo at
 * packages/nac/ and the spec lived at yujin.app/nac-spec/. After
 * the v2.5 consolidation the canonical repo is yujinapp/nac-spec
 * and runtime/ is a top-level subdir.)
 *
 * Run: node ./build.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
/* ONE reader of SPEC.md section 8, shared with the contract generator.
   A second copy would let the validator certify pages against a spec
   nobody is reading. */
import { extractLevels, extractLocales, extractRoles, extractRoleAliases } from '../scripts/spec-levels.mjs';
/* The decider table, imported from the SOURCE the CLI is stamped from,
   so the build compares against what will actually ship instead of
   against a list repeated here. */
import { IMPLEMENTED_DECIDERS } from './src/cli-url.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const SRC_DIR  = path.resolve(__dirname, '..', 'js');
const DIST_DIR = path.resolve(__dirname, 'dist');

/* ---- the version is read, never written -----------------------------
   Every artefact this script emits used to carry a hand-typed version:
   the two .d.ts headers and the CLI banner each had their own literal,
   which is how the published tarball ended up announcing a version two
   releases behind its own package.json. See external audit N-17, and
   the CLI half of N-18, for the measured numbers -- they are
   deliberately not repeated here, because a literal version in this
   file is the very thing the coherence check refuses.

   The authoritative constant is the `version:` key on the NAC export
   at the bottom of js/nac.js -- the same one scripts/build-integrity.mjs
   reads and SPEC.md sec 9 declares normative. Bumping a version means
   editing js/nac.js and running this build. Nothing else.

   scripts/check-version-coherence.mjs refuses a literal version in this
   file, so the hard-coding cannot come back by hand.
   -------------------------------------------------------------------- */

const NAC_SRC_PATH = path.join(SRC_DIR, 'nac.js');
if (!fs.existsSync(NAC_SRC_PATH)) {
  console.error('build: cannot find the runtime source at ' + NAC_SRC_PATH);
  console.error('build: refusing to emit artefacts with no version to stamp them with.');
  process.exit(1);
}
const NAC_SRC = fs.readFileSync(NAC_SRC_PATH, 'utf8');

/* SPEC.md section 8 and the reviewed sidecar: the validator's level
   definitions come from the same two inputs as the published contract,
   through the same module. See buildCliLevels below. */
const SPEC_SRC_PATH = path.resolve(__dirname, '..', 'SPEC.md');
const META_SRC_PATH = path.resolve(__dirname, '..', 'scripts', 'contract-api.meta.json');
for (const p of [SPEC_SRC_PATH, META_SRC_PATH]) {
  if (!fs.existsSync(p)) {
    console.error('build: cannot find ' + p);
    console.error('build: refusing to emit a validator with no definition of a conformance level.');
    process.exit(1);
  }
}
const SPEC_SRC = fs.readFileSync(SPEC_SRC_PATH, 'utf8');
const META = JSON.parse(fs.readFileSync(META_SRC_PATH, 'utf8'));

function readConstant(label, rx) {
  const m = NAC_SRC.match(rx);
  if (!m) {
    console.error('build: cannot read ' + label + ' from js/nac.js.');
    console.error('build: refusing to emit artefacts that would misdeclare their version.');
    process.exit(1);
  }
  return m[1];
}

const VERSION      = readConstant('the version constant',
  /\bversion\s*:\s*'([0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*)?)',\s*spec_version/);
const SPEC_VERSION = readConstant('the spec_version constant',
  /\bspec_version\s*:\s*'([0-9]+\.[0-9]+)'/);

const ENTRIES = [
  { name: 'nac',                src: 'nac.js',                global: 'NAC'        },
  { name: 'nac-v2-extensions',  src: 'nac-v2-extensions.js',  global: 'NACv2'      },
  { name: 'nac-chat-client',    src: 'nac-chat-client.js',    global: 'NacChat'    },
  /* D-31 (PND-137): the fourth entry. It attaches onto the same
     window.NAC the extensions do, so it declares NAC as its global --
     cross-app navigation is additional surface on the one object, not
     a second one. */
  { name: 'nac-mcp-interop',    src: 'nac-mcp-interop.js',    global: 'NAC'        }
];

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}
function read(p) {
  return fs.readFileSync(p, 'utf8');
}
function write(p, content) {
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, content);
}

function buildEsm(name, code) {
  // The reference runtime attaches itself to window.<global>. In ESM
  // we install a synthetic window/globalThis target, run the IIFE,
  // and re-export the global as the module default.
  return `// Generated by build.mjs -- do not edit. Source: yujin.app/nac-spec/js/${name}.js
const _g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
${code}
export default _g.NAC || _g.NACv2 || _g.NacChat || _g[Object.keys(_g).find(k => /^NA[Cc]/.test(k))];
export const NAC      = _g.NAC;
export const NACv2    = _g.NACv2;
export const NacChat  = _g.NacChat;
`;
}

function buildCjs(name, code) {
  return `// Generated by build.mjs -- do not edit. Source: yujin.app/nac-spec/js/${name}.js
const _g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
${code}
module.exports = _g.NAC || _g.NACv2 || _g.NacChat;
module.exports.NAC      = _g.NAC;
module.exports.NACv2    = _g.NACv2;
module.exports.NacChat  = _g.NacChat;
`;
}

function buildBrowser(name, code) {
  return `// Generated by build.mjs -- do not edit. Source: yujin.app/nac-spec/js/${name}.js
${code}
`;
}

function buildDts(name) {
  // Hand-authored d.ts surfaces, generated per entry. The runtime is
  // hand-rolled JS, so these declarations are transcribed from the
  // live export objects in js/nac.js (core) and
  // js/nac-v2-extensions.js (extensions). The core runtime and the
  // extensions module both attach onto the SAME window.NAC; the type
  // split mirrors which npm entry (`.` vs `./extensions`) installs
  // which methods. Keep these in sync with the source exports.
  if (name === 'nac-v2-extensions') return buildExtensionsDts();
  if (name === 'nac-chat-client')   return buildChatClientDts();
  if (name === 'nac-mcp-interop')   return buildMcpInteropDts();
  return buildCoreDts();
}

function buildCoreDts() {
  return `// Generated by build.mjs -- do not edit. Source: js/nac.js
// Core runtime surface for @nac3/runtime v${VERSION}.
// The data-table (dt_*) + brownfield primitives live in the
// extensions entry: import '@nac3/runtime/extensions' and see
// the NACExtensions interface in nac-v2-extensions.d.ts.

export interface NACError extends Error {
  name: 'NacError';
  code: 'not_found' | 'invalid' | 'timeout' | 'disabled'
      | 'capability_required' | 'snapshot_stale' | 'version_required'
      | 'no_matching_instance' | 'ambiguous_qualifier' | 'ambiguous_tab'
      | 'ambiguous_label' | 'plugin_not_registered' | 'verb_not_declared'
      | 'state_not_declared' | 'event_not_declared' | 'no_confirm_handler'
      | string;
  /** Populated on v2.4 strict-resolution failures (sec 5.4). */
  candidates?: Array<{ nac_id: string; label: string }>;
}

export interface ManifestElement {
  id: string;
  role: string;
  label_i18n?: Record<string, string>;
  actions?: Array<{ verb: string; label_i18n?: Record<string, string> }>;
  /** The id that has to be operated before this element can be
   *  (SPEC.md 4.2, since 2.7.0). click() still refuses the element
   *  while it is hidden, and names this id when it does. */
  undrivable_until?: string;
  [k: string]: unknown;
}

export interface Manifest {
  plugin_slug: string;
  version?: string;
  nac_version?: string;
  elements?: ManifestElement[];
  tabs?: ManifestElement[];
  fields?: ManifestElement[];
  actions?: ManifestElement[];
  data_tables?: unknown[];
  provenance?: { signed_at: string; signed_by: string; signature: string };
  [k: string]: unknown;
}

/** Opts accepted by every mutating verb (V24-04 OCC gate, sec 5.4 + 9). */
export interface MutateOpts {
  source?: string;
  timeout?: number;
  expected_plugin_version?: number | string;
  expected_tree_version?: number | string;
  expected_element_state_hash?: string;
  qualifier?: string;
  qualifier_ordinal?: number;
  [k: string]: unknown;
}

export interface ValidateGlobalReport {
  ok: boolean;
  duplicates: unknown[];
  orphans: unknown[];
  unmounted: unknown[];
  convention_violations: unknown[];
  plugin_instance_violations: unknown[];
  plugin_count: number;
  total_ids: number;
  timestamp: number;
}

/** A verb argument as the manifest declares it (V26-01, SPEC 15.11). */
export interface ParamDecl {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  required?: boolean;
  unit?: string;
  min?: number;
  max?: number;
  enum?: unknown[];
  label?: string;
  hint?: string;
}

/** What NAC.plugins() / NAC.describePlugin() hand back (V26-01, SPEC 15.10).
    It is a COPY: mutating it cannot reach the live registry. */
export interface PluginDescriptor {
  slug: string;
  label: string | null;
  hint: string | null;
  /** v2.7 (SPEC 19.1): does this plugin declare the headless profile --
      every binding reachable with no document at all? */
  headless: boolean;
  verbs: Array<{
    verb_path: string;
    backend: string | null;
    label: string | null;
    hint: string | null;
    params: ParamDecl[] | null;
    handle?: string;
  }>;
  state: Array<{
    state_path: string;
    backends: Array<string | null>;
    label: string | null;
    hint: string | null;
    unit: string | null;
  }>;
  events: Array<{
    event_path: string;
    backend: string | null;
    label: string | null;
    hint: string | null;
    observe: string[] | null;
    event?: string;
  }>;
}

/** What NAC.profile() answers (v2.7, SPEC 19.1). \`headless\` is
    MEASURED from the manifest; \`declared_headless\` is what the
    manifest claimed. They differ when a manifest would work with no
    document but never said so. */
export interface PluginProfile {
  slug: string;
  declared_headless: boolean;
  headless: boolean;
  dom_required: Array<{
    kind: 'verb' | 'state' | 'event';
    path: string;
    backend: string | null;
    why: string;
    binding_index?: number;
    observes?: string;
  }>;
}

/** One provenance row as a sink receives it (v2.7, SPEC 19.4). Same
    type names and same detail shape as the DOM event family of 15.7 --
    the bus changes, the contract does not. */
export interface ProvenanceRow {
  type: string;
  detail: Record<string, unknown>;
}

/** What NAC.provenanceStatus() answers (v2.7, SPEC 19.4). \`dropped\`
    counts the rows that reached NEITHER bus, so a loss outside the
    headless profile is readable instead of silent. */
export interface ProvenanceStatus {
  document: boolean;
  sink: boolean;
  observable: boolean;
  to_document: number;
  to_sink: number;
  dropped: number;
  sink_errors: number;
}

/** Subscription handle returned by NAC.subscribe (V25-01). */
export interface SubscriptionHandle {
  __v25_sub: true;
  id: number;
  plugin: string;
  event_path: string;
  backend: string;
}

export interface NACRuntime {
  __nac_v1_installed: true;
  version: string;
  spec_version: string;

  /* v2.2 / v2.5 strict-mode flags */
  STRICT_VALIDATION: boolean;
  HARD_DEDUP: boolean;
  STRICT_VERSIONING: boolean;
  eager_hashing: boolean;
  conformance_tier: string;

  /* registry */
  register(manifest: Manifest): void;
  unregister(plugin_slug: string): void;
  manifest(plugin_slug: string): Manifest | null;
  /** v2.5 V24-02 -- idempotent (re)registration. */
  syncPlugin(manifest: Manifest): { replaced: boolean; slug: string; version: number | string };
  syncPlugin(slug: string, manifest: Manifest): { replaced: boolean; slug: string; version: number | string };
  list_registered_plugins(): string[];
  bindAction(...args: unknown[]): unknown;
  bindTab(...args: unknown[]): unknown;
  markHydrationComplete(): void;
  versionHistory(): Array<{ tree_version: number | string; trigger: string; affected_plugins: string[] }>;

  /* read / introspection */
  describe(): { active: string | null; plugins: unknown[]; [k: string]: unknown };
  list(...args: unknown[]): unknown;
  find(...args: unknown[]): unknown;
  read_feedback(...args: unknown[]): unknown;

  /* the role vocabulary (v2.8). Typed out in full rather than as
     unknown[], because the whole point of 2.8 is that a consumer can
     learn the vocabulary without reading the implementation -- and a
     declaration that says unknown sends it back to the source. */
  roles(): {
    spec_version: string;
    canonical: string[];
    aliases: Record<string, string>;
    registered: Array<{
      role: string; events: string[]; clickable: boolean;
      describes: string | null; plugin: string | null; source: 'registered';
    }>;
    click_events: Record<string, string[]>;
    no_click_event: string[];
  };
  canonical_role(role: string): string;
  register_role(name: string, spec?: {
    events?: string[]; describes?: string; plugin?: string;
  }): { ok: true; role: string; already: boolean };
  snapshot_state(...args: unknown[]): unknown;
  validate(...args: unknown[]): unknown;
  validate_global(): ValidateGlobalReport;
  is_blocked(): boolean;

  /* imperative verbs (v2.0 baseline) */
  click(nac_id: string, opts?: MutateOpts): Promise<{ ok: true }>;
  fill(nac_id: string, value: string | number | boolean, opts?: MutateOpts): Promise<{ ok: true }>;
  select(nac_id: string, option: string, opts?: MutateOpts): Promise<{ ok: true }>;
  tab(plugin: string, tab_key?: string, opts?: MutateOpts): Promise<{ ok: true }>;
  set_mode(mode: 'modal' | 'maximized' | 'new_tab' | 'new_window'): void;
  go_to_section(nac_id: string): Promise<{ ok: true }>;
  drag_drop(source_id: string, target_id: string, opts?: { to_index?: number }): Promise<{ ok: true }>;

  /* v1.4.1 -- ergonomic resolution (v2.4 strict, sec 5.4) */
  click_by_verb(plugin: string | null, verb: string, opts?: MutateOpts): Promise<{ ok: true }>;
  tab_by_label(plugin: string | null, label: string, opts?: MutateOpts): Promise<{ ok: true }>;

  /* v2.3 -- payload-bearing actions */
  invoke(action_id: string, payload: object, opts?: MutateOpts): Promise<{ ok: true; request_id: string; ack: object | null }>;
  utter(action_id: string, opts: { text: string; lang?: string; voice?: string; metadata?: object } & MutateOpts): Promise<{ ok: true; request_id: string; ack: object | null }>;

  /* v2.3 -- field editor primitive */
  edit_field(field_nac_id: string): void;

  /* v2.3 -- auth-aware capabilities */
  setCapabilities(arr: string | string[] | null): void;
  grantCapability(cap: string): void;
  revokeCapability(cap: string): void;
  userCapabilities(): string[];

  /* v2.5 V24-05 -- authority + sudo elevation */
  set_confirm_handler(fn: (req: unknown) => boolean | Promise<boolean>): void;
  confirm_action(action_id: string, message: unknown, opts?: { scope?: 'low' | 'medium' | 'high'; metadata?: object }): Promise<boolean>;
  request_authority(scope: 'low' | 'medium' | 'high', ttl_ms: number, opts?: { metadata?: object }): Promise<{ granted: boolean; scope: string; expires_at: number | null }>;
  has_authority(scope: string): boolean;
  revoke_authority(scope: string): void;

  /* v2.5 V25-01 Block A -- plugin extension contract (canvas + API) */
  registerPlugin(slug: string, manifest: { label?: string; hint?: string; headless?: boolean; verbs?: object; state?: object; events?: object }): void;
  call(plugin: string, verb_path: string, args?: unknown): Promise<unknown>;
  read(plugin: string, state_path: string): Promise<unknown>;
  subscribe(plugin: string, event_path: string, cb: (...args: unknown[]) => void): SubscriptionHandle;
  unsubscribe(handle: SubscriptionHandle): void;

  /* v2.6 V26-01 -- discovery (SPEC 15.10) + self-description (15.11) +
     API handles for an object that never lands on window (15.4). The
     first two are SYNCHRONOUS: they read a local object. */
  plugins(): PluginDescriptor[];
  describePlugin(slug: string): PluginDescriptor;
  registerApiHandle(name: string, obj: object): void;
  unregisterApiHandle(name: string): boolean;
  apiHandles(): string[];

  /* v2.7 -- the headless profile (SPEC 19, decision D-26). The manifest
     IS the surface where no document exists: profile() says whether a
     plugin needs one, setEventSink() carries the nac:plugin:* family
     over a bus that is not the DOM, and provenanceStatus() makes both
     the delivery and any loss readable. */
  profile(slug: string): PluginProfile;
  setEventSink(fn: ((row: ProvenanceRow) => void) | null): ((row: ProvenanceRow) => void) | null;
  eventSink(): ((row: ProvenanceRow) => void) | null;
  provenanceStatus(): ProvenanceStatus;

  /* v2.5 V25-03 Block C -- asistive labels */
  narrate(plugin: string | null, nac_id: string): string | null;

  /* v2.5 V25-02 Block B -- tree navigation */
  context(plugin: string): { breadcrumb: Array<{ nac_id: string; label: string | null }> };
  tree(plugin: string, rootId?: string): Array<{ nac_id: string; label: string | null; opens?: string; leaf?: true }>;

  /* v2.5 V25-04 Block D -- effect detection */
  expect(plugin: string, statePath: string, value: unknown, opts?: { timeout_ms?: number; poll_ms?: number; comparator?: (cur: unknown, want: unknown) => boolean }): Promise<unknown>;
  diff(plugin: string, statePath: string, actionFn: () => unknown | Promise<unknown>): Promise<{ before: unknown; after: unknown; changed: boolean }>;

  /* utility */
  wait_for(...args: unknown[]): unknown;
  screenshot(): Promise<string>;
  set_provenance_secret(secret: string): void;

  errors: Record<string, string>;
  config: { default_timeout_ms: number; [k: string]: unknown };
  NacError(code: string, message?: string, extra?: object): NACError;

  /* The runtime exposes many more v1.x widget primitives (toast,
     stepper, calendar, chart, map, carousel, timeline, ...) and the
     extensions module attaches the dt_* / brownfield surface. */
  [k: string]: unknown;
}

declare global {
  interface Window {
    NAC?: NACRuntime;
    NACv2?: unknown;
    NacChat?: unknown;
  }
}

declare const _default: NACRuntime;
export default _default;
export const NAC: NACRuntime;
export const NACv2: unknown;
export const NacChat: unknown;
`;
}

function buildExtensionsDts() {
  return `// Generated by build.mjs -- do not edit. Source: js/nac-v2-extensions.js
// Brownfield + data-table extensions for @nac3/runtime v${VERSION}.
// This module MUST load AFTER the core runtime; it attaches every
// member below onto the same window.NAC object. Import as:
//   import '@nac3/runtime';
//   import '@nac3/runtime/extensions';

export interface DataTableSpec {
  table_id: string;
  subkind?: 'collection' | 'matrix' | 'readonly' | 'matrix-singletree';
  columns?: unknown[];
  row_id_field?: string;
  row_axis?: unknown;
  column_axis?: unknown;
  [k: string]: unknown;
}

export interface DataTableValidation {
  valid: boolean;
  errors: Array<{ code: string; row_id?: string; column?: string; message_i18n?: Record<string, string> }>;
}

/** Members the extensions module attaches onto window.NAC. */
export interface NACExtensions {
  version_v2: string;
  spec_version_v2: string;

  /* v2.0 brownfield primitives */
  scope(spec: { slug: string; label_i18n?: Record<string, string> }): unknown;
  autoRegister: ((el: Element, opts?: object) => unknown | null) & {
    watch(containerEl: Element, opts?: object): MutationObserver;
  };
  adopt(rule: { selector: string; parent?: unknown; observe?: unknown; derive?: unknown; containerEl?: Element }): unknown;
  bridgeShadowRoot(host: Element, depth?: number): void;
  bridgeIframe(iframeEl: Element, opts?: { postMessageNamespace?: string; trusted_origins?: string[]; timeout_ms?: number; nac_level?: number }): Promise<{ iframeId: string; version: string; signed: boolean; nac_level: number }>;
  declareVirtual(spec: { slug_pattern: string; count: number | (() => number); resolver: (i: number) => unknown }): unknown;
  captureEphemeral(opts?: { duration_ms?: number; ring_size?: number; on_capture?: (...a: unknown[]) => void }): MutationObserver;
  setTenantPrefix(slug: string): void;
  getTenantPrefix(): string | null;
  attestUserGesture(opts?: { trusted?: boolean; type?: 'script' | 'agent' }): void;
  setMobileWebViewAttestation(fn: ((e: unknown) => boolean) | null): void;
  gcIntermediateScopes(activePaths?: Set<string> | string[]): number;
  declareSitemap(spec: { paths: unknown[] } | null): void;
  getSitemap(): { paths: unknown[] } | null;
  describe_v2(): Record<string, unknown>;
  validate_global_v2(opts?: { i18n_strict?: boolean; i18n_strict_severity?: string; autoderived_action_severity?: string }): { errors: unknown[]; warnings: unknown[] };

  /* i18n catalog */
  t(key: string, opts?: { locale?: string; fallback?: string }): string;
  registerCatalog(obj: Record<string, Record<string, string>>): void;
  locale(code?: string): string | void;
  setSupportedLocales(arr: string[]): void;
  setRTLLocales(arr: string[]): void;
  setAutoRTL(enabled: boolean): void;

  /* provenance secrets (overrides the core no-op) */
  set_provenance_secret(s: string | string[] | null): void;

  /* v2.1 -- data tables (sec 5.3). Present ONLY when this module loaded. */
  registerDataTable(spec: DataTableSpec): string;
  unregisterDataTable(table_id: string): void;
  registerDataTableComputed(table_id: string, column: string, fn: (row: Record<string, unknown>, allRows: unknown[]) => unknown): void;
  dt_state(table_id: string): unknown | null;
  dt_add_row(table_id: string, values?: Record<string, unknown>): { ok: true; row_id: string } | { ok: false; row_id: null; error: string; column: string };
  dt_remove_row(table_id: string, row_id: string): void;
  dt_edit_cell(table_id: string, row_id: string, column: string, value: unknown): { ok: true; unchanged?: true } | { ok: false; error: string };
  dt_read_aggregate(table_id: string, agg_key: string, column: string): number | null;
  dt_validate(table_id: string): DataTableValidation;
  dt_select(table_id: string, target: null | 'none' | 'all' | 'visible' | string | string[] | { column: string; op: string; value: unknown }): { selected_count: number };
  dt_set_cell(table_id: string, row: string, col: string, value: unknown): { ok: true; unchanged?: true } | { ok: false; error: string };
  dt_get_cell(table_id: string, row: string, col: string): unknown | undefined;
  dt_commit(table_id: string): { ok: true; final_state: unknown } | { ok: false; errors?: unknown[]; error?: string };
  dt_discard(table_id: string): void;

  [k: string]: unknown;
}

/** The merged global once both modules load. */
export type NACWithExtensions = import('./nac').NACRuntime & NACExtensions;

declare const _default: NACExtensions;
export default _default;
export const NACv2: NACExtensions;
`;
}

/* D-31 (PND-137). Four members on the same window.NAC, plus the id
   convention that makes a remote element addressable: the functions
   exist to make 'remote:<namespace>:<peer_id>' a name the ordinary
   primitives accept. The handle is transcribed from the live object in
   js/nac-mcp-interop.js, which is the only producer. */
function buildMcpInteropDts() {
  return `// Generated by build.mjs -- do not edit. Source: js/nac-mcp-interop.js
// Cross-app navigation for @nac3/runtime. OPTIONAL: no conformance
// level requires it. Load after the runtime:
//   import '@nac3/runtime';
//   import '@nac3/runtime/mcp-interop';

export interface NacExportOptions {
  /** 'full' (default), 'active_plugin', or 'plugin_slug:<slug>'. */
  scope?: string;
  include_dom_state?: boolean;
  include_locales?: string[] | null;
}

export interface NacRemoteConnection {
  endpoint: string;
  bearer: string;
  transport?: 'http' | 'stdio';
  namespace?: string;
  hmac_secret?: string | null;
  auto_subscribe?: boolean;
}

export interface NacRemoteHandle {
  namespace: string;
  app_id?: string;
  app_version?: string;
  nac_version?: string;
  imported_at: string;
  imported_plugins: string[];
  stats?: { invocations: number; successes: number; failures: number };
  [k: string]: unknown;
}

/** The export payload. Its shape is versioned by docs/NAC_INTEROP_MCP.md. */
export interface NacExportV1 {
  app_id?: string;
  app_version?: string;
  nac_version?: string;
  manifests: Record<string, unknown>;
  [k: string]: unknown;
}

/** Members this module attaches onto window.NAC. */
export interface NacMcpInterop {
  /** Throws { code: 'no_document' } with no document (SPEC 19). */
  export_tree(opts?: NacExportOptions): NacExportV1;
  /** Throws { code: 'no_document' } with no document (SPEC 19). */
  import_remote_tree(payload: NacExportV1, conn: NacRemoteConnection): NacRemoteHandle;
  /** Works without a document: it reads state only. */
  list_remote_apps(): NacRemoteHandle[];
  /** Throws { code: 'no_document' } with no document (SPEC 19). */
  disconnect_remote(namespace: string): void;
}

declare const _default: NacMcpInterop;
export default _default;
export const NAC: NacMcpInterop;
`;
}

function buildChatClientDts() {
  return `// Generated by build.mjs -- do not edit. Source: js/nac-chat-client.js
// Reference chat client (voice + LLM + dispatcher) for @nac3/runtime.

export interface NacChatClient {
  [k: string]: unknown;
}

declare const _default: NacChatClient;
export default _default;
export const NacChat: NacChatClient;
`;
}

/* ---- the CLI, stamped from runtime/src ------------------------------
   The CLI used to be a template literal in this file. It stopped being
   one when it grew a URL mode and a conformance-level report (audit
   N-18, second half): a 400-line program living inside a template
   string is a program nobody reviews, nobody lints, and nobody can
   read a stack trace against.

   So it lives in runtime/src/*.mjs as real source, and this function
   does one thing: substitute the version placeholders from the
   authoritative constant in js/nac.js. "The version is read, never
   written" still holds -- and the placeholders are what makes it hold
   in a file that is no longer generated line by line. */

const CLI_SRC_DIR = path.resolve(__dirname, 'src');

function stampCliSource(fileName) {
  const srcPath = path.join(CLI_SRC_DIR, fileName);
  if (!fs.existsSync(srcPath)) {
    console.error('build: cannot find the CLI source at ' + srcPath);
    console.error('build: refusing to emit a CLI that is not the one in src/.');
    process.exit(1);
  }
  let code = read(srcPath);
  const before = code;
  code = code.split('__NAC_CLI_VERSION__').join(VERSION)
             .split('__NAC_SPEC_VERSION__').join(SPEC_VERSION);
  /* cli.mjs carries the banner the coherence gate reads. If the
     placeholder ever disappears from it, the gate would start reading
     a literal somebody typed -- which is the N-17 root cause coming
     back through a new door. */
  if (fileName === 'cli.mjs' && code === before) {
    console.error('build: runtime/src/cli.mjs no longer contains a version placeholder.');
    console.error('build: refusing to emit a CLI whose banner cannot be stamped (audit N-17/N-18).');
    process.exit(1);
  }
  return code;
}

/* The roles whose click the runtime can OBSERVE, read off the runtime's
   own completion-event map rather than listed here. --drive-roles=all
   needs this list, and a hand-typed copy would drift the moment a role
   gained or lost a completion event -- which is how v1.6.3 and v1.6.6
   went wrong in the other direction. */
function extractClickObservableRoles() {
  const m = NAC_SRC.match(/const\s+_CLICK_EVENT_FAMILY\s*=\s*\{([\s\S]*?)\n\s*\};/);
  if (!m) {
    console.error('build: cannot find _CLICK_EVENT_FAMILY in js/nac.js.');
    console.error('build: refusing to emit a validator that would guess which roles it can drive.');
    process.exit(1);
  }
  const out = {};
  const rx = /'([a-z][a-z0-9-]*)'\s*:\s*\[([^\]]*)\]/g;
  let e;
  while ((e = rx.exec(m[1]))) {
    const events = [];
    const erx = /'([^']+)'/g;
    let ev;
    while ((ev = erx.exec(e[2]))) events.push(ev[1]);
    out[e[1]] = events;
  }
  if (Object.keys(out).length < 8) {
    console.error('build: _CLICK_EVENT_FAMILY yielded only ' + Object.keys(out).length + ' role(s).');
    console.error('build: refusing to emit a validator with a truncated drive map.');
    process.exit(1);
  }
  return out;
}

/* ---- the level definitions the validator reports against -----------
   Generated from SPEC.md section 8 through scripts/spec-levels.mjs --
   the SAME module that produces api/v/<version>/levels.json. The CLI
   never carries its own copy of section 8: a validator reporting
   levels against a private copy of the spec would certify pages
   against a document nobody is reading.

   Producer/consumer symmetry, both directions, enforced here:
     - a requirement published as machine_checkable whose decider this
       CLI does not implement would be a level the contract says a tool
       can decide and this tool silently skips;
     - a decider implemented here and named by no requirement is dead
       code pretending to be a check.
   Either one is refused. */
function buildCliLevels(implementedDeciders) {
  const levels = extractLevels(SPEC_SRC);
  const named = [];

  const out = {
    generated_by: 'runtime/build.mjs from SPEC.md section 8 via scripts/spec-levels.mjs',
    note: 'Build input for the CLI validator. The published, signed copy of the same facts is api/v/<version>/levels.json.',
    version: VERSION,
    spec_version: SPEC_VERSION,
    locales_required: extractLocales(SPEC_SRC),
    click_observable_roles: extractClickObservableRoles(),
    reporting: {
      note: 'A level may be reported only when every machine_checkable requirement of that level and of every lower level passes. Requirements that no tool can decide are reported unverified, never assumed. A report that cites a level must also state how many of its requirements were decided.',
    },
    levels: levels.map((lv) => ({
      id: lv.id,
      level: lv.level,
      display_name: lv.display_name,
      legacy_display_name: lv.legacy_display_name,
      cumulative: lv.cumulative,
      requirements: lv.requirements.map((r) => {
        const meta = META.level_requirements[r.text_sha384];
        if (!meta) {
          console.error('build: SPEC.md section 8 requirement "' + r.text.slice(0, 60) + '..." has no');
          console.error('build: reviewed mapping in scripts/contract-api.meta.json (key ' + r.text_sha384 + ').');
          console.error('build: refusing to emit a validator that would judge a sentence nobody re-read.');
          process.exit(1);
        }
        if (meta.machine_checkable && !meta.decider) {
          console.error('build: requirement ' + r.id + ' is marked machine_checkable and names no decider.');
          process.exit(1);
        }
        if (meta.decider) {
          named.push(meta.decider);
          if (implementedDeciders.indexOf(meta.decider) < 0) {
            console.error('build: requirement ' + r.id + ' names the decider "' + meta.decider + '"');
            console.error('build: and runtime/src/cli-url.mjs implements: ' + implementedDeciders.join(', '));
            console.error('build: refusing to emit a validator that would skip a requirement the');
            console.error('build: contract says a tool can decide.');
            process.exit(1);
          }
        }
        return {
          id: r.id,
          text: r.text,
          text_sha384: r.text_sha384,
          machine_checkable: !!meta.machine_checkable,
          check: meta.check,
          decider: meta.decider || null,
          requires_drive: !!meta.requires_drive,
          falsified_by: meta.falsified_by || [],
          note: meta.note || null,
        };
      }),
    })),
  };

  for (const d of implementedDeciders) {
    if (named.indexOf(d) < 0) {
      console.error('build: runtime/src/cli-url.mjs implements a decider "' + d + '" that no');
      console.error('build: requirement in SPEC.md section 8 names. Dead code in a validator reads');
      console.error('build: as a check that happens, so it is refused.');
      process.exit(1);
    }
  }

  return JSON.stringify(out, null, 2) + '\n';
}

/* THE DOCUMENT STUB, PUBLISHED (2026-11-27, PLAN_LUNES).

   runtime/src/dom-harness.mjs is the document the battery mounts the
   runtime in -- eighteen suites' worth of DOM surface, with the three
   things the eighteen hand-rolled harnesses before it did not have. It
   lived in runtime/test/lib/ until 2026-11-27 and moved into src/ when
   the third CLI mode made it a PUBLISHED source; the old path is a
   re-export, so every suite keeps its import.

   So the build PUBLISHES it, and the alternative is what makes this
   worth a paragraph: a second stub written for the CLI would be a
   second answer to "what does this runtime need from a document", and
   the two would drift the first time the runtime touched a new DOM
   API -- which is the shape of defect this release spent its length
   removing. One implementation, two consumers: the suites import the
   source, the published CLI imports this copy.

   Copied rather than generated, with its header kept: there is nothing
   to substitute in it -- the root resolves two levels up from src/ and
   from dist/ alike -- and a generated copy of a file that needs no
   generation is a file nobody can diff. */
function buildDomHarness() {
  const srcPath = path.join(CLI_SRC_DIR, 'dom-harness.mjs');
  if (!fs.existsSync(srcPath)) {
    console.error('build: cannot find the document stub at ' + srcPath);
    console.error('build: refusing to emit a CLI harness mode with no document to mount in.');
    process.exit(1);
  }
  /* Nothing to substitute: from runtime/src/ and from runtime/dist/
     alike the repository root is two levels up, which is the reason
     the file was moved into src/ rather than copied out of test/. */
  return read(srcPath);
}

function buildCliLint() {
  /* The lint is a REAL SOURCE FILE: runtime/src/cli-lint.mjs. Until
     2026-11-24 it lived here, inside a template string, with every
     regular expression doubly escaped -- which made it the shared
     obstacle of six separate lint findings, because touching any rule
     meant editing JavaScript inside a literal.
     It now joins the pattern stampCliSource() already uses for
     cli.mjs and cli-url.mjs. The INVARIANT, verified by diffing the
     artefact across the move: the build emits the same sixteen
     artefacts with the same names, and the executable content of this
     one is identical from the first import onward -- 5154 bytes, the
     header being the only difference.

     THE FINDING CODES THIS REALLY PRODUCES, in the order the source
     emits them. This list was wrong until 2026-11-24: it named
     `duplicate_nac_id`, a rule that does not exist anywhere in this
     tree and never did -- so a reader of this comment believed the
     package shipped a duplicate-id check it has never had -- and it
     omitted the fourth rule that IS emitted. A comment that invents a
     lock is worse than no comment: it is the only place anyone looks
     before deciding they are covered.

     - tab_role_drift            (data-nac-id="tab.X" with role !== 'tab')
     - manifest_role_unknown     (manifest element role outside the canonical set)
     - manifest_dom_role_mismatch(manifest says X, DOM says Y for the same id)
     - tab_id_manifest_role_drift(manifest entry id tab.X with role !== 'tab')
     - dom_role_unknown          (a role in the MARKUP that SPEC.md does not declare)
     - opens_dangling            (data-nac-opens naming an id the page does not have)
     - label_i18n_incomplete     (a label missing a locale the levels require)
     - drag_type_unsatisfiable   (a drag type no drop target on the page accepts)
     - dom_role_legacy_spelling  (a declared alias of SPEC.md 1.5 in the MARKUP)
     - manifest_role_legacy_spelling (a declared alias in a MANIFEST entry)
     - role_registration_undeclared (register_role called for a role no
       nac3.roles.json declares, so this lint cannot see it)
     - role_registration_orphan  (nac3.roles.json declares a role nobody registers)
     - role_registry_empty       (nac3.roles.json present and declaring nothing)
     - role_registry_unreadable  (nac3.roles.json present and unparseable)
     - no_lintable_files        (the walk read ZERO files: reported as a
       refusal, because "zero findings" is what a conforming tree prints)
     - script_not_read          (a <script src> this lint did not read on a
       page that also carries an undeclared role, so the finding above it
       may be wrong -- see PND-153)

     script_not_read was added on 2026-11-27 (PND-153), when
     the lint started FOLLOWING a <script src> that is relative,
     resolves inside the linted root and exists. It is the other half
     of that: a remote URL, a root-absolute path (whose meaning
     depends on a mount this lint does not know) and a path outside
     the root are still not read, so a role declared in one of them is
     invisible and rule 5 would call it unknown. The code fires ONLY
     on a page that also has an undeclared role, because that is the
     only case where not having read the file changes the verdict --
     unconditionally it would fire on all 526 generated pages of the
     repository, every one of them loading the runtime by
     root-absolute path, and a warning that fires 526 times where it
     changes nothing teaches its reader to ignore the output.

     no_lintable_files was added 2026-11-27 (PND-134), and it is one
     of the two findings about the VALIDATOR rather than about the
     tree -- script_not_read is the other. Measured the day before over an ERP
     whose interface is 983 .cshtml views: the walk accepted three
     extensions, found no file, and printed "Total findings: 0" -- the
     same line a conforming tree prints. The extension list grew with
     it, and the refusal is the half that survives the next framework.

     The four before that were added 2026-11-24. Their SEVERITIES were chosen
     by measuring what each reports over demos/, because
     runtime/test/smoke.mjs asserts no [ERROR] there: opens_dangling is
     an error (0 occurrences, and a dangling pointer makes tree() lie
     to the agent), the other three are warnings. The reasoning is next
     to each rule in runtime/src/cli-lint.mjs. */
  const srcPath = path.join(CLI_SRC_DIR, 'cli-lint.mjs');
  if (!fs.existsSync(srcPath)) {
    console.error('build: cannot find the lint source at ' + srcPath);
    console.error('build: refusing to emit a validator that is not the one in src/.');
    process.exit(1);
  }
  let code = read(srcPath);
  const before = code;
  /* The canonical roles come from the normative table in SPEC.md
     section 1, through the same module that gives this build its
     levels and its locales. A hand-typed copy here is the defect that
     made the lint report manifest_role_unknown on conforming pages. */
  code = code.split('__NAC_CANONICAL_ROLES__')
             .join(JSON.stringify(extractRoles(SPEC_SRC)))
             .split('__NAC_ROLE_ALIASES__')
             .join(JSON.stringify(extractRoleAliases(SPEC_SRC)))
             .split('__NAC_REQUIRED_LOCALES__')
             .join(JSON.stringify(extractLocales(SPEC_SRC)));
  for (const ph of ['__NAC_CANONICAL_ROLES__', '__NAC_ROLE_ALIASES__', '__NAC_REQUIRED_LOCALES__']) {
    if (before.indexOf(ph) < 0) {
      console.error('build: runtime/src/cli-lint.mjs no longer contains ' + ph + '.');
      console.error('build: refusing to emit a lint whose derived data was typed instead of read.');
      process.exit(1);
    }
  }
  return code;
}

function main() {
  ensureDir(DIST_DIR);
  for (const e of ENTRIES) {
    const srcPath = path.join(SRC_DIR, e.src);
    if (!fs.existsSync(srcPath)) {
      console.warn('skip (missing source):', srcPath);
      continue;
    }
    const code = read(srcPath);
    write(path.join(DIST_DIR, e.name + '.mjs'),         buildEsm(e.name, code));
    write(path.join(DIST_DIR, e.name + '.cjs'),         buildCjs(e.name, code));
    write(path.join(DIST_DIR, e.name + '.browser.js'),  buildBrowser(e.name, code));
    write(path.join(DIST_DIR, e.name + '.d.ts'),        buildDts(e.name));
    console.log('built:', e.name);
  }
  /* The levels go FIRST: it is the step that can refuse, and emitting
     a CLI before knowing whether its decider table matches the
     contract would leave a validator on disk that the build then
     declared invalid. */
  write(path.join(DIST_DIR, 'cli-levels.json'), buildCliLevels(IMPLEMENTED_DECIDERS));
  write(path.join(DIST_DIR, 'cli.js'),       stampCliSource('cli.mjs'));
  write(path.join(DIST_DIR, 'cli-url.mjs'),  stampCliSource('cli-url.mjs'));
  write(path.join(DIST_DIR, 'cli-lint.mjs'), buildCliLint());
  write(path.join(DIST_DIR, 'cli-harness.mjs'), stampCliSource('cli-harness.mjs'));
  write(path.join(DIST_DIR, 'dom-harness.mjs'), buildDomHarness());
  // Make CLI executable on POSIX.
  try { fs.chmodSync(path.join(DIST_DIR, 'cli.js'), 0o755); } catch (_) {}
  console.log('built: cli.js + cli-url.mjs + cli-lint.mjs + cli-harness.mjs + dom-harness.mjs + cli-levels.json');

  // Copy SPEC.md + LICENSE + NOTICE for npm publish (files: dist/ + tracked).
  // The root copy is the only producer: a NOTICE maintained twice by hand
  // is the attribution drifting between the site and the package.
  const specSrc = path.resolve(__dirname, '..', 'SPEC.md');
  const licSrc  = path.resolve(__dirname, '..', 'LICENSE');
  const notSrc  = path.resolve(__dirname, '..', 'NOTICE');
  if (fs.existsSync(specSrc))  write(path.join(__dirname, 'SPEC.md'),  read(specSrc));
  if (fs.existsSync(licSrc))   write(path.join(__dirname, 'LICENSE'),  read(licSrc));
  if (fs.existsSync(notSrc))   write(path.join(__dirname, 'NOTICE'),   read(notSrc));
  console.log('synced: SPEC.md + LICENSE + NOTICE');

  console.log('');
  console.log('build complete. Try: node test/smoke.mjs');
}

main();
