# Chrome / UI

Index and rules: `model-builders.md`.

- Header chrome is one row: `.app-heading` = `.app-back` (icon-only link to `../`, `aria-label` +
  `title` "Back to all builders", 32px hit box) then the `h1.app-title`; `.controls` sits opposite.
  The old cross-builder `<nav class="app-nav">` was removed — do not bring it back: it pushed the
  fluid graph canvas down and cost the site suite a "switch to sibling" case.
- `styleState.applyChromeVars` writes CSS vars (--font-ui etc.) on :root and
  `documentElement.dataset.style = style.id` (enables style-keyed chrome CSS); re-apply on theme
  toggle. Style selector dropdown beside theme button (#btn-style / #style-menu, .style-wrap).
- `--accent-ink`: OPTIONAL (button.primary). styles.css :root defaults #ffffff; applyChromeVars
  REMOVEs the property when a style omits it. Any light-accent style MUST define it (draftsman
  white-on-paper bug was fixed this way).
- Contrast chrome rule: `:root[data-style='contrast']` gets 2px borders (modal, fields, segments,
  action buttons) and an INVERTED primary button (`background: var(--text); color: var(--surface)` =
  21:1 either theme) — its accent #6c8cff only reached 3.5:1 with white ink, breaking the style's
  ≥7:1 promise. Its CANVAS was always AAA; only chrome needed this.
- `validate.ts`: fill-vs-ground 3:1 checked only for styles without outlines (contrast); run in
  browser via `?validate-styles`.
- Canvas sizing: The container has `overflow: auto`, so a narrow column SCROLLS instead of
  downscaling — WYSIWYG with the exports, no fractional blur. Do not reintroduce `max-width: 100%`.-
  Inline text editor (ONE implementation, `@repo/ui`'s `createInlineTextEditor`): each app supplies
  only a `data-edit-field` → `{ value, multiline, write }` resolver; placement, focus timing, the
  one-open-at-a-time rule and the keyboard contract are shared. Contract: `Enter` commits a
  single-line field, `Enter` is a line break in a multi-line field and `Ctrl`/`Cmd` + `Enter`
  commits it, `Escape` cancels, blur commits. The input is centred on the text
  (`translate(-50%, -50%)` in the chrome sheet) and focus is deferred by a timeout because the
  opening mousedown is still dispatching. Two traps: the cancel path must remove its listeners
  BEFORE `input.remove()` (removing a focused element fires `blur`, which would commit the cancel),
  and `createElement(multiline ? 'textarea' : 'input')` types as a union, so `addEventListener`
  needs an `(event: Event)` handler narrowed with `instanceof KeyboardEvent`.- Drag performance: the
  SVG, ~17 ms). Width drags call `updateGeometryLive()` (paths, outline, handles, toolbar,
  `updateDragBadge()`); layer drags dim the dragged layer once and move the line via
  `updateDropIndicator()`. Only pointerup commits and rebuilds.
