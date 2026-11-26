/**
The manifest: the one place that names what this app is, in two halves.
`defineBuilder` type-checks the model half against the shared `Builder<TModel>` contract, and
`defineBuilderManifest` type-checks the wiring half, so the shell, the scaffolding and the tests can
discover this builder without guessing at its modules.
*/
import { defineBuilder } from '@repo/builder';
import { defineBuilderManifest, defineKeymap } from '@repo/ui';

import { APP_META } from './app-meta';
import { type PyramidEditor, createEditor } from './editor';
import { EXPORT_OPTIONS } from './export-options';
import { PRESETS, type PyramidModel, cloneModel, parseModel } from './model';
import { decodeModel, encodeModel } from './model/wire';
import { renderPyramidSvg } from './render';
import { hasLegendContent } from './render/layout';
import { builderStyles, getActiveStyle } from './style-state';
import { isValidStyleId, validateAllStyles } from './styles';

const builder = defineBuilder<PyramidModel>({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel: () => cloneModel(PRESETS[2].data),
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render(model, options) {
        const svg = renderPyramidSvg(model, { style: getActiveStyle(), isDark: options.isDark });
        const { width, height } = svg.viewBox.baseVal;
        return { svg, width, height };
    },
});

/**
The keys this builder owns. Undo/redo and Escape belong to the shell; the pyramid adds only delete,
consumed either way so it never falls through to Escape handling.
*/
const KEYMAP = defineKeymap<PyramidEditor>([
    {
        keys: ['Delete', 'Backspace'],
        run(editor) {
            editor.didDeleteSelected();
        },
    },
]);

const manifest = defineBuilderManifest<PyramidModel, PyramidEditor>({
    meta: APP_META,
    builder,
    styleState: { builderStyles, getActiveStyle },
    isValidStyleId,
    editor: {
        create: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
        keys: KEYMAP,
    },
    exportSheet: {
        subject: 'pyramid',
        options: EXPORT_OPTIONS,
        legendAvailable: hasLegendContent,
        render(model, request) {
            const svg = renderPyramidSvg(model, {
                style: getActiveStyle(),
                isDark: request.isDark,
                shouldDrawAttribution: true,
                isTransparentBackground: request.isTransparent,
                shouldIncludeTitle: request.shouldIncludeTitle,
                shouldIncludeDescription: request.shouldIncludeDescription,
                shouldIncludeLegend: request.shouldIncludeLegend,
            });
            const { width, height } = svg.viewBox.baseVal;
            return { svg, width, height };
        },
    },
    invalidHashMessage:
        'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.',
    validateStyles: validateAllStyles,
});

export default manifest;
