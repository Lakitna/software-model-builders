/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

import { createBuilderApp } from '@repo/ui';

import { builder } from './builder';
import { type GraphEditor, createEditor } from './editor';
import { createExportPanels } from './export-panels';
import type { GraphModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

const panels = createExportPanels({
    model: () => app.model(),
    warn: (message) => {
        app.warn(message);
    },
});

const app = createBuilderApp<GraphModel, GraphEditor>({
    domIds: { canvasId: 'graph-container', toolbarId: 'editor-toolbar' },
    model: builder,
    styles: builderStyles,
    createEditor: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
    writeUrl: async (model, styleId) => writeStateToHash(model, styleId),
    loadModel: async () => readHash(),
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
// Undo/redo and Escape belong to the shell; this builder adds nudging and delete.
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
            const step = event.shiftKey ? 5 : 1;
            if (app.editor().nudge(delta[0] * step, delta[1] * step)) {
                event.preventDefault();
            }
            return true;
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            app.editor().deleteSelected();
            return true;
        }
        return false;
    },
});

// --- Boot --------------------------------------------------------------------

void app.start();

// Dev hook: `?validate-styles` logs every style's WCAG contrast issues.
if (globalThis.location.search.includes('validate-styles')) {
    const issues = validateAllStyles();
    if (issues.length === 0) {
        console.log('[styles] all checks passed');
    } else {
        console.log('[styles] contrast issues:', issues);
    }
}
