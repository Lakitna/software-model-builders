# model-builders — agent memory

Index for this repo: the standing rules, the deliberate exceptions, and where each topic lives. Two
WYSIWYG model builders (test pyramid, shift-left-right graph) shipped as one static site from one
pnpm workspace; each builder is its own `apps/` package (model, render, editor, styles) plus its
`fonts/` folder, and shared code is bundled at build time.

`PLAN*.md`, `TASKS.md` and `ISSUES.md` are all **scratch**: they carry current work and may be
deleted at any time, so nothing load-bearing (no test, script, build step, doc or code comment) may
read them, and knowledge that must survive is written here in `agent_memory/`. No plan is part of
the record — the rules below always win.

## Working rule: commits belong to the owner

**Never run `git commit` (or any commit-producing command).** When a change is complete and
verified, report the state and ask the owner to commit.

## Working rule: defects are not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it in
`ISSUES.md` at the repo root, and delete that entry as part of the fix — when the last entry is
gone, delete the file. (The file does not exist today; create it for the first new defect.) Nothing
may depend on `ISSUES.md` (no test, script, build step or doc reads it). What a resolved issue
taught us belongs in the matching `agent_memory/` file, not in the log — the log is scratch, the
memory is the record, which is why comments in code point at `agent_memory/` and never at
`ISSUES.md`. A test that pins an expected-red defect states the observed value and the owning `REQ`
so the fix can flip it green.

## Working rule: a batched request that partly cannot be done leaves an ID, not a shrug

**When the owner sends several tasks or fixes in one request, anything you cannot do right away is
analysed and filed in `TASKS.md` with an ID** (`T1`, `T2`, … — assigned in order, never reused). The
reply must say a task was filed and name its ID, so it can be referred to in shorthand later. An
entry records what was asked, why it was deferred, the analysis or a pointer to it, and what would
unblock it; once it ships the row is **removed** (not marked done) — the ID stays spent, so it is
never renumbered.

`TASKS.md` is scratch (see above), so the ID is not the record: **the durable half of every deferred
task — the blocker, the design, the lesson — goes into the matching `agent_memory/` file**, and the
entry may point at a `PLAN*.md` for the long form. Deleting `TASKS.md` must cost nothing but the
list. (`TASKS.md` was deleted once its T1–T3 had shipped and was recreated 2026-10-30 for **T4–T6**,
the test-stability items; T1–T3 stay spent.)

**Do not do this for a single-task request** — that one is either done or it is a question. And the
rule is not licence to defer quietly: try first. If an attempt fails, say that it was attempted and
reverted rather than presenting the plan as if the work had never been tried.

## Working rule: a workaround is not a fix

**Never present a workaround as a fix unless the owner says so.** Lowering the Playwright worker
pool, suppressing or widening a lint rule, adding a retry, or raising a timeout all make a symptom
disappear while the defect stands — and they usually cost something real (pinning the e2e pool to 2
more than doubled suite runtime and fixed nothing about renderer contention). When you meet a defect
you cannot fix properly:

1. leave the offending configuration or behaviour as it is;
2. enter the defect in `ISSUES.md` with the evidence and the durable fix;
3. say plainly that the defect is unfixed, rather than reporting the suite as green.

Only the owner can accept a workaround. If they do, it belongs in "Deliberate exceptions" below —
never in `ISSUES.md`, and never described as fixed. Deleting an `ISSUES.md` entry is part of the
fix, so a workaround leaves it in place.

## Deliberate exceptions (not bugs — do not "fix")

- **Classic exports carry no embedded fonts.** It uses the OS stack (`typography.fonts: []`), so its
  SVG legitimately has no `@font-face` block.
- **No legacy `localStorage` migration.** Unknown keys and old payload versions fall back to the
  default style/model by design.
- **User-visible text is never upper-cased** (`text-transform: none`, tracking ≤ 0.2px) — the owner
  has dyslexia. A test asserts it; do not "improve" it with letter-spacing.
- **`?validate-styles` writes only to the console.** A developer affordance, not a UI feature.
- **The footer states CC BY 4.0 while the code is MIT.** Dual licensing: code MIT, model content CC
  BY 4.0. See `licensing.md`; do not rewrite the footer or drop the CC marks.

## Settled by the shared-package refactor (R1–R14) — do not reopen without asking

The refactor plan is finished and deleted; these are its standing conclusions, not open work.

- **Do not merge the two renderers, editors or models.** Pyramid geometry (layered trapezoids, one
  wobble per side) and graph geometry (Catmull-Rom, densify-then-jitter) share an idea, not a
  computation. The editors' interaction models differ (layer drag/width handles vs
  curve/point/phase/ legend). Only the _vocabulary_ is shared (`@repo/styles`) and the inline text
  input is one implementation (`@repo/ui`'s `createInlineTextEditor`).
- **Do not share `PALETTE`.** The two arrays are seeded differently on purpose — the graph needs
  cyan/pink/violet first for shift-left/traditional/shift-right. Sharing changes default colours.
- **Do not rename public identifiers:** style ids, `#s=`, `#p=`, `model-builders:*` storage keys,
  bundle names, `data-*` editor attributes.
- **Do not touch the e2e worker count, timeouts, retries or `maxDiffPixels`.** All are measured,
  none is a refactoring lever (see the "a workaround is not a fix" rule above).
- **Never reseed a visual baseline as part of a refactor.** Only for an intentional visual change,
  in its own change, with the owner's agreement.
- **Payoff is one implementation, not fewer lines.** Earlier batches moved ~1,000 shared lines and
  barely moved app line counts; that is the expected shape of plumbing work.
- **`packages/builder/src/payload.ts` (not `hash.ts`) is the `#p=` envelope**; the FNV-1a seed hash
  in `@repo/svg` is the other one. Two different things called `hash.ts` once produced a stale
  comment — keep the names apart.
- **The `_`-prefix unused-parameter convention is enforced by the compiler,** not by convention:
  with `noUnusedParameters` on, an unused parameter that is not `_`-prefixed fails `typecheck`. No
  audit is needed to keep it honest.
- **The two `applyFillChoice` copies had drifted — FIXED 2026-10-30.** The pyramid's dropped
  `gradientAngle` when a shape leaves a gradient; the graph's did not (both parsers drop the field
  when there are no stops, so URLs were unaffected — only the in-memory models differed). The
  transition is now `@repo/styles`'
  `applyFillChoiceToShape(shape, choice, { fills, index, colour, ink })`: one pure function,
  unit-tested per `FillChoice.kind`, plus the two field-drop rules (a hatch owns `patternScale`, a
  ramp owns `gradientAngle`). Callers repaint and hand the chips back; an unknown value is the
  _caller's_ branch (nothing to apply), never a silent wipe.
- **FILL PLUMBING IS ONE IMPLEMENTATION (2026-10-30).** `@repo/ui`'s `createShapeFillControls`
  (`src/fill-controls.ts`) owns the whole `ColorPickerFills` object and the `onInput` branch chain
  both editors used to re-implement: the menu, the chips, `selectStop`, the pattern scale, the
  gradient stops and direction, the live gradient-stop/hatch/solid edits, the trigger's seed and
  label, and dropping a default opacity on close. An app supplies only `shape()`, `fills()`,
  `index()`, `ink()`, `repaint()`, `onLive()`, `defaultOpacity`, `opacityBounds`, `solidLabel` and
  three surgical `patch` callbacks. Do not re-add per-app fill wiring. `@repo/styles` also owns
  `patternTile` (the one hatch geometry — `@repo/svg`'s `patternElement` and the picker's chip mask
  both build from it) and `createStyleValidator` (the one contrast loop).

## Topic files

| File                    | Covers                                                         | Scope        |
| ----------------------- | -------------------------------------------------------------- | ------------ |
| `monorepo.md`           | layout, catalog, scripts, packages, ports, boundaries          | site-wide    |
| `build.md`              | tsdown, tsconfig/TS version, lint, serve, font build           | site-wide    |
| `tests.md`              | component/GUI/site tiers, helpers, Playwright config, gotchas  | site-wide    |
| `licensing.md`          | dual licence (code MIT, content CC BY 4.0), fonts              | site-wide    |
| `design-constraints.md` | owner preferences (dyslexia, accents, simplest implementation) | site-wide    |
| `fonts.md`              | hashed woff2 pipeline, lazy injection, export data URIs        | both apps    |
| `styles.md`             | the 7 style ids and their palettes                             | pyramid only |
| `model-and-shapes.md`   | `layers`/`widths`, URL state, presets, shapes                  | pyramid only |
| `rendering.md`          | fills/patterns/gradients, two-pass paths, jitter, text         | pyramid only |
| `layout-and-export.md`  | layout rules, export dialogs, PNG/SVG pipeline                 | pyramid only |
| `chrome-ui.md`          | chrome CSS vars, canvas sizing, drag performance               | pyramid only |
| `shift-left-right.md`   | graph model, snap-to-phase editing, wire format, presets       | graph only   |
