# Risks — harness-scaffold (`@repo/harness-scaffold`)

The generic template renderer: walk, placeholder substitution and validation, formatting and target
writes. Every row cites the unit spec that owns its proof.

Medium+ totals: 3 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                       | Tier   | Kind           | Status |
| -------------------------- | ------ | -------------- | ------ |
| `RISK-harness-scaffold-01` | medium | test-integrity | tested |
| `RISK-harness-scaffold-02` | medium | test-integrity | tested |
| `RISK-harness-scaffold-03` | medium | test-integrity | tested |

### RISK-harness-scaffold-01 — A template render problem reaches the disk

| Field        | Value                                                                                                                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                               |
| Failure      | `renderTemplateDirectory` drops a problem check, so an unknown placeholder, an unresolved token left after substitution in the content or target path, an unparsable `package.json` or a formatter error produces no problem and the caller writes a broken target.                                                                          |
| Impact       | 3 (Moderate): a generated target starts with a literal placeholder in a file or path, or invalid JSON; fixing the template or substitution recovers.                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the checks run on every rendered template; a template or substitution edit is the path in.                                                                                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-harness-scaffold-01`                                                                                                                                                                                                                                                                                                                    |
| Red if       | An unknown placeholder, a token left in the rendered content or target path, a malformed `package.json` or a throwing formatter yields no problem naming the target.                                                                                                                                                                         |
| Mutation     | Drop the unknown-placeholder push in `renderTemplateDirectory`, the leftover check in `collectTemplateProblems`, the target-path leftover check, the `JSON.parse` catch in `collectTemplateProblems`, or the formatter `try`/`catch` in `renderTemplateDirectory` (`harness/scaffold/src/index.ts`); the case's `problems` expectations red. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-01 a
  template render problem reaches the disk > walks nested templates, strips .tmpl and substitutes
  placeholders in paths and content"
- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-01 a
  template render problem reaches the disk > reports unknown placeholders, unresolved tokens, a
  malformed package.json and a formatter error"
- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-01 a
  template render problem reaches the disk > reports an unresolved token left in a target path"
- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-01 a
  template render problem reaches the disk > collects a leftover placeholder and a malformed
  package.json for one rendered file"

### RISK-harness-scaffold-02 — A rendered template is not written to its target

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                      |
| Failure      | `writeRenderedTemplates` skips a file or writes without creating the parent directory, so a rendered target is missing or the write throws before later files land. |
| Impact       | 3 (Moderate): the generated target is incomplete and the caller sees a thrown write; fixing the helper and retrying recovers.                                       |
| Likelihood   | 2 (Unlikely): the helper is a small loop; a refactor drops the directory creation or a file.                                                                        |
| Tier         | medium                                                                                                                                                              |
| Requirements | `REQ-harness-scaffold-02`                                                                                                                                           |
| Red if       | A nested rendered file's parent directory is missing or either written file's bytes differ from its rendered content.                                               |
| Mutation     | Drop the recursive `mkdir` or one `writeFile` in `writeRenderedTemplates` (`harness/scaffold/src/index.ts`); the write case reds.                                   |
| Verified     | read, 2026-12-21                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-02 a
  rendered template is written to its target > creates missing parent directories and writes every
  rendered file"

### RISK-harness-scaffold-03 — A rendered file is not formatted as its target type

| Field        | Value                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                  |
| Failure      | `formatTemplate` ignores an oxfmt failure or passes the wrong file path so a rendered file is unchecked, unformatted or formatted for the wrong parser.                                                         |
| Impact       | 3 (Moderate): a generated file fails the repository format check or is accepted with a formatter error hidden; fixing the formatter call recovers.                                                              |
| Likelihood   | 2 (Unlikely): the helper is one spawn; a path or status edit reaches it.                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                          |
| Requirements | `REQ-harness-scaffold-03`                                                                                                                                                                                       |
| Red if       | `formatTemplate` returns unformatted output for a TypeScript file or accepts a non-zero oxfmt exit.                                                                                                             |
| Mutation     | Drop the `status !== 0` throw, return the input content unchanged, or hardcode the `--stdin-filepath` extension in `formatTemplate` (`harness/scaffold/src/index.ts`); the formatting or new refusal case reds. |
| Verified     | probe (`pnpm exec vitest run --root tmp/probe-scaffold`, red at the non-zero-oxfmt case when the `status !== 0` throw is skipped), 2026-12-22                                                                   |
| Status       | tested                                                                                                                                                                                                          |

**Tests**

- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-03 a
  rendered file is not formatted as its target type > formats one rendered file through the
  repository oxfmt CLI"
- unit — `harness/scaffold/tests/unit/render-template.test.ts` — "RISK-harness-scaffold-03 a
  rendered file is not formatted as its target type > throws on a non-zero oxfmt exit and selects
  the parser from the target path"
