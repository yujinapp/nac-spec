/* NOT the runtime. A file that merely CARRIES THE NAME, which is the
   second belt of the identity check in src/cli-harness.mjs: a page can
   load the runtime by a path that is not byte-identical to the one this
   mode mounted, so the name is checked too.

   If this file ever RUNS inside the harness sandbox, it does what a
   second runtime would do -- it throws away everything the first one
   registered -- and it leaves a flag so the suite can say so instead of
   guessing. That is the whole point: the damage of mounting twice is not
   a crash, it is a report about the wrong instance.

   ASCII only. */
globalThis.__VENDORED_NAC_RAN = true;
globalThis.NAC = { clobbered: true };
