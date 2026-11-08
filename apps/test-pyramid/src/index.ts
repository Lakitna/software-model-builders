/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

/**
 * The entry point: hand this builder's parts to the shared shell.
 *
 * Everything a builder shares — theme, style menu, share menu, URL sync, undo/redo, the warning
 * banner, the export dialogs, keyboard handling and the boot order — lives in `createBuilderEntry`
 * and `createBuilderApp` (`@repo/ui`). What is left here is what only the pyramid knows: its
 * descriptor, its style registry, its export, its editor and the one key the editor owns.
 */

import { createBuilderEntry } from '@repo/ui';

import { APP_META } from './app-meta';
import { builder } from './builder';
import { type PyramidEditor, createEditor } from './editor';
import { exporter } from './export';
import type { PyramidModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

export const app = createBuilderEntry<PyramidModel, PyramidEditor>({
    domIds: { canvasId: APP_META.canvasId, toolbarId: APP_META.toolbarId },
    model: builder,
    styles: builderStyles,
    createEditor: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
    exporter,
    fileBase: APP_META.fileBase,
    writeUrl: writeStateToHash,
    loadModel: readHash,
    invalidHashMessage:
        'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.',
    validateStyles: validateAllStyles,
    // Undo/redo and Escape belong to the shell; this builder only adds the delete key.
    onKey: (event, shell) => {
        if (event.key !== 'Delete' && event.key !== 'Backspace') {
            return false;
        }
        if (shell.editor().didDeleteSelected()) {
            event.preventDefault();
        }
        // The key is ours either way: never let it fall through to Escape handling.
        return true;
    },
});
