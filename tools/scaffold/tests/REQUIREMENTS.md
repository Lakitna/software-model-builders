# Requirements — tool-scaffold

The `@repo/tool-scaffold` scaffolder (`pnpm run create builder <name>`) and its runtime asset
`tools/scaffold/template-builder/`. `tools/scaffold` has no `tests/unit` tier; the template is read
and rendered by `packages/typescript-config/tests/unit/app-template.test.ts`, which is a citation
surface.

### REQ-tool-scaffold-01 — The template follows the current app pattern

- `tools/scaffold/template-builder` emits the shared tsconfig chain, the `describeShellFrame` suite,
  `src/app-meta.ts`, a `createBuilderEntry` boot, the shared vocabulary and the style factory, and
  no module the manifest replaced.

### REQ-tool-scaffold-02 — The templates render cleanly

- Only the placeholders `create-builder` substitutes appear in a template, no placeholder is left
  after rendering, a rendered test template cites no `REQ` marker, and the rendered `tests/RISKS.md`
  maps six risks to the generated requirements.

### REQ-tool-scaffold-03 — The scaffolder refuses a bad name, an existing app or a broken render

- `create-builder` rejects a name outside `[a-z][a-z\d-]*`, refuses an existing `apps/<name>/`,
  renders every template to memory before writing, inserts the landing card at its marker, writes
  the agent memory, and exits non-zero on any render problem.
