/**
The app's identity in one place: every name the build, the shell, the exporter and the tests need.
No imports on purpose, so `tsdown.config.ts` can load it in Node without pulling in browser code.

The gate `packages/typescript-config/tests/unit/app-meta.test.ts` checks that `id` matches the
directory and that the built page, the builder and the download names all come from these values.
*/
export const APP_META = {
    id: 'shift-left-right',
    /**
    The builder's own name (`builder.title`).
    */
    title: 'Shift-Left-Right',
    /**
    The page's words (`<title>` and the `<h1>`).
    */
    pageTitle: 'Shift-Left-Right Builder',
    canvasId: 'graph-container',
    canvasLabel: 'Graph canvas',
    toolbarId: 'editor-toolbar',
    toolbarLabel: 'Graph editing tools',
    /**
    Base name for downloads; `.png` / `.svg` is appended per format.
    */
    fileBase: 'shift-left-right',
} as const;
