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
 * registry, its exports, its editor and the two keys the editor owns.
 */

import { createBuilderApp, runStyleValidationOnRequest } from '@repo/ui';

import { builder } from './builder';
import { createEditor, type MindsetsEditor } from './editor';
import { createExportPanels } from './export-panels';
import type { MindsetsModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

const panels = createExportPanels({
    model: () => app.model(),
    warn: (message) => {
        app.warn(message);
    },
});

const app = createBuilderApp<MindsetsModel, MindsetsEditor>({
    domIds: { canvasId: 'test-automation-mindsets-container', toolbarId: 'editor-toolbar' },
    model: builder,
    styles: builderStyles,
    createEditor: (handlers, dom) =>
        createEditor(handlers, dom, (message) => {
            app.warn(message);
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

// --- Keyboard ----------------------------------------------------------------
// Undo/redo and Escape belong to the shell; this builder adds marker nudging and deletion.
app.bindShortcuts({
    isModalOpen: () => panels.png.isOpen() || panels.svg.isOpen(),
    onKey: (event) => {
        // Keys that are not listed have no nudge, hence the explicit undefined in the value type.
        const arrowDelta: Record<string, [number, number] | undefined> = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
        };
        const delta = arrowDelta[event.key];
        if (delta !== undefined) {
            if (!app.editor().hasSelectedMarker()) {
                return false;
            }
            const step = event.shiftKey ? 5 : 1;
            app.editor().nudge(delta[0] * step, delta[1] * step);
            event.preventDefault();
            return true;
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            if (!app.editor().hasSelectedMarker()) {
                return false;
            }
            app.editor().deleteSelected();
            event.preventDefault();
            return true;
        }
        return false;
    },
});

// --- Boot --------------------------------------------------------------------

// Dev hook: `?validate-styles` prints every style's WCAG contrast issues to the console.
runStyleValidationOnRequest(validateAllStyles);

void app.start();
