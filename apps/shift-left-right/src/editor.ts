/**
 * The WYSIWYG graph editor: a formatting toolbar above the canvas plus direct manipulation on the
 * SVG. Click a curve to select it and reveal its control points; drag a point freely, or hold
 * Shift (or turn on "Snap to phases") to lock its x to the nearest phase tick. Click "+" affordances
 * to add points, double-click a curve to add one where you click, and click any label / note /
 * title to edit its text in place. Phase labels are click-to-edit too and drag sideways to
 * reorder; hovering one reveals a ✕ that removes the phase, and the "+" at the end of the axis row
 * appears on hover (graph or phase) or while editing. The legend shows one editable block per
 * curve: first line = label, rest = notes; its swatch is the curve's color picker (a native popup
 * anchored on the swatch) and hovering the row reveals a ✕ that removes the curve. Curves are
 * added from the "+ Add curve" legend row. The toolbar is segmented — generic (undo/redo + preset,
 * always), curve (shown only with a selection; inapplicable controls are disabled, not hidden),
 * and graph (Snap/Numeric toggles) — separated by dividers so the row never jumps.
 * All canvas interactions run on pointerdown.
 *
 * The editor mutates the model in place through the helpers in model.ts and asks the host to
 * commit (history + full re-render) or just sync the URL (live drag).
 */

import { isDarkMode } from '@repo/theme';
import { type ColorPickerAnchor, createShapeFillControls } from '@repo/ui';
import { createInlineEditor } from './editor/editing';
import { createLiveUpdates } from './editor/live-updates';
import { createPainting } from './editor/painting';
import { createPointerHandling } from './editor/pointer';
import type { EditorContext } from './editor/state';
import { createSwatchPicker } from './editor/swatch-picker';
import { createGraphToolbar } from './editor/toolbar';
import { itemAt } from './editor/utility';
import {
    type Curve,
    type GraphModel,
    DEFAULT_OPACITY,
    MAX_OPACITY,
    MIN_OPACITY,
    canRemovePoint,
    didRemoveCurve,
    didRemovePoint,
    didSetPoint,
} from './model';
import { getActiveStyle } from './style-state';

export interface EditorHost {
    getModel(): GraphModel;
    /**
    Replace the whole model (preset application). The host pushes history + re-renders.
    */
    replaceModel(next: GraphModel): void;
    /**
    A finished change: push to history, re-render everything, sync URL.
    */
    onCommit(): void;
    /**
    An in-progress change (dragging, live color): sync the URL only.
    */
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface GraphEditor {
    render(): void;
    deleteSelected(): void;
    clearSelection(): void;
    /**
    Nudge the selected control point by (dx, dy) model units; true if a point was moved.
    */
    nudge(dx: number, dy: number): boolean;
}

/**
The editor accent (selection rings, handles, "+" badges) follows the style's canvas accent.
*/
function accent(): string {
    const { canvas } = getActiveStyle();
    return (isDarkMode() ? canvas.dark : canvas.light).eventLabel;
}

/**
The theme's ink: the last-resort hatch colour. Shared by the picker's chips and the renderer, so a
preview of a style-driven hatch cannot disagree with the canvas.
*/
function patternInk(style: ReturnType<typeof getActiveStyle>): string {
    return isDarkMode() ? style.canvas.dark.ink : style.canvas.light.ink;
}

export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHost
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
     * The toolbar is data-driven; see `editor/toolbar.ts`, which owns the segments, the sync
     * registrations and the curve fill picker they refresh.
     */

    /**
    The legend swatch is another way into the *same* picker: it selects that curve and re-anchors the
    popover on the swatch. There used to be a second, colour-only picker here, which is why patterns
    and gradients "did not work" from the legend. Cleared whenever the popover closes. See
    `editor/swatch-picker.ts`.
    */
    let swatchAnchor: ColorPickerAnchor | undefined;

    /**
    Inline text editing: one input at a time, over the clicked label. See `editor/editing.ts`.
    */
    const inlineEditor = createInlineEditor({
        canvas: canvasElement,
        model: () => host.getModel(),
        render: () => {
            render();
        },
        onCommit: () => {
            host.onCommit();
        },
    });

    /**
    The selected curve, or undefined when nothing (or something stale) is picked.
    */
    const selected = (): Curve | undefined => {
        const { selectedCurve } = context;
        return selectedCurve === undefined ? undefined : model().curves[selectedCurve];
    };

    /**
    The fill half of the picker, shared with the pyramid: the menu, the chips, the hatch density, the
    gradient stops and direction, and the live edits. This builder supplies only the selected curve,
    its toolbar sync as the repaint, and the surgical patches.
    */
    const shapeFill = createShapeFillControls<Curve>({
        shape: () => selected(),
        fills: () => getActiveStyle().fills,
        index: () => context.selectedCurve ?? 0,
        ink: () => patternInk(getActiveStyle()),
        repaint: () => {
            // `render()` only re-syncs this toolbar, so the picker (created once) stays open.
            render();
        },
        onLive: () => {
            host.onLive();
        },
        defaultOpacity: DEFAULT_OPACITY,
        opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
        solidLabel: 'Curve colour',
        patch: {
            opacity() {
                if (context.selectedCurve !== undefined) {
                    liveUpdates.updateCurveOpacity(context.selectedCurve);
                }
            },
            stop(_curve, stopIndex, hex) {
                // Surgical stop update: the def is a live node, and a full re-render would close the
                // popover the stop is being edited in.
                const stopElement = context.svg?.querySelectorAll(
                    `#graph-grad-${String(context.selectedCurve ?? 0)} stop`
                )[stopIndex];
                stopElement?.setAttribute('stop-color', hex);
            },
            hatch(_curve, hex) {
                if (context.selectedCurve !== undefined) {
                    liveUpdates.updateCurvePattern(context.selectedCurve, hex);
                }
            },
            solid() {
                if (context.selectedCurve !== undefined) {
                    liveUpdates.updateCurveColor(context.selectedCurve);
                }
            },
        },
        onClose: () => {
            // The popover is no longer anchored on a swatch: the toolbar trigger is next.
            swatchAnchor = undefined;
        },
    });

    /**
    The formatting toolbar and the curve fill picker it owns. See `editor/toolbar.ts`.
    */
    const graphToolbar = createGraphToolbar({
        element: toolbarElement,
        context,
        host,
        model: () => model(),
        shapeFill,
        anchor: () => swatchAnchor,
    });

    const curvePicker = graphToolbar.colorPicker;

    /**
    The legend swatch, bridged onto that same picker: it selects the curve and re-anchors the popover
    on the swatch. See `editor/swatch-picker.ts`.
    */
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

    /**
    Pointer handling — hit-testing and the drag gestures. See `editor/pointer.ts`.
    */
    const pointer = createPointerHandling({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
        buildOverlay: (m) => {
            painting.buildOverlay(m);
        },
        updateCurve: (index) => {
            liveUpdates.updateCurve(index);
        },
        updateEvent: (index) => {
            liveUpdates.updateEvent(index);
        },
        // `repositionHandles` is itself part of the live-update group, so the dependency is
        // satisfied by the instance once it exists.
        repositionHandles: () => {
            liveUpdates.repositionHandles();
        },
        updateToolbar: () => {
            graphToolbar.update();
        },
        inlineEditor,
        swatchPicker,
        canvas: canvasElement,
    });

    /**
    The cheap repaints that run during a gesture. See `editor/live-updates.ts`.
    */
    const liveUpdates = createLiveUpdates({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
    });

    /**
    The whole-SVG render and the editing overlay. See `editor/painting.ts`.
    */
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

    /**
    Rebuild the sheet and its overlay. Delegates to `editor/painting.ts`; every other module calls
    this one.
    */
    function render(): void {
        painting.render();
    }

    canvasElement.addEventListener('pointerdown', (event) => {
        pointer.onPointerDown(event);
    });

    function model(): GraphModel {
        return host.getModel();
    }

    // --- Public actions ------------------------------------------------------

    function deleteSelected(): void {
        const m = model();
        const { selectedCurve, selectedPoint } = context;
        if (selectedPoint !== undefined && selectedCurve !== undefined) {
            const curve = itemAt(m.curves, selectedCurve);
            if (curve && canRemovePoint(curve)) {
                didRemovePoint(m, selectedCurve, curve.points.indexOf(selectedPoint));
                context.selectedPoint = undefined;
                host.onCommit();
                return;
            }
        }
        if (selectedCurve === undefined || !didRemoveCurve(m, selectedCurve)) {
            return;
        }

        context.selectedCurve = undefined;
        context.selectedPoint = undefined;
        host.onCommit();
    }

    function clearSelection(): void {
        if (context.selectedCurve === undefined && context.selectedPoint === undefined) {
            return;
        }
        context.selectedCurve = undefined;
        context.selectedPoint = undefined;
        render();
    }

    function didNudge(dx: number, dy: number): boolean {
        const { selectedCurve, selectedPoint } = context;
        if (selectedPoint === undefined || selectedCurve === undefined) {
            return false;
        }
        const curve = itemAt(model().curves, selectedCurve);
        if (curve?.points.includes(selectedPoint) !== true) {
            return false;
        }
        didSetPoint(model(), selectedCurve, {
            point: selectedPoint,
            x: selectedPoint.x + dx,
            y: selectedPoint.y + dy,
        });
        host.onCommit();
        return true;
    }

    return { render, deleteSelected, clearSelection, nudge: didNudge };
}
