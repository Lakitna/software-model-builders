import { defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

/**
 * The legend toggle only the graph offers; the pyramid's export dialogs have no legend to include.
 * Indentation matches the shell so the composed page reads the same before minification.
 */
const legendField = (id: string): string => `<label class="field field-inline">
                    <input id="${id}" type="checkbox" checked />
                    <span>Include legend</span>
                </label>`;

/**
 * Web app bundle: src/index.ts -> dist/web/model-shift-left-right.js (ES module, minified).
 *
 * This file names only what is the graph's: the bundle name, the page's own words, its canvas id,
 * the file names its export dialogs default to, and the legend toggles it has and the pyramid does
 * not. The markup around the canvas and the shared chrome styles live in the packages, so the shell
 * exists once (`packages/ui/src/app-shell.html`).
 *
 * `build:done` composes all three (chrome CSS + app CSS, shell + values), then minifies. The output
 * is still one HTML file and one stylesheet.
 *
 * Watch mode only watches `src/`, so a change to the shared shell or chrome sheet needs a restart;
 * every normal build picks them up.
 */
export default defineConfig(
    defineWebBuild({
        outName: 'model-shift-left-right',
        // Concatenated before this app's own sheet, so an app rule of equal specificity still wins.
        chromeStyles: '../../packages/styles/src/chrome.css',
        shell: {
            template: '../../packages/ui/src/app-shell.html',
            values: {
                TITLE: 'Shift-Left-Right Builder',
                DESCRIPTION:
                    'Build, edit and share your own shift-left / shift-right quality model as a graph. The full model lives in the page URL.',
                STYLE_BUTTON_TITLE: 'Choose the visual style of the graph and the app',
                THEME_LABEL: 'Switch to dark mode',
                SHARE_BUTTON_TITLE: 'Copy a link to this model or download it as an image',
                TOOLBAR_LABEL: 'Graph editing tools',
                CANVAS_ID: 'graph-container',
                CANVAS_LABEL: 'Graph canvas',
                PNG_FILE: 'shift-left-right.png',
                SVG_FILE: 'shift-left-right.svg',
                BUNDLE: 'model-shift-left-right.js',
                PNG_LEGEND: legendField('png-legend'),
                SVG_LEGEND: legendField('svg-legend'),
            },
        },
    })
);
