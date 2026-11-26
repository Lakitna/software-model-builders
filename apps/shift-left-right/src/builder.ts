/**
The manifest: the one place that names what this app is, in two halves.
`defineBuilder` type-checks the model half against the shared `Builder<TModel>` contract, and
`defineBuilderManifest` type-checks the wiring half, so the shell, the scaffolding and the tests can
discover this builder without guessing at its modules.
*/
import { defineBuilder } from '@repo/builder';
import { defineBuilderManifest, defineKeymap } from '@repo/ui';

import { APP_META } from './app-meta';
import { type GraphEditor, createEditor } from './editor';
import { EXPORT_OPTIONS } from './export-options';
import { type GraphModel, cloneModel, parseModel } from './model';
import { decodeModel, encodeModel } from './model/wire';
import { PRESETS } from './presets';
import { computeLayout, renderGraphSvg } from './render';
import { builderStyles, getActiveStyle } from './style-state';
import { isValidStyleId, validateAllStyles } from './styles';

const builder = defineBuilder<GraphModel>({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel: () => cloneModel(PRESETS[0].data),
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render(model, options) {
        const { svg, geom } = renderGraphSvg(model, {
            style: getActiveStyle(),
            isDark: options.isDark,
        });
        return { svg, width: geom.width, height: geom.height };
    },
});

/**
Keys that are not listed have no nudge, hence the explicit undefined in the value type.
*/
const ARROW_DELTA: Record<string, [number, number] | undefined> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
};

/**
The keys this builder owns. Undo/redo and Escape belong to the shell; the graph adds nudging (1 unit,
5 with Shift) and delete. An arrow the editor could not move is declined so the page keeps its own
scrolling; delete is consumed either way so it never falls through to Escape handling.
*/
const KEYMAP = defineKeymap<GraphEditor>([
    {
        keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
        run(editor, event) {
            const delta = ARROW_DELTA[event.key];
            if (delta === undefined) {
                return false;
            }
            const step = event.shiftKey ? 5 : 1;
            return editor.nudge(delta[0] * step, delta[1] * step);
        },
    },
    {
        keys: ['Delete', 'Backspace'],
        run(editor) {
            editor.deleteSelected();
        },
    },
]);

const manifest = defineBuilderManifest<GraphModel, GraphEditor>({
    meta: APP_META,
    builder,
    styleState: { builderStyles, getActiveStyle },
    isValidStyleId,
    editor: {
        create: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
        keys: KEYMAP,
    },
    exportSheet: {
        subject: 'graph',
        options: EXPORT_OPTIONS,
        render(model, request) {
            const { svg, geom } = renderGraphSvg(model, {
                style: getActiveStyle(),
                isDark: request.isDark,
                shouldDrawAttribution: true,
                isTransparentBackground: request.isTransparent,
                shouldIncludeTitle: request.shouldIncludeTitle,
                shouldIncludeLegend: request.shouldIncludeLegend,
            });
            return { svg, width: geom.width, height: geom.height };
        },
        measure(model, request) {
            const geom = computeLayout(model, {
                style: getActiveStyle(),
                isDark: request.isDark,
                isTransparentBackground: request.isTransparent,
                shouldIncludeTitle: request.shouldIncludeTitle,
                shouldIncludeLegend: request.shouldIncludeLegend,
                // The export always draws the attribution strip, which grows the sheet — measure with
                // the same option or the size hint promises a shorter image than the download delivers.
                shouldDrawAttribution: true,
            });
            return { width: geom.width, height: geom.height };
        },
    },
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    validateStyles: validateAllStyles,
});

export default manifest;
