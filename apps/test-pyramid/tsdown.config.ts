import { defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

/**
 * Web app bundle: src/index.ts -> dist/web/model-test-pyramid.js (ES module, minified).
 *
 * This file names only what is the pyramid's: the bundle name, the page's own words, its canvas id
 * and the file names its export dialogs default to. The markup around the canvas and the shared
 * chrome styles live in the packages, so the shell exists once (`packages/ui/src/app-shell.html`).
 *
 * `build:done` composes all three (chrome CSS + app CSS, shell + values), then minifies. The output
 * is still one HTML file and one stylesheet.
 *
 * Watch mode only watches `src/`, so a change to the shared shell or chrome sheet needs a restart;
 * every normal build picks them up.
 */
export default defineConfig(
    defineWebBuild({
        outName: 'model-test-pyramid',
        // Concatenated before this app's own sheet, so an app rule of equal specificity still wins.
        chromeStyles: [
            '../../packages/theme/src/tokens.css',
            '../../packages/styles/src/chrome/base.css',
            '../../packages/styles/src/chrome/color-picker.css',
            '../../packages/styles/src/chrome/inline-editor.css',
        ],
        shell: {
            template: '../../packages/ui/src/app-shell.html',
            values: {
                TITLE: 'Test Pyramid Builder',
                DESCRIPTION:
                    'Generate, edit and share your own test pyramid. The full pyramid lives in the page URL.',
                STYLE_BUTTON_TITLE: 'Choose the visual style of the pyramid and the app',
                THEME_LABEL: 'Switch to dark mode',
                SHARE_BUTTON_TITLE: 'Copy a link to this pyramid or download it as an image',
                TOOLBAR_LABEL: 'Pyramid editing tools',
                CANVAS_ID: 'pyramid-container',
                CANVAS_LABEL: 'Pyramid canvas',
                PNG_FILE: 'test-pyramid.png',
                SVG_FILE: 'test-pyramid.svg',
                BUNDLE: 'model-test-pyramid.js',
            },
        },
    })
);
