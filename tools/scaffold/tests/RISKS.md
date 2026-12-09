# Risks — tool-scaffold (`@repo/tool-scaffold`)

The scaffolder's template asset and the `create-builder` script. There is no
`tools/scaffold/tests/unit` tier: the template is covered by
`packages/typescript-config/tests/unit/app-template.test.ts` (which also owns `RISK-pkg-tscfg-07`
and `RISK-pkg-tscfg-09`), so this ledger is thin and heavily cites a package spec. The script's own
guards are covered by `packages/typescript-config/tests/unit/create-builder.test.ts`.

Medium+ totals: 3 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status |
| ----------------------- | ------ | -------------- | ------ |
| `RISK-tool-scaffold-01` | medium | test-integrity | tested |
| `RISK-tool-scaffold-02` | medium | test-integrity | tested |
| `RISK-tool-scaffold-03` | medium | model          | tested |

### RISK-tool-scaffold-01 — The template falls behind the current app pattern

| Field        | Value                                                                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                             |
| Failure      | The template stops extending the shared tsconfig preset, drops the `describeShellFrame(` registration, loses `src/app-meta.ts` or the `createBuilderEntry` boot, bypasses the style vocabulary/factory, or ships a module the manifest replaced, so a freshly scaffolded builder is born broken or off-pattern.            |
| Impact       | 3 (Moderate): the next builder starts broken and the scaffold's promises are false; a manual repair or a template edit and re-scaffold recovers.                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): the template test reads the templates directly and two prior drifts are recorded.                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-tool-scaffold-01`                                                                                                                                                                                                                                                                                                     |
| Red if       | `tsconfig.json.tmpl` re-inlines `compilerOptions` or stops extending the preset, `shell.spec.ts.tmpl` is missing or does not call `describeShellFrame(`, `app-meta.ts.tmpl` is missing, `builder.ts.tmpl` stops using `defineBuilderManifest`/`APP_META`, or an obsolete `export`/`url-state`/`validate` module reappears. |
| Mutation     | Re-inline `compilerOptions` in `tools/scaffold/template-builder/tsconfig.json.tmpl`, or remove `describeShellFrame(` from `tools/scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > emits the shared tsconfig chain"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > registers the shared shell suite"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > declares identity in app-meta and boots through the
  shared entry"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > states the visual language in a vocabulary and seeds
  through the factory"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > ships no module the manifest replaced"

### RISK-tool-scaffold-02 — A template renders with a leftover or unknown token

| Field        | Value                                                                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                          |
| Failure      | A template gains an unknown `__TOKEN__`, keeps a placeholder after substitution, a rendered test template cites a `REQ` marker, or the rendered `tests/RISKS.md` no longer declares six risks mapping to the generated requirements, so a freshly scaffolded builder ships a literal token or a ledger that cannot pass `verify:risks`. |
| Impact       | 3 (Moderate): the next builder starts with a visible placeholder or a ledger that no longer maps its requirements; a manual repair or a re-scaffold recovers.                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every template on each run.                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-scaffold-02`                                                                                                                                                                                                                                                                                                                  |
| Red if       | A rendered template still matches `__[A-Z][A-Z\d_]*__`, a raw template uses a token `create-builder` does not substitute, the rendered `tests/RISKS.md` does not declare `RISK-app-<name>-01..06` with the matching requirements, or a rendered `.ts` test template cites a `REQ` marker.                                               |
| Mutation     | Add an unknown `__TOKEN__` to a template, or drop `RISK-app-__APP_NAME__-04` from `tools/scaffold/template-builder/tests/RISKS.md.tmpl`.                                                                                                                                                                                                |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > uses only the placeholders create-builder substitutes"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders every template with no placeholder left"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the risks ledger with six risks mapped to the
  generated requirements"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the test templates without a requirement marker"

### RISK-tool-scaffold-03 — The scaffolder writes a bad app it should have refused

| Field        | Value                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `create-builder` accepts a name outside `[a-z][a-z\d-]*`, writes over an existing `apps/<name>/`, writes files before a render problem is reported, splices the landing card when the `<!-- builders:end -->` marker is missing, or leaves a partial app after a failed render, so a malformed app or a corrupted landing page lands in the tracked tree. |
| Impact       | 3 (Moderate): the new-builder flow writes a broken app or corrupts the landing page; deleting the directory or restoring the page recovers, and `apps/` and `site/` are tracked so git recovers the overwrite.                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the guards are present today; the trigger is an edit that drops the name regex, the `hasPath` refusal, the render-before-write check or the marker check.                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-scaffold-03`                                                                                                                                                                                                                                                                                                                                    |
| Red if       | `pnpm run create builder Bad_Name` writes files or exits 0, an existing `apps/<name>/` is overwritten, a template with an unknown token is written, or the `markerIndex === -1` guard is dropped so a missing `<!-- builders:end -->` marker splices the wrong line.                                                                                      |
| Mutation     | Drop the name regex or the `hasPath(appDirectory)` refusal from `tools/scaffold/src/create-builder.ts`, return before the `problems.length > 0` check, or drop the `markerIndex === -1` throw in `addLandingCard`.                                                                                                                                        |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `packages/typescript-config/tests/unit/create-builder.test.ts` — "refuses a name outside
  the lowercase-dash pattern"
- unit — `packages/typescript-config/tests/unit/create-builder.test.ts` — "refuses an existing app
  directory"
- unit — `packages/typescript-config/tests/unit/create-builder.test.ts` — "writes nothing when a
  template does not render"
- unit — `packages/typescript-config/tests/unit/create-builder.test.ts` — "throws instead of
  splicing when the marker is missing"
