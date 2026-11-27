# @repo/ui

Chrome and behaviour utilities shared by every builder: the shell, the dialogs, the stores and the
small DOM helpers. No domain rendering and no style data.

**The manifest and the entry.**
`defineBuilderManifest<Model, Editor>({ meta, builder, styleState, isValidStyleId, editor, exportSheet, invalidHashMessage, validateStyles })`
is type-checked data, and `createBuilderEntry(manifest)` derives the whole boot sequence from it —
hash state → exporter → export panels → shell → shortcuts → validation hook → `start()` — so an
app's `index.ts` is four lines. `defineKeymap`/`bindKeymap` turn an app's own keys into data handled
by one dispatcher (typing guard, open-dialog guard, first match, `preventDefault` only on
consumption). `createToolbarComposer` is the one toolbar implementation behind all three builders:
segments, groups, buttons, checks, dividers and registered `sync` closures, with segment visibility
driven by data.

**Exports.** `createBuilderApp()` (the whole shell: boot order, history, URL sync, theme, style
menu, share menu), `createExportPanel()` / `createExportDialog()` and the settings store,
`createStyleState()` + `pickStyleId()`, `createUrlSync()`, `SnapshotHistory` /
`createModelHistory()`, `startGesture()`, `rasterizeSheet()` / `triggerDownload()`, the PNG sizing
maths, `createInlineTextEditor()` (the in-place text editor: placement, focus timing, and one
keyboard contract — `Enter` commits a single line, `Enter` is a line break in a multi-line field and
`Ctrl`/`Cmd` + `Enter` commits it, `Escape` cancels, blur commits), and the DOM helpers (`mustFind`,
`makeElement`, `normalizeFilename`, …).

**`src/app-shell.html` is markup, not an export.** It is the page around the canvas — header, both
export dialogs, warning banner, footer — with 13 `{{TOKEN}}` placeholders for the things that are an
app's own: its words, its canvas id, its default file names, its bundle name, and the two optional
legend toggles. `defineWebBuild` in `@repo/build-config` renders it into `dist/web/index.html` from
the app's `shell.values` and fails the build on a token nobody filled in. So a change here changes
every builder at once: the ids it declares are the contract the dialogs look up by name, and the
attribute set is the one both suites' accessibility specs read.

**Invariants.** The boot order in `createBuilderApp` is load-bearing: theme → stored style →
`@font-face` injection → read the URL → load the style's fonts → first render. A link's style is
applied with `shouldPersist: false`, so a shared URL never overwrites the viewer's preference.
Download URLs are revoked after 60 s: revoking on return cancels the download in Firefox. The shell
mirrors its URL sync onto `<html data-url-state="pending|current">` — `pending` from the moment a
write is scheduled or running, `current` once the model is in `location.hash`. That is the only
honest "the URL is current" signal (the write is a debounce plus an async encode), and the GUI suite
waits on it instead of on a timing window.

**Belongs elsewhere.** Model operations, style registries and layout maths. This package receives
them as arguments and must keep working for a builder it has never heard of.
