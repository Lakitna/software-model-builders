/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

import { createBuilderApp } from '@repo/ui';

import { builder } from './builder';
import { type PyramidEditor, createEditor } from './editor';
import { createExportPanels } from './export-panels';
import type { PyramidModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

const panels = createExportPanels({
    model: () => app.model(),
    warn: (message) => {
        app.warn(message);
    },
});

const app = createBuilderApp<PyramidModel, PyramidEditor>({
    domIds: { canvasId: 'pyramid-container', toolbarId: 'editor-toolbar' },
    model: builder,
    styles: builderStyles,
    createEditor: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
    writeUrl: async (model, styleId) => writeStateToHash(model, styleId),
    loadModel: async () => readHash(),
    invalidHashMessage:
        'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.',
    onExportPng: () => {
        panels.png.show();
    },
    onExportSvg: () => {
        panels.svg.show();
    },
});

// --- Keyboard -----------------------------------------------------------------
// Undo/redo and Escape belong to the shell; this builder only adds the delete key.
app.bindShortcuts({
    isModalOpen: () => panels.png.isOpen() || panels.svg.isOpen(),
    onKey: (event) => {
        if (event.key !== 'Delete' && event.key !== 'Backspace') {
            return false;
        }
        if (app.editor().didDeleteSelected()) {
            event.preventDefault();
        }
        // The key is ours either way: never let it fall through to Escape handling.
        return true;
    },
});

// --- Boot ----------------------------------------------------------------------

// Dev hook: `?validate-styles` logs every style's WCAG contrast issues to the console.
if (globalThis.location.search.includes('validate-styles')) {
    const issues = validateAllStyles();
    console[issues.length === 0 ? 'log' : 'warn'](
        issues.length === 0 ? 'style validation: all styles pass' : issues
    );
}

void app.start();
