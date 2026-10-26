# @repo/ui

Chrome and behaviour utilities shared by both builders: the shell, the dialogs, the stores and the
small DOM helpers. No domain rendering and no style data.

**Exports.** `createBuilderApp()` (the whole shell: boot order, history, URL sync, theme, style
menu, share menu), `createExportPanel()` / `createExportDialog()` and the settings store,
`createStyleState()` + `pickStyleId()`, `createUrlSync()`, `SnapshotHistory` /
`createModelHistory()`, `startGesture()`, `rasterizeSheet()` / `triggerDownload()`, the PNG sizing
maths, and the DOM helpers (`mustFind`, `makeElement`, `normalizeFilename`, …).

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
