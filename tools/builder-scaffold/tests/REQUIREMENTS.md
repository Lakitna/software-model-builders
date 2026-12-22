# Requirements — builder-scaffold

The `@repo/builder-scaffold` product scaffolder (`pnpm run create builder <name>`) and its runtime
asset `tools/builder-scaffold/template-builder/`. Its `tests/unit` specs read and render the
template and spawn the compiled `builder-scaffold` entry.

### REQ-tool-scaffold-01 — The template follows the current app pattern

- `tools/builder-scaffold/template-builder` emits the shared tsconfig chain, the
  `describeShellFrame` suite, `src/app-meta.ts`, a `createBuilderEntry` boot, the shared vocabulary
  and the style factory, and no module the manifest replaced.

### REQ-tool-scaffold-02 — The templates render cleanly

- Only the placeholders `builder-scaffold` substitutes appear in a template, no placeholder is left
  after rendering, a rendered test template cites no `REQ` marker, and the rendered `tests/RISKS.md`
  maps six risks to the generated requirements.

### REQ-tool-scaffold-03 — The scaffolder refuses a bad name, an existing app or a broken render

- `builder-scaffold` rejects a name outside `[a-z][a-z\d-]*`, refuses an existing `apps/<name>/`,
  renders every template to memory before writing, inserts the landing card at its marker, writes
  the agent memory, and exits non-zero on any render problem.
