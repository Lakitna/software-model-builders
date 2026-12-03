// The mindsets editing surface entry: wiring only (see `editor/` for the modules).
import type { EditorHandlers } from '@repo/ui';

import { markerPickerFills, presetsForStyle } from './editor/domain/marker';
import { createInlineEditing } from './editor/editing';
import type { EditorDom, MindsetsEditor, Warn } from './editor/host';
import { createPointer } from './editor/pointer';
import { createRenderer } from './editor/render';
import { createSelection } from './editor/selection';
import { createState } from './editor/state';
import { createToolbarSection } from './editor/toolbar';
import type { MindsetsModel } from './model';

export type { EditorDom, MindsetsEditor, Warn } from './editor/host';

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
