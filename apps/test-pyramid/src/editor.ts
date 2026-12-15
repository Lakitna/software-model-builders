/**
 * The pyramid's WYSIWYG editor entry.
 *
 * Wiring only: it owns the shared `EditorContext`, constructs the fixed modules
 * (`editing`, `pointer`, `selection`, `toolbar`) and defines the single `render` cycle. Every
 * behaviour lives in one of those modules — see `editor/` for the map.
 */

import type { EditorHandlers } from '@repo/ui';

import { createInlineEdit } from './editor/editing';
import type { PyramidEditor } from './editor/host';
import { createPointerEvents } from './editor/pointer';
import { createSelection } from './editor/selection';
import type { EditorContext } from './editor/state';
import { createEditorToolbar } from './editor/toolbar';
import type { PyramidModel } from './model';

export type { PyramidEditor } from './editor/host';

/**
 * The WYSIWYG editor: a formatting toolbar directly above the pyramid canvas, click-to-select
 * layers, drag handles on the selected layer's edges for widths, vertical drag-and-drop to
 * reorder layers, inline "+" handles to insert layers, and single-click text editing right
 * where it is displayed.
 */
export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHandlers<PyramidModel>
): PyramidEditor {
    /**
    The editor's mutable state, in one object. The extracted modules receive this same object, so a
    write through `context` is a write the editor sees — there is no second binding to keep in step.
    */
    const context: EditorContext = {
        selected: undefined,
        svg: undefined,
        widthDrag: undefined,
        hoveredLayer: undefined,
        layerDrag: undefined,
    };

    /**
    The live model. The editor never holds a copy — every read goes through the host.
    */
    function model(): PyramidModel {
        return host.getModel();
    }

    // Inline text editing: one input at a time, over the clicked text. See `editor/editing.ts`.
    const editing = createInlineEdit({
        host,
        model: () => model(),
        render: () => {
            render();
        },
        canvas: canvasElement,
    });

    // The selection outline, chrome and live repaint. See `editor/selection.ts`.
    const selection = createSelection({
        context,
        host,
        canvas: canvasElement,
        toolbar: toolbarElement,
        model: () => model(),
    });

    // Hit-testing, gesture start and the drags. See `editor/pointer.ts`.
    const pointer = createPointerEvents({
        context,
        host,
        inlineEdit: editing,
        canvas: canvasElement,
        selection,
        model: () => model(),
        render: () => {
            render();
        },
    });

    // The toolbar: presets, shape, layer controls, fill picker and width fields. See `editor/toolbar.ts`.
    const toolbar = createEditorToolbar({
        toolbarElement,
        context,
        host,
        selection,
        model: () => model(),
    });

    pointer.attach();

    function render(): void {
        // A pending inline edit is committed before the DOM it lives in is replaced.
        if (editing.hasActive()) {
            editing.commitActive();
            return; // onCommit already triggered a re-render via the host
        }
        selection.renderCanvas();
        toolbar.renderToolbar();
    }

    function clearSelection(): void {
        if (context.selected === undefined) {
            return;
        }

        context.selected = undefined;
        render();
    }

    return {
        render,
        didDeleteSelected: () => toolbar.didDeleteSelected(),
        clearSelection,
    };
}
