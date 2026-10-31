import { defineWebBuild } from '@repo/build-config';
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
        chromeStyles: '../../packages/styles/src/chrome.css',
        shell: {
            template: '../../packages/ui/src/app-shell.html',
            values: {
                TITLE: 'Test Automation Mindsets',
                DESCRIPTION:
                    'Build, edit and share your own test automation mindsets. The full model lives in the page URL.',
                STYLE_BUTTON_TITLE:
                    'Choose the visual style of the test automation mindsets and the app',
                THEME_LABEL: 'Switch to dark mode',
                SHARE_BUTTON_TITLE:
                    'Copy a link to this test automation mindsets or download it as an image',
                TOOLBAR_LABEL: 'Test Automation Mindsets editing tools',
                CANVAS_ID: 'test-automation-mindsets-container',
                CANVAS_LABEL: 'Test Automation Mindsets canvas',
                PNG_FILE: 'test-automation-mindsets.png',
                SVG_FILE: 'test-automation-mindsets.svg',
                BUNDLE: 'model-test-automation-mindsets.js',
                // Only a builder with a legend to toggle fills these in; an empty value renders
                // nothing at all.
                PNG_LEGEND: '',
                SVG_LEGEND: '',
            },
        },
    })
);
