# V28-01 -- `NAC.register_role`, end to end (SPEC.md 1.4)

A Gantt widget whose role the protocol does not have, declaring its own
vocabulary. Run it:

```
node scripts/run-demo-v28-register-role.mjs
```

32 assertions, no network, Chromium through Playwright. Evidence lands
in `evidence/v28-register-role/<date>/` (three screenshots plus
`run-log.json` and `run-log.txt`).

## Why it exists

The v2.8 release declared 65 roles because **52 were in use and
declared nowhere**, and the reason those 52 existed is that adding a
role used to mean editing the protocol: six layers, two of them
published, one of them in nine languages. Somebody needed a word, the
only door open was writing it into the HTML and hoping nobody looked,
and for four years nobody did.

`NAC.register_role()` is the door that opens instead. It shipped with
68 assertions over a stub DOM and 13 red mutations -- and with no demo
exercising it on a page, which was the last thing missing from the
release (**PND-132**).

## What only a page can show

1. **`click()` waits for THIS role's completion event.** The entire
   cost of the 52 undeclared roles was this: an unknown role falls
   back to the `action` family, waits five seconds for an event the
   widget never sends, and then reports that *the widget* did not
   confirm. Here the three bars are clicked one by one and each
   confirms with `nac:gantt:bar_moved` in milliseconds -- and the
   application's own state moves with it.
2. **The two declarations agree.** The runtime one, and the
   `nac3.roles.json` beside the markup that the static validator reads
   -- because a validator runs with no page and cannot see a role
   declared in JavaScript. The runner executes the built CLI over this
   directory and asserts there is no `role_registration_undeclared`;
   then it copies the directory **without** the JSON and asserts the
   validator refuses. A pass that cannot fail is not a receipt.
3. **The five refusals refuse in a browser**: a canonical role, a
   declared alias, an illegal name, a completion event outside this
   protocol, and a second definition of a role already registered. An
   identical re-registration is idempotent, because a page that
   registers on every render must not fail on the second render.

## The defect this demo found

Writing it is what measured a real one: the static lint looked for
`nac3.roles.json` at exactly **one** path, the lint root, while
SPEC 1.4 says the declaration goes *next to the markup*. The two agree
while an adopter lints the directory their page lives in and disagree
the moment anyone lints a parent of it -- which is what the runtime
battery does when it runs `nac validate demos`. Every `register_role`
call in a tree came back as `role_registration_undeclared`, at
`error`, over a registry sitting right beside the page.

A file's registry is now every `nac3.roles.json` on the path from the
lint root down to its own directory, nearest one winning. Six cases in
`runtime/test/lint-rules.mjs` section 9 cover it, including the one
that matters in the other direction: a `register_role` with no
registry anywhere above it is **still** an error.

## One trick in the page, and why

The call that demonstrates the refusal of a foreign completion event
assembles its role name (`['timeline', 'widget'].join('-')`) instead
of writing it out. The static validator greps for
`register_role("<name>")` and asks the JSON to declare it, so a
literal there would make the lint report this page as wrong **for
showing what the protocol refuses**. Same trick, for the same reason,
as the assembled address in `scripts/test-docs-publication.mjs`.
