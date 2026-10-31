/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

/**
 * The entry point: assemble the shell and hand it this builder's parts.
 *
 * Everything a builder shares — theme, style menu, share menu, URL sync, undo/redo, the warning
 * banner, the export dialogs, keyboard handling and the boot order — lives in `createBuilderApp`
 * (`@repo/ui`). What is left here is what only this builder knows: its descriptor, its style
 * registry, its exports and the shape of its view.
 */

import { isDarkMode } from '@repo/theme';
import { type EditableApp, createBuilderApp, runStyleValidationOnRequest } from '@repo/ui';

import { builder } from './builder';
import { createExportPanels } from './export-panels';
import type { BuilderModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './validate';
import { readHash, writeStateToHash } from './url-state';

const panels = createExportPanels({
    model: () => app.model(),
    warn: (message) => {
        app.warn(message);
    },
});

const app = createBuilderApp<BuilderModel, EditableApp>({
    domIds: { canvasId: 'test-automation-mindsets-container', toolbarId: 'editor-toolbar' },
    model: builder,
    styles: builderStyles,
    /**
     * This scaffold has no editing surface yet: the "view" only paints the model. Give it a real
     * editor when the builder needs direct manipulation — the shell asks a view for exactly two
     * things, `render()` and `clearSelection()`.
     */
    createEditor: (handlers, dom) => ({
        render() {
            const { svg } = builder.render(handlers.getModel(), { isDark: isDarkMode() });
            dom.canvas.replaceChildren(svg);
        },
        clearSelection() {
            // Nothing selectable yet.
        },
    }),
    writeUrl: writeStateToHash,
    loadModel: readHash,
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    onExportPng: () => {
        panels.png.show();
    },
    onExportSvg: () => {
        panels.svg.show();
    },
});

// Undo/redo and Escape belong to the shell, so binding is all this builder needs until it adds keys
// of its own (`app.bindShortcuts({ onKey })`).
app.bindShortcuts();

// Dev hook: `?validate-styles` prints every style's WCAG contrast issues to the console.
runStyleValidationOnRequest(validateAllStyles);

void app.start();
