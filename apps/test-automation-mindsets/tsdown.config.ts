import { createShellOptions, defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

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
        outName: 'model-test-automation-mindsets',
        // Concatenated before this app's own sheet, so an app rule of equal specificity still wins.
        chromeStyles: [
            '../../packages/theme/src/tokens.css',
            '../../packages/styles/src/chrome/base.css',
            '../../packages/styles/src/chrome/color-picker.css',
            '../../packages/styles/src/chrome/inline-editor.css',
        ],
        shell: createShellOptions({
            outName: 'model-test-automation-mindsets',
            title: 'Test Automation Mindsets',
            description:
                'Build, edit and share your own test automation mindsets. The full model lives in the page URL.',
            styleButtonTitle: 'Choose the visual style of the test automation mindsets and the app',
            themeLabel: 'Switch to dark mode',
            shareButtonTitle:
                'Copy a link to this test automation mindsets or download it as an image',
            toolbarLabel: 'Test Automation Mindsets editing tools',
            canvasId: 'test-automation-mindsets-container',
            canvasLabel: 'Test Automation Mindsets canvas',
            pngFile: 'test-automation-mindsets.png',
            svgFile: 'test-automation-mindsets.svg',
        }),
    })
);
