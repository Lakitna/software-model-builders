# model-builders — agent memory

Standing rules, deliberate exceptions and durable facts for this repo: two WYSIWYG model builders
(test pyramid, shift-left-right graph) shipped as one static site from one pnpm workspace. Each
builder is its own `apps/` package (model, render, editor, styles); shared code is bundled at build
time. Topics: `build.md`, `monorepo.md`, `chrome-ui.md`, `styles.md`, `fonts.md`, `rendering.md`,
`layout-and-export.md`, `model-and-shapes.md`, `tests.md`, `shift-left-right.md`,
`design-constraints.md`, `licensing.md`.

`PLAN*.md`, `TASKS.md`, `ISSUES.md` are **scratch**: they may be deleted at any time, so nothing
load-bearing (no test, script, build step, doc or code comment) may read them, and knowledge that
must survive is written here. No plan is part of the record — the rules below always win. A plan's
ID series is scratch too: once the plan file is deleted its letters are free again, so a new plan
picks its own series without checking what history used — except `T`, which belongs to `TASKS.md`.

## Commits belong to the owner

**Never run `git commit` (or any commit-producing command).** When a change is complete and
verified, report the state and ask the owner to commit.

## A defect is not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it in
`ISSUES.md` at the repo root and delete that entry as part of the fix — when the last entry is gone,
delete the file (it does not exist today; create it for the first new defect). Nothing may depend on
it. What a resolved issue taught us belongs in the matching `agent_memory/` file — the log is
scratch, the memory is the record, which is why code comments point at `agent_memory/` and never at
`ISSUES.md`. A test that pins an expected-red defect states the observed value and the owning `REQ`.

## A batched request that partly cannot be done leaves an ID

**When one request carries several tasks, anything you cannot do right away is analysed and filed in
`TASKS.md` with an ID** (`T1`, `T2`, … — always the `T` series, assigned in order, never reused),
and the reply names it. `T` is this log's own namespace whatever else reuses a letter, so an entry
is never `K1` or `R3`. An entry records what was asked, why it was deferred, the analysis, and what
would unblock it; when it ships the row is **removed**, not marked done. The durable half — the
blocker, the design, the lesson — goes into the matching `agent_memory/` file, so deleting
`TASKS.md` costs nothing but the list. A single-task request never creates an entry: it is done, or
it is asked about — try first and say if an attempt was reverted.

## A workaround is not a fix

**Never present a workaround as a fix unless the owner says so.** Lowering a worker pool,
suppressing a lint rule, adding a retry or raising a timeout make a symptom disappear while the
defect stands (pinning the e2e pool to 2 more than doubled the runtime and fixed nothing). When you
meet a defect you cannot fix properly: leave the configuration as it is, record it in `ISSUES.md`
with the evidence and the durable fix, and say plainly that it is unfixed. Only the owner can accept
a workaround; it then belongs in "Deliberate exceptions" below — never described as fixed.

## Deliberate exceptions (not bugs — do not "fix")

- **Classic exports carry no embedded fonts** — it uses the OS stack (`typography.fonts: []`).
- **No legacy `localStorage` migration:** unknown keys and old payload versions fall back to the
  default style/model by design.
- **User-visible text is never upper-cased** (`text-transform: none`, tracking ≤ 0.2px) — the owner
  has dyslexia. A test asserts it; do not "improve" it.
- **`?validate-styles` writes only to the console** — a developer affordance, not a UI feature.
- **The footer says CC BY 4.0 while the code is MIT** — dual licensing, see `licensing.md`.

## Settled by the shared-package refactor — do not reopen without asking

- **Do not merge the two renderers, editors or models.** Pyramid geometry (layered trapezoids, one
  wobble per side) and graph geometry (Catmull-Rom, densify-then-jitter) share an idea, not a
  computation. Only the _vocabulary_ (`@repo/styles`) and the inline text editor (`@repo/ui`) are
  shared.
- **Do not share `PALETTE`.** The arrays are seeded differently on purpose — the graph needs
  cyan/pink/violet first.
- **Do not rename public identifiers:** style ids, `#s=`, `#p=`, `model-builders:*` storage keys,
  bundle names, `data-*` editor attributes.
- **Do not touch the e2e worker count, timeouts, retries or `maxDiffPixels`** — all measured, none
  is a refactoring lever.
- **Never reseed a visual baseline as part of a refactor** — only for an intentional visual change,
  in its own change, with the owner's agreement.
- `packages/builder/src/payload.ts` (not `hash.ts`) is the `#p=` envelope; the FNV-1a seed hash in
  `@repo/svg` is the other one. Two things once called `hash.ts` produced a stale comment.
- **Payoff is one implementation, not fewer lines:** earlier batches moved ~1,000 shared lines and
  barely moved app line counts — that is the expected shape of plumbing work.
- The `_`-prefix for an unused parameter is enforced by `noUnusedParameters`; no audit is needed.
