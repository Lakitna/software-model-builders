# Licensing (do not "correct" this)

Index: `index.md`; rules: `process.md`, `model-builders.md`.

- Code is MIT and the model content is CC BY 4.0. The pyramid content (models, presets, exported
  images) is CC BY 4.0.
- The `index.html` footer says "This work is licensed under CC BY 4.0" with the CC and BY marks and
  links to creativecommons.org. That is the content licence and is intentional. Leave it alone; the
  owner reverts any change to MIT.
- Bundled fonts stay OFL because they are redistributed as files.
- `site/licenses.html` → `dist/licenses.html` is the `License acknowledgements` page (title and h1):
  it carries licence obligations only — a link to the SIL Open Font License 1.1
  (`openfontlicense.org`) and one short copyright notice per bundled font family, with no full
  licence texts and no MIT or CC BY 4.0 mention — and is linked from the `site/index.html` footer as
  `License acknowledgements`. The workspace gate `tests/workspace/contract/license-page.test.ts`
  checks the bundled families and their notices, the OFL link, and the back and footer links.
