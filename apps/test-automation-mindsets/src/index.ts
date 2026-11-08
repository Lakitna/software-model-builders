/**
 * The entry point: hand this builder's parts to the shared shell.
 *
 * Everything a builder shares — theme, style menu, share menu, URL sync, undo/redo, the warning
 * banner, the export dialogs, keyboard handling and the boot order — lives in `createBuilderEntry`
 * and `createBuilderApp` (`@repo/ui`). What is left here is what only this builder knows: its
 * descriptor, its style registry, its export, its editor and the keys the editor owns.
 */

import { createBuilderEntry } from '@repo/ui';

import { APP_META } from './app-meta';
import { builder } from './builder';
import { createEditor, type MindsetsEditor } from './editor';
import { exporter } from './export';
import type { MindsetsModel } from './model';
import { builderStyles } from './style-state';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

export const app = createBuilderEntry<MindsetsModel, MindsetsEditor>({
    domIds: { canvasId: APP_META.canvasId, toolbarId: APP_META.toolbarId },
    model: builder,
    styles: builderStyles,
    createEditor: (handlers, dom, host) => createEditor(handlers, dom, host.warn),
    exporter,
    fileBase: APP_META.fileBase,
    writeUrl: writeStateToHash,
    loadModel: readHash,
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    validateStyles: validateAllStyles,
    // Undo/redo and Escape belong to the shell; this builder adds marker nudging and deletion.
    onKey: (event, shell) => {
        // Keys that are not listed have no nudge, hence the explicit undefined in the value type.
        const arrowDelta: Record<string, [number, number] | undefined> = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
        };
        const delta = arrowDelta[event.key];
        if (delta !== undefined) {
            if (!shell.editor().hasSelectedMarker()) {
                return false;
            }
            const step = event.shiftKey ? 5 : 1;
            shell.editor().nudge(delta[0] * step, delta[1] * step);
            event.preventDefault();
            return true;
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            if (!shell.editor().hasSelectedMarker()) {
                return false;
            }
            shell.editor().deleteSelected();
            event.preventDefault();
            return true;
        }
        return false;
    },
});
