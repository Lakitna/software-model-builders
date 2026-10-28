# model-builders — agent memory

Index for this repo: the standing rules, the deliberate exceptions, and where each topic lives. Two
WYSIWYG model builders (test pyramid, shift-left-right graph) shipped as one static site from one
pnpm workspace; every builder is three files plus its `fonts/` folder, and shared code is bundled at
build time.

Open refactoring work is planned in `PLAN.md` at the repo root: batched items R1–R14, each with its
own gate. It is the backlog, not a rule — the rules below still win.

## Working rule: commits belong to the owner

**Never run `git commit` (or any commit-producing command).** When a change is complete and
verified, report the state and ask the owner to commit.

## Working rule: defects are not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it in
`ISSUES.md` at the repo root, and delete that entry as part of the fix — when the last entry is
gone, delete the file. Nothing may depend on `ISSUES.md` (no test, script, build step or doc reads
it). What a resolved issue taught us belongs in the matching `agent_memory/` file, not in the log —
the log is scratch, the memory is the record, which is why comments in code point at `agent_memory/`
and never at `ISSUES.md`. A test that pins an expected-red defect states the observed value and the
owning `REQ` so the fix can flip it green.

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
