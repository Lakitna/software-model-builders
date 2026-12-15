// The mindsets editing surface body: constructs the state, selection, editing, renderer, toolbar and
// pointer modules and defines the single render cycle. The entry re-exports `createEditor` from here.
import type { EditorHandlers } from '@repo/ui';

import type { MindsetsModel } from '../model';
import { markerPickerFills, presetsForStyle } from './domain/marker';
import { createInlineEditing } from './editing';
import type { EditorDom, MindsetsEditor, Warn } from './host';
import { createPointer } from './pointer';
import { createRenderer } from './render';
import { createSelection } from './selection';
import { createState } from './state';
import { createToolbarSection } from './toolbar';

export function createEditor(
    handlers: EditorHandlers<MindsetsModel>,
    dom: EditorDom,
    warn: Warn
): MindsetsEditor {
    const state = createState();
    const model = (): MindsetsModel => handlers.getModel();
    let renderedModel = model();
    dom.canvas.classList.add('editing');
    function render(): void {
        if (model() !== renderedModel) {
            renderedModel = model();
            state.draft = undefined;
            selection.syncDraft();
        }
        selection.syncChrome();
        renderer.render();
    }
    const selection = createSelection({
        state,
        model,
        render: () => {
            render();
        },
        onLive: () => {
            handlers.onLive();
        },
        onCommit: () => {
            handlers.onCommit();
        },
    });
    const inlineEditor = createInlineEditing({
        canvas: dom.canvas,
        state,
        model,
        render: () => {
            render();
        },
        onCommit: () => {
            handlers.onCommit();
        },
        syncDraft: selection.syncDraft,
    });
    const renderer = createRenderer({
        state,
        canvas: dom.canvas,
        model,
        syncToolbar: () => {
            toolbar.syncToolbar();
        },
    });
    const toolbar = createToolbarSection({
        toolbar: dom.toolbar,
        state,
        handlers,
        colorPicker: selection.colorPicker,
        shapeFill: selection.shapeFill,
        model,
        presetsForStyle,
        markerPickerFills,
        armPlacement: () => {
            armPlacement();
        },
        deleteSelected: () => {
            selection.deleteSelected();
        },
        select: selection.select,
    });
    const pointer = createPointer({
        state,
        canvas: dom.canvas,
        model,
        render: () => {
            render();
        },
        select: selection.select,
        syncDraft: selection.syncDraft,
        onCommit: () => {
            handlers.onCommit();
        },
        syncToolbar: () => {
            toolbar.syncToolbar();
        },
        warn,
        inlineEditor,
    });
    pointer.attach();

    function armPlacement(): void {
        state.isArmed = !state.isArmed;
        toolbar.syncToolbar();
    }

    selection.syncDraft();

    return {
        render,
        clearSelection: selection.clearSelection,
        armPlacement,
        hasSelectedMarker: selection.hasSelectedMarker,
        nudge: selection.nudge,
        deleteSelected: selection.deleteSelected,
    };
}
