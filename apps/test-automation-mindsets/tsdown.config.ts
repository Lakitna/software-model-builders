import { createShellOptions, defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

import { APP_META } from './src/app-meta.ts';
import { EXPORT_OPTIONS } from './src/export-options.ts';

/**
 * Web app bundle: src/index.ts -> dist/web/model-test-automation-mindsets.js plus styles.css, index.html and the
 * bundled fonts.
 *
 * There is no `src/index.html`: the page around the canvas comes from the shared shell
 * (`packages/ui/src/app-shell.html`). What is this app's own is the bundle name and the words below.
 * Change the words here, not the markup — the markup is shared with every builder.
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
                'Build, edit and share your own test automation mindsets. The full model lives in the page URL.',
            styleButtonTitle: 'Choose the visual style of the test automation mindsets and the app',
            themeLabel: 'Switch to dark mode',
            shareButtonTitle:
                'Copy a link to this test automation mindsets or download it as an image',
            toolbarLabel: APP_META.toolbarLabel,
            canvasId: APP_META.canvasId,
            canvasLabel: APP_META.canvasLabel,
            pngFile: `${APP_META.fileBase}.png`,
            svgFile: `${APP_META.fileBase}.svg`,
            // The same literal the manifest declares: the markup and the dialogs cannot disagree.
            exportOptions: EXPORT_OPTIONS,
        }),
    })
);
