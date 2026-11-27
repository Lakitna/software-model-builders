import { createShellOptions, defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

import { APP_META } from './src/app-meta.ts';
import { EXPORT_OPTIONS } from './src/export-options.ts';

/**
 * Web app bundle: src/index.ts -> dist/web/model-shift-left-right.js (ES module, minified).
 *
 * This file names only what is the graph's: the bundle name, the page's own words, its canvas id,
 * the file names its export dialogs default to, and the export options its dialogs offer (the
 * import-free `src/export-options.ts` literal) — data, rendered by the shell. The markup around the
 * canvas and the shared chrome styles live in the packages, so the shell exists once
 * (`packages/ui/src/app-shell.html`).
 *
 * `build:done` composes all three (chrome CSS + app CSS, shell + values), then minifies. The output
 * is still one HTML file and one stylesheet.
 *
 * Watch mode only watches `src/`, so a change to the shared shell or chrome sheet needs a restart;
 * every normal build picks them up.
 */
export default defineConfig(
    defineWebBuild({
        outName: `model-${APP_META.id}`,
        // Concatenated before this app's own sheet, so an app rule of equal specificity still wins.
        chromeStyles: [
            '../../packages/theme/src/tokens.css',
            '../../packages/styles/src/chrome/base.css',
            '../../packages/styles/src/chrome/color-picker.css',
            '../../packages/styles/src/chrome/inline-editor.css',
        ],
        shell: createShellOptions({
            outName: `model-${APP_META.id}`,
            title: APP_META.pageTitle,
            description:
                'Build, edit and share your own shift-left / shift-right quality model as a graph. The full model lives in the page URL.',
            styleButtonTitle: 'Choose the visual style of the graph and the app',
            themeLabel: 'Switch to dark mode',
            shareButtonTitle: 'Copy a link to this model or download it as an image',
            toolbarLabel: APP_META.toolbarLabel,
            canvasId: APP_META.canvasId,
            canvasLabel: APP_META.canvasLabel,
            pngFile: `${APP_META.fileBase}.png`,
            svgFile: `${APP_META.fileBase}.svg`,
            // The same literal the manifest declares: the markup and the dialog cannot disagree.
            exportOptions: EXPORT_OPTIONS,
        }),
    })
);
