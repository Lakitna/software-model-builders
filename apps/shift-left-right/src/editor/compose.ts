/**
 * The graph editor's wiring body, split from `editor.ts` so the entry stays under its size budget
 * (the ticket keeps the export shape in `editor.ts` while the body moves — see the editor skeleton).
 *
 * It owns the shared `EditorContext` and the legend-swatch anchor, constructs the fixed modules
 * (`editing`, `pointer`, `selection`, `toolbar`, `state`) and the domain mechanics under
 * `editor/domain/`, and defines the single `render` cycle.
 */

import { isDarkMode } from '@repo/theme';
import type { ColorPickerAnchor, EditorHandlers } from '@repo/ui';
import type { GraphModel } from '../model';
import { getActiveStyle } from '../style-state';
import { createCurveFillControls } from './domain/fill-controls';
import { createLiveUpdates } from './domain/live-updates';
import { createPainting } from './domain/painting';
import { createSwatchPicker } from './domain/swatch-picker';
import { createInlineEditor } from './editing';
import type { GraphEditor } from './host';
import { createPointerHandling } from './pointer';
import { createSelection } from './selection';
import type { EditorContext } from './state';
import { createGraphToolbar } from './toolbar';

/**
The editor accent (selection rings, handles, "+" badges) follows the style's canvas accent.
*/
function accent(): string {
    const { canvas } = getActiveStyle();
    return (isDarkMode() ? canvas.dark : canvas.light).eventLabel;
}

export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHandlers<GraphModel>
): GraphEditor {
    /**
    The editor's mutable state, in one object. The extracted modules receive this same object, so a
    write through `context` is a write the editor sees — there is no second binding to keep in step.
    */
    const context: EditorContext = {
        selectedCurve: undefined,
        selectedPoint: undefined,
        isSnapEnabled: false,
        geom: undefined,
        svg: undefined,
        handlePoints: [],
    };

    /**
    The legend swatch re-anchors the one curve picker on itself; cleared when the popover closes.
    */
    let swatchAnchor: ColorPickerAnchor | undefined;

    function model(): GraphModel {
        return host.getModel();
    }

    function render(): void {
        painting.render();
    }

    const inlineEditor = createInlineEditor({
        canvas: canvasElement,
        model: () => model(),
        render: () => {
            render();
        },
        onCommit: () => {
            host.onCommit();
        },
    });

    const selection = createSelection({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
    });

    const liveUpdates = createLiveUpdates({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
    });

    const shapeFill = createCurveFillControls({
        context,
        model: () => model(),
        render: () => {
            render();
        },
        onLive: () => {
            host.onLive();
        },
        onClose: () => {
            swatchAnchor = undefined;
        },
        updateCurveOpacity: (index) => {
            liveUpdates.updateCurveOpacity(index);
        },
        updateCurvePattern: (index, color) => {
            liveUpdates.updateCurvePattern(index, color);
        },
        updateCurveColor: (index) => {
            liveUpdates.updateCurveColor(index);
        },
    });

    const graphToolbar = createGraphToolbar({
        element: toolbarElement,
        context,
        host,
        model: () => model(),
        shapeFill,
        anchor: () => swatchAnchor,
    });
    const curvePicker = graphToolbar.colorPicker;

    const swatchPicker = createSwatchPicker({
        svg: () => context.svg,
        picker: curvePicker,
        setAnchor: (anchor) => {
            swatchAnchor = anchor;
        },
        select: (index) => {
            if (context.selectedCurve === index) {
                return;
            }
            context.selectedCurve = index;
            context.selectedPoint = undefined;
            // Re-render first: the overlay and the toolbar's fills must describe this curve before
            // the popover reads them, and the swatch node is replaced by that render.
            render();
        },
    });

    const pointer = createPointerHandling({
        context,
        host,
        inlineEditor,
        swatchPicker,
        selection,
        model: () => model(),
        render: () => {
            render();
        },
        updateCurve: (index) => {
            liveUpdates.updateCurve(index);
        },
        updateEvent: (index) => {
            liveUpdates.updateEvent(index);
        },
        repositionHandles: () => {
            liveUpdates.repositionHandles();
        },
    });

    const painting = createPainting({
        context,
        host,
        model: () => model(),
        buildOverlay: (m) => {
            painting.buildOverlay(m);
        },
        updateToolbar: () => {
            graphToolbar.update();
        },
        repositionHandles: () => {
            liveUpdates.repositionHandles();
        },
        accent,
        canvas: canvasElement,
    });

    canvasElement.addEventListener('pointerdown', (event) => {
        pointer.onPointerDown(event);
    });

    return {
        render,
        deleteSelected: () => {
            selection.deleteSelected();
        },
        clearSelection: () => {
            selection.clear();
        },
        nudge: (dx, dy) => selection.didNudge(dx, dy),
    };
}
