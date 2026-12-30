# Licensing (do not "correct" this)

Index: `index.md`; rules: `process.md`, `model-builders.md`. This file holds the locked facts about
the app's own licence and the policy for dependency licence obligations and waivers.

- Code is MIT and the model content is CC BY 4.0. The pyramid content (models, presets, exported
  images) is CC BY 4.0.
- The shared builder footer (`packages/ui/src/app-shell.html`) and the landing footer
  (`site/index.html`) both carry "This work is licensed under CC BY 4.0" linking to
  creativecommons.org, with the CC and BY marks only in the shared builder footer. That is the
  content licence and is intentional; never change it to MIT (the owner reverts any change to MIT).
- Bundled fonts stay OFL because they are redistributed as files.
- `site/licenses.html` → `dist/licenses.html` is the `License acknowledgements` page (title and h1):
  it carries licence obligations only — a link to the SIL Open Font License 1.1
  (`openfontlicense.org`) and one short copyright notice per bundled font family, with no full
  licence texts and no MIT or CC BY 4.0 mention — and is linked as `License acknowledgements` from
  every footer on its own line below the licence statement and marks: `site/index.html` links
  `./licenses.html` and the shared builder footer (`packages/ui/src/app-shell.html`) links
  `../licenses.html`. The workspace gate `tests/workspace/contract/license-page.test.ts` checks the
  bundled families and their notices, the OFL link, the back link, and both footer marks. It reads
  each `@fontsource` package's `LICENSE` first line and strips a leading UTF-8 BOM
  (`@fontsource/baloo-2` 6.0.1 ships one) before comparing the notice.

## Dependency licences

- Each dependency's own licence sets the obligations the repo acts on: notice and attribution,
  redistribution, and source/copyleft obligations.
- Shipped artifacts (`dist/`, bundled fonts) differ from build-time or dev-only tools: obligations
  attach to what ships, not to a tool that never reaches the artifact.
- Licence-driven accepted decisions and waivers are recorded here with a reason and a date.
- The app's own licence facts above stay locked; only dependency licence obligations and waivers
  open in this section. Judging whether a dependency earns its place is
  `.agents/skills/judging-dependencies/SKILL.md`; the record of accepted decisions is
  `agent_memory/dependencies.md`.
