# Risks — builder-scaffold (ids kept)

The scaffolder's template asset and the `builder-scaffold` script. The template is covered by
`tools/builder-scaffold/tests/unit/app-template.test.ts` (which also owns `RISK-82` and `RISK-84`)
and the script's guards by `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts`, so this
ledger cites a tool unit spec throughout. Every row is one claim with one `Mutation` and the case or
gate that reds it; the four bundled rows from the 2026-12-09 seed were split per
`agent_memory/tests.md`, and `RISK-tool-scaffold-04` flipped from `gap` to `tested` when the
2026-12-10 landing-card fix and its case landed.

Medium+ totals: 8 tested · 10 partial · 1 gap · 0 stale · 1 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status  |
| ----------------------- | ------ | -------------- | ------- |
| `RISK-tool-scaffold-01` | medium | test-integrity | partial |
| `RISK-tool-scaffold-02` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-03` | medium | test-integrity | partial |
| `RISK-tool-scaffold-04` | medium | test-integrity | partial |
| `RISK-tool-scaffold-05` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-06` | medium | test-integrity | partial |
| `RISK-tool-scaffold-07` | medium | test-integrity | partial |
| `RISK-tool-scaffold-08` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-09` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-10` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-11` | medium | test-integrity | suspect |
| `RISK-tool-scaffold-13` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-14` | medium | test-integrity | partial |
| `RISK-tool-scaffold-15` | medium | test-integrity | partial |
| `RISK-tool-scaffold-17` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-18` | medium | test-integrity | partial |
| `RISK-tool-scaffold-19` | medium | test-integrity | partial |
| `RISK-tool-scaffold-20` | medium | test-integrity | tested  |
| `RISK-tool-scaffold-21` | medium | test-integrity | partial |
| `RISK-tool-scaffold-22` | medium | test-integrity | gap     |

### RISK-tool-scaffold-01 — The template's tsconfig chain drifts from the shared preset

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                            |
| Failure      | The root or tests tsconfig template stops extending `@repo/harness-typescript-config/browser-app.json` or re-inlines `compilerOptions`, so a freshly scaffolded builder is checked under different rules than every other app and fails the shared chain. |
| Impact       | 3 (Moderate): the next builder starts off-chain and the scaffold's promises are false; a template edit and a re-scaffold recover.                                                                                                                         |
| Likelihood   | 2 (Unlikely): the template test reads the files directly; a template edit is the only path in.                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                                    |
| Red if       | `tsconfig.json.tmpl` or `tests/tsconfig.json.tmpl` stops extending the preset, or declares `compilerOptions` beyond the pinned `types: ['node']`.                                                                                                         |
| Mutation     | Re-inline `compilerOptions` in `tools/builder-scaffold/template-builder/tsconfig.json.tmpl` (reds the case's `root.compilerOptions` `toBeUndefined()`; dropping either `extends` reds its `toBe(PRESET)`).                                                |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                          |
| Status       | partial                                                                                                                                                                                                                                                   |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > emits the shared tsconfig chain"

### RISK-tool-scaffold-02 — A template gains a token `builder-scaffold` does not substitute

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                            |
| Failure      | A template gains an unknown `__TOKEN__`, so the scaffold either ships a literal placeholder into a fresh builder or refuses every run until the template is fixed.                        |
| Impact       | 3 (Moderate): the next builder starts with a visible placeholder, or the new-builder flow is blocked; a template edit recovers.                                                           |
| Likelihood   | 2 (Unlikely): a template edit is the only path in, and the case scans every raw template on each run.                                                                                     |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-tool-scaffold-02`                                                                                                                                                                    |
| Red if       | A raw template uses a token outside the `SUBSTITUTIONS` map, or a rendered template still matches `__[A-Z][A-Z\d_]*__`.                                                                   |
| Mutation     | Add `__FOO__` to a file under `tools/builder-scaffold/template-builder/` (reds the allowlist case's `expect(unknown).toEqual([])` and the render case's `expect(leftovers).toEqual([])`). |
| Verified     | read, 2026-12-29                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-84 the scaffold templates
  render cleanly > uses only the placeholders builder-scaffold substitutes"
- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-84 the scaffold templates
  render cleanly > renders every template with no placeholder left"

### RISK-tool-scaffold-03 — The scaffolder accepts a name it must refuse

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                           |
| Failure      | `builder-scaffold` accepts a name outside `[a-z][a-z\d-]*`, so a malformed `apps/<name>/` lands in the tracked tree and the landing card links to it.                    |
| Impact       | 3 (Moderate): the new-builder flow writes a broken app; deleting the directory and restoring the page recovers, and `apps/` and `site/` are tracked so git recovers too. |
| Likelihood   | 2 (Unlikely): the regex guards today; an edit that drops it is the trigger.                                                                                              |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                   |
| Red if       | `pnpm run create builder Bad_Name` writes files or exits 0, or its stderr drops the usage line.                                                                          |
| Mutation     | Drop the `/^[a-z][a-z\d-]*$/u` test at `tools/builder-scaffold/src/builder-scaffold.ts:35`.                                                                              |
| Verified     | read, 2026-12-30                                                                                                                                                         |
| Status       | partial                                                                                                                                                                  |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts` — "RISK-tool-scaffold-03 the
  scaffolder refuses a bad input > refuses a name outside the lowercase-dash pattern"

### RISK-tool-scaffold-04 — A landing-card failure leaves a half-written app the next run refuses to replace

| Field        | Value                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                      |
| Failure      | If the template write loop ever runs before the landing-card slot is validated, a marker-missing (or `site/index.html`-missing) run writes every template and throws after, leaving a full app directory with no landing card and no `agent_memory/<name>.md`; the retry then refuses because the directory exists. |
| Impact       | 3 (Moderate): the developer must delete the half-written directory and repair or restore the landing page by hand before retrying; nothing shipped is lost.                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): `readLandingCardSlot` runs before the write loop today (`builder-scaffold.ts:93`); an edit that restores the old order is the reaching state.                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                                                                                                                                                              |
| Red if       | After a marker-missing (or `site/index.html`-missing) run, `apps/<name>/` exists.                                                                                                                                                                                                                                   |
| Mutation     | Move the `await readLandingCardSlot(appName)` call at `tools/builder-scaffold/src/builder-scaffold.ts:93` back below the write loop (`:95-98`).                                                                                                                                                                     |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                    |
| Status       | partial                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts` — "RISK-tool-scaffold-03 the
  scaffolder refuses a bad input > throws instead of splicing when the marker is missing"

### RISK-tool-scaffold-05 — The template ships no shell spec file

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                  |
| Failure      | `tests/e2e/shell.spec.ts.tmpl` is missing, so a freshly scaffolded builder ships without the shared frame check and fails the app gate late.                                                    |
| Impact       | 3 (Moderate): the next builder starts off-pattern and the scaffold's promises are false; a template edit and a re-scaffold recover.                                                             |
| Likelihood   | 2 (Unlikely): the template test reads the spec directly and two prior drifts are recorded.                                                                                                      |
| Tier         | medium                                                                                                                                                                                          |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                          |
| Red if       | The shell spec template file `tests/e2e/shell.spec.ts.tmpl` is missing.                                                                                                                         |
| Mutation     | Delete `tools/builder-scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`; the cited case's `existsSync` `toBe(true)` reds. (Removing the `describeShellFrame(` call instead is `RISK-82`.) |
| Verified     | read, 2026-12-29                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > registers the shared shell suite"

### RISK-tool-scaffold-06 — The template loses the app identity declaration

| Field        | Value                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                               |
| Failure      | `src/app-meta.ts.tmpl` goes missing or `src/builder.ts.tmpl` stops declaring `APP_META`/`defineBuilderManifest`, so a freshly scaffolded builder has no identity the build and the manifest read.            |
| Impact       | 3 (Moderate): the next builder starts broken; a template edit and a re-scaffold recover.                                                                                                                     |
| Likelihood   | 2 (Unlikely): the template test reads both files directly; a template edit is the only path in.                                                                                                              |
| Tier         | medium                                                                                                                                                                                                       |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                       |
| Red if       | `src/app-meta.ts.tmpl` is missing, or `src/builder.ts.tmpl` drops `APP_META`/`defineBuilderManifest`.                                                                                                        |
| Mutation     | Delete `tools/builder-scaffold/template-builder/src/app-meta.ts.tmpl` (reds the case's `existsSync` `toBe(true)`; stripping `APP_META`/`defineBuilderManifest` from `builder.ts.tmpl` reds its `toContain`). |
| Verified     | read, 2026-12-30                                                                                                                                                                                             |
| Status       | partial                                                                                                                                                                                                      |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > declares identity in app-meta and boots through the shared entry"

### RISK-tool-scaffold-07 — The template drops the shared boot

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                            |
| Failure      | `src/index.ts.tmpl` drops `createBuilderEntry` or `tsdown.config.ts.tmpl` drops `APP_META.canvasId`, so a freshly scaffolded builder boots without the shared entry or builds without its canvas id.                                                      |
| Impact       | 3 (Moderate): the next builder starts broken; a template edit and a re-scaffold recover.                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the template test reads both files directly; a template edit is the only path in.                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                                    |
| Red if       | The rendered `index.ts` does not call `createBuilderEntry`, or the rendered tsdown config does not read `APP_META.canvasId`.                                                                                                                              |
| Mutation     | Remove `createBuilderEntry(manifest)` from `tools/builder-scaffold/template-builder/src/index.ts.tmpl` (reds the case's `toContain('createBuilderEntry')`; dropping `canvasId: APP_META.canvasId` from `tsdown.config.ts.tmpl` reds its own `toContain`). |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                          |
| Status       | partial                                                                                                                                                                                                                                                   |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > declares identity in app-meta and boots through the shared entry"

### RISK-tool-scaffold-08 — A module the manifest replaced returns to the template

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                 |
| Failure      | An `export-panels` module reappears under `src/`, so a freshly scaffolded builder ships a module the shared manifest replaced and the template is off-pattern. |
| Impact       | 3 (Moderate): the next builder starts off-pattern; a template edit and a re-scaffold recover.                                                                  |
| Likelihood   | 2 (Unlikely): the template test reads the directory directly; a template edit is the only path in.                                                             |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                         |
| Red if       | `src/export-panels.ts.tmpl` exists.                                                                                                                            |
| Mutation     | Re-add `tools/builder-scaffold/template-builder/src/export-panels.ts.tmpl` (reds the case's `existsSync` `toBe(false)`).                                       |
| Verified     | read, 2026-12-11                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > declares identity in app-meta and boots through the shared entry"

### RISK-tool-scaffold-09 — The template bypasses the style factory

| Field        | Value                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                      |
| Failure      | `src/style.ts.tmpl` seeds through `assembleStyle` or stops seeding through `defineStyle(`, so a freshly scaffolded builder bypasses the factory that owns the assembly order and the template is off-pattern.                                                                                                       |
| Impact       | 3 (Moderate): the next builder starts off-pattern; a template edit and a re-scaffold recover.                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the template test reads the file directly; a template edit is the only path in.                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                                                                                              |
| Red if       | The style template does not seed through `defineStyle(` or calls `assembleStyle`.                                                                                                                                                                                                                                   |
| Mutation     | Seed through `assembleStyle` instead of `defineStyle(` in `tools/builder-scaffold/template-builder/src/style.ts.tmpl` (reds the case's `not.toContain('assembleStyle')`; the case's `CanvasTokens` check is satisfied by a comment in that template, so the factory proof rests on `defineStyle(`/`assembleStyle`). |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > states the visual language in a vocabulary and seeds through the
  factory"

### RISK-tool-scaffold-10 — An obsolete module reappears in the template

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                       |
| Failure      | An obsolete `export`, `url-state` or `validate` module reappears under `src/`, so a freshly scaffolded builder ships a module the manifest replaced. |
| Impact       | 3 (Moderate): the next builder starts off-pattern; a template edit and a re-scaffold recover.                                                        |
| Likelihood   | 2 (Unlikely): the template test reads the directory directly; a template edit is the only path in.                                                   |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                               |
| Red if       | `src/export.ts.tmpl`, `src/url-state.ts.tmpl` or `src/validate.ts.tmpl` exists.                                                                      |
| Mutation     | Re-add `tools/builder-scaffold/template-builder/src/url-state.ts.tmpl` (reds the case's obsolete-module loop).                                       |
| Verified     | read, 2026-12-11                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > ships no module the manifest replaced"

### RISK-tool-scaffold-11 — The substitution map loses a token its templates use

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                         |
| Failure      | The script's `substitutions` map loses a token a template still uses; the unit cases' hand-copied `SUBSTITUTIONS` stay green, so only the script's own render loop refuses — without that guard a literal token ships. |
| Impact       | 3 (Moderate): the new-builder flow is blocked until the map is fixed, or a literal token ships; a map edit recovers.                                                                                                   |
| Likelihood   | 2 (Unlikely): a script-side rename or removal is the trigger, and the unit cases are blind to it by design.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                 |
| Requirements | `REQ-tool-scaffold-02`                                                                                                                                                                                                 |
| Red if       | A template token missing from the script's map is not refused before any write.                                                                                                                                        |
| Mutation     | Remove `__DATE__` from the `substitutions` map in `tools/builder-scaffold/src/builder-scaffold.ts:54-62`.                                                                                                              |
| Verified     | read, 2026-12-30                                                                                                                                                                                                       |
| Status       | suspect                                                                                                                                                                                                                |

**Tests**

- gate — the render loop's unknown-token push and `collectProblems` in
  `tools/builder-scaffold/src/builder-scaffold.ts:54-62,72-79` and `harness/scaffold/src/index.ts`
  `renderTemplateDirectory` - "rejects a template token the substitution map no longer provides,
  before any write"

### RISK-tool-scaffold-13 — A rendered test template cites a REQ marker

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                     |
| Failure      | A rendered `.ts` test template cites a `REQ` marker, so a freshly scaffolded builder's suite is a `verify:risks` error on arrival. |
| Impact       | 3 (Moderate): the next builder's suite fails the gate before anyone edits it; a template edit and a re-scaffold recover.           |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders the test templates on each run.                                |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-tool-scaffold-02`                                                                                                             |
| Red if       | A rendered `.test.ts.tmpl` or `.spec.ts.tmpl` matches `\bREQ-`.                                                                    |
| Mutation     | Add a `REQ` marker to `tools/builder-scaffold/template-builder/tests/unit/model.test.ts.tmpl` (reds the case's `not.toMatch`).     |
| Verified     | read, 2026-12-11                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-84 the scaffold templates
  render cleanly > renders the test templates without a requirement marker"

### RISK-tool-scaffold-14 — The scaffolder overwrites an existing app

| Field        | Value                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                         |
| Failure      | `builder-scaffold` writes over an existing `apps/<name>/`, destroying a tracked app's working files.   |
| Impact       | 3 (Moderate): a developer loses an app's files; git recovers them, and the refusal is the normal path. |
| Likelihood   | 2 (Unlikely): the `hasPath` refusal guards today; an edit that drops it is the trigger.                |
| Tier         | medium                                                                                                 |
| Requirements | `REQ-tool-scaffold-03`                                                                                 |
| Red if       | An existing `apps/<name>/` is overwritten (its sentinel file changes), or the run exits 0.             |
| Mutation     | Drop the `hasPath(appDirectory)` refusal at `tools/builder-scaffold/src/builder-scaffold.ts:46-50`.    |
| Verified     | read, 2026-12-30                                                                                       |
| Status       | partial                                                                                                |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts` — "RISK-tool-scaffold-03 the
  scaffolder refuses a bad input > refuses an existing app directory"

### RISK-tool-scaffold-15 — The scaffolder writes past a broken render

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `builder-scaffold` proceeds past the `problems.length > 0` check, so a template that does not render cleanly is written or the run exits 0.                                                                                                                                                                                                                                                                   |
| Impact       | 3 (Moderate): a broken app lands in the tracked tree with no refusal; deleting the directory recovers.                                                                                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the render-before-write check guards today; an edit that skips it is the trigger.                                                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                                                                                                                                                                                                                                                        |
| Red if       | A run whose templates do not render fails to print 'does not render cleanly' and exit non-zero, or writes files anyway.                                                                                                                                                                                                                                                                                       |
| Mutation     | Skip the `if (problems.length > 0)` check at `tools/builder-scaffold/src/builder-scaffold.ts:72-79`. Probe: the run then exits 1 only through the later missing-`site/index.html` ENOENT and prints no refusal, redding the case at its `toContain('does not render cleanly')`; the case's `existsSync` half stays green under this mutation because the fixture's missing site throws before the write loop. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                              |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts` — "RISK-tool-scaffold-03 the
  scaffolder refuses a bad input > writes nothing when a template does not render"

### RISK-tool-scaffold-17 — A dry run writes the app it should only preview

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                         |
| Failure      | `--dry-run` writes `apps/<name>/`, inserts the landing card and writes `agent_memory/<name>.md` despite the preview flag, so the developer gets a real scaffold they asked to preview. |
| Impact       | 3 (Moderate): the developer must delete the app directory, revert `site/index.html` and remove the memory file; git recovers the tracked files.                                        |
| Likelihood   | 2 (Unlikely): the branch's `return` guards today; an edit that drops it is the trigger.                                                                                                |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                                 |
| Red if       | `pnpm run create builder <name> --dry-run` writes `apps/<name>/`, mutates `site/index.html`, or writes `agent_memory/<name>.md`.                                                       |
| Mutation     | Delete the `return` at the end of the `isDryRun` branch (`tools/builder-scaffold/src/builder-scaffold.ts:81-89`), so the flow falls through to the write loop.                         |
| Verified     | read, 2026-12-15                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/builder-scaffold.test.ts` — "RISK-tool-scaffold-17 a dry
  run previews without writing > previews every file and writes nothing"

### RISK-tool-scaffold-18 — The template manifest drops `tsrs` or declares `typescript` again

| Field        | Value                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                     |
| Failure      | The template's `package.json.tmpl` omits the `tsrs` devDependency or declares `typescript` again, so a freshly scaffolded builder's `typecheck` scripts invoke a compiler that is not installed (or carry an unused old one) and its first `typecheck` or `build` fails or drifts. |
| Impact       | 3 (Moderate): the next builder fails its first typecheck or build; a template edit and a re-scaffold recover.                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the template test reads the manifest on every run.                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                                                                  |
| Red if       | `tools/builder-scaffold/template-builder/package.json.tmpl` does not declare `tsrs` in `devDependencies`, or declares `typescript`.                                                                                                                                                |
| Mutation     | Remove `"tsrs": "catalog:"` from `devDependencies` in `tools/builder-scaffold/template-builder/package.json.tmpl` (reds `expect(devDependencies.tsrs).toBe('catalog:')`); adding `"typescript": "catalog:"` reds its `toBeUndefined()`.                                            |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                   |
| Status       | partial                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > typechecks with tsrs and declares tsrs instead of typescript"

### RISK-tool-scaffold-19 — The scaffold template drops the canvas-pointer kit wiring

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                  |
| Failure      | The scaffold template stops importing `createCanvasPointer` from `@repo/ui` or calling it, so a freshly scaffolded builder ships a hand-built press-dispatch skeleton or no wired editor and the template's promises are false. |
| Impact       | 3 (Moderate): the next builder starts without the shared press-dispatch entry point; a manual repair or a re-scaffold is needed.                                                                                                |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the package test reads the template on every run.                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                          |
| Red if       | Comment-stripped `src/editor/pointer.ts.tmpl` does not import `createCanvasPointer` from `@repo/ui`, does not call it with an empty candidate list, or hand-builds a `pointerdown` listener.                                    |
| Mutation     | Remove the `createCanvasPointer` import from `tools/builder-scaffold/template-builder/src/editor/pointer.ts.tmpl`.                                                                                                              |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                |
| Status       | partial                                                                                                                                                                                                                         |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > wires the canvas-pointer kit from @repo/ui into the generated editor"

### RISK-tool-scaffold-20 — The scaffold's playwright config template loses the PlaywrightTestConfig annotation

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | The scaffold's `playwright.config.ts.tmpl` drops the explicit `PlaywrightTestConfig` annotation on its config export, so a freshly scaffolded builder's declaration-emitting `typecheck:config` fails with TS2883 instead of compiling. |
| Impact       | 3 (Moderate): the next builder fails `typecheck:config` and `build` on its first run; a manual annotation repair or a re-scaffold recovers.                                                                                             |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the package test reads the template on every run.                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                  |
| Red if       | The scaffold's `playwright.config.ts.tmpl` no longer declares the annotated `const config: PlaywrightTestConfig` binding, so a freshly scaffolded builder's declaration emit fails TS2883.                                              |
| Mutation     | Delete the `: PlaywrightTestConfig` annotation from the `const config` binding in `tools/builder-scaffold/template-builder/playwright.config.ts.tmpl`.                                                                                  |
| Verified     | probe (pnpm exec vitest run --root tmp/probe-tscfg-annot, red), 2026-12-20                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > annotates the playwright config so declaration emit stays local"

### RISK-tool-scaffold-21 — The template's style seed hardcodes its canvas palette

| Field        | Value                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                              |
| Failure      | `src/style.ts.tmpl` stops value-importing `STYLE_COLORS` from `@repo/styles` or hardcodes its classic canvas colours as hex literals, so a freshly scaffolded builder starts with a private palette copy that drifts from the shared table. |
| Impact       | 3 (Moderate): the next builder starts with its own palette copy; a template edit and a re-scaffold recover.                                                                                                                                 |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the package test reads the template on every run.                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                      |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                      |
| Red if       | The style template hardcodes a hex canvas colour or does not value-import `STYLE_COLORS` from `@repo/styles`.                                                                                                                               |
| Mutation     | Revert the canvas block in `tools/builder-scaffold/template-builder/src/style.ts.tmpl` to the literal light/dark hex maps and drop `STYLE_COLORS` from the import; the case's value-import, `background:` and hex-literal assertions red.   |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                            |
| Status       | partial                                                                                                                                                                                                                                     |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > states the visual language in a vocabulary and seeds through the
  factory"

This entry cites the case's palette-provenance assertions; the case's factory assertions belong to
`RISK-tool-scaffold-09`.

### RISK-tool-scaffold-22 — A successful scaffold skips the landing card or memory file

| Field        | Value                                                                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                           |
| Failure      | A successful non-dry-run `builder-scaffold` run writes the rendered templates but skips the landing-card insertion or `agent_memory/<name>.md` write (or puts the card at the wrong place), so a freshly scaffolded app has no landing card or memory file while the script exits 0.     |
| Impact       | 3 (Moderate): the scaffolded app is missing its landing card or memory file; re-running after a fix recovers.                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): no existing test runs a successful non-dry scaffold; an edit to the write order reaches it.                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                                                                                                                                   |
| Red if       | After a successful `pnpm run create builder <name>` run (valid marked `site/index.html`, `agent_memory/` present), `site/index.html` lacks the card for `./<name>/` at the `<!-- builders:end -->` marker, `apps/<name>/` lacks a rendered file, or `agent_memory/<name>.md` is missing. |
| Mutation     | Delete `await addLandingCard(appName, title)` at `builder-scaffold.ts:100` (or `await writeAgentMemory(appName, title, port)` at `:101`); no existing test runs a successful non-dry scaffold, so the suite stays green.                                                                 |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                         |
| Status       | gap                                                                                                                                                                                                                                                                                      |

**Tests**
