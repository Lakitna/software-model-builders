/**
The manifest: the one place that names what this app is, in two halves.
`defineBuilder` type-checks the model half against the shared `Builder<TModel>` contract, and
`defineBuilderManifest` type-checks the wiring half, so the shell, the scaffolding and the tests can
discover this builder without guessing at its modules.
*/
import { defineBuilder } from '@repo/builder';
import { defineBuilderManifest, defineKeymap } from '@repo/ui';

import { APP_META } from './app-meta';
import { type MindsetsEditor, createEditor } from './editor';
import { EXPORT_OPTIONS } from './export-options';
import { type MindsetsModel, cloneModel, createDefaultModel, parseModel } from './model';
import { decodeModel, encodeModel } from './model/wire';
import { renderSheet } from './render';
import { builderStyles, getActiveStyle } from './style-state';
import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, validateAllStyles } from './styles';

const builder = defineBuilder<MindsetsModel>({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel,
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render: (model, options) =>
        renderSheet(model, {
            style: getStyle(DEFAULT_STYLE_ID),
            isDark: options.isDark,
        }),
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
The keys this builder owns. Undo/redo and Escape belong to the shell; the builder adds marker
nudging and deletion, both of which only apply while a marker is selected — otherwise the key is
declined and the page keeps its own behaviour.
*/
const KEYMAP = defineKeymap<MindsetsEditor>([
    {
        keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
        when: (editor) => editor.hasSelectedMarker(),
        run(editor, event) {
            const delta = ARROW_DELTA[event.key];
            if (delta === undefined) {
                return false;
            }
            const step = event.shiftKey ? 5 : 1;
            editor.nudge(delta[0] * step, delta[1] * step);
        },
    },
    {
        keys: ['Delete', 'Backspace'],
        when: (editor) => editor.hasSelectedMarker(),
        run(editor) {
            editor.deleteSelected();
        },
    },
]);

const manifest = defineBuilderManifest<MindsetsModel, MindsetsEditor>({
    meta: APP_META,
    builder,
    styleState: { builderStyles, getActiveStyle },
    isValidStyleId,
    editor: {
        create: (handlers, dom, host) => createEditor(handlers, dom, host.warn),
        keys: KEYMAP,
    },
    exportSheet: {
        subject: 'test automation mindsets',
        options: EXPORT_OPTIONS,
        render(model, request) {
            const { svg, width, height } = renderSheet(model, {
                style: getActiveStyle(),
                isDark: request.isDark,
                isTransparent: request.isTransparent,
                shouldIncludeTitle: request.shouldIncludeTitle,
                shouldIncludeDescription: request.shouldIncludeDescription,
            });
            return { svg, width, height };
        },
    },
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    validateStyles: validateAllStyles,
});

export default manifest;
