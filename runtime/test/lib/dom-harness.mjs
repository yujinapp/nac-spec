/* dom-harness.mjs -- the document the battery mounts the runtime in.
 *
 * THE IMPLEMENTATION MOVED on 2026-11-27, to runtime/src/dom-harness.mjs,
 * and this file is a re-export so that the eighteen suites importing
 * './lib/dom-harness.mjs' keep working byte for byte.
 *
 * WHY IT MOVED. The third mode of `nac validate` (PLAN_LUNES) mounts a
 * page in Node, which needs exactly this document -- and an installed
 * package does not ship test/. So runtime/build.mjs publishes it as
 * dist/dom-harness.mjs, and a published artefact is built from
 * runtime/src/, like the three CLI sources already are.
 *
 * The alternative was a SECOND stub written for the CLI, which would
 * be a second answer to "what does this runtime need from a document"
 * -- and the two would drift the first time the runtime touched a new
 * DOM API. One implementation, three consumers: the suites through
 * this re-export, the published CLI through dist/, and the build.
 *
 * ASCII only.
 */
export * from '../../src/dom-harness.mjs';
