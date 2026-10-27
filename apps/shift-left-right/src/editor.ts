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
import { makeElement } from '@repo/ui';
import { createInlineEditor } from './editor/editing';
import { createLiveUpdates } from './editor/live-updates';
import { createPainting } from './editor/painting';
import { createPointerHandling } from './editor/pointer';
import type { EditorContext } from './editor/state';
import { createSwatchPicker } from './editor/swatch-picker';
import { createToolbarKit } from './editor/toolbar-kit';
import { afterMove, itemAt } from './editor/utility';
import {
    type Curve,
    type CurvePoint,
    DEFAULT_OPACITY,
    type GraphModel,
    MAX_OPACITY,
    MIN_OPACITY,
    canRemoveCurve,
    canRemovePoint,
    clampOpacity,
    cloneModel,
    didMoveCurve,
    didRemoveCurve,
    didRemovePoint,
    didSetPoint,
} from './model';
import { PRESETS } from './presets';
import type { GraphGeom } from './render';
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

export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHost
): GraphEditor {
    let selectedCurve: number | undefined;
    let selectedPoint: CurvePoint | undefined;
    let isSnapEnabled = false;
    let geom: GraphGeom | undefined;
    let svg: SVGSVGElement | undefined;
    let handlePoints: CurvePoint[] = [];

    /**
     * The toolbar is data-driven. Each segment declares when it is visible; each control registers
     * a `sync` closure that refreshes its enabled/checked/value state. `updateToolbar` just runs
     * the registrations, so adding a control is a local change at its call site.
     */
    const toolbarSegments: {
        element: HTMLElement;
        /**
        Divider rendered before this segment (undefined for the first); hides with it.
        */
        divider: HTMLElement | undefined;
        visible(): boolean;
    }[] = [];
    const toolbarSyncs: (() => void)[] = [];

    /**
    The widget builders (segment, group, button, range, check). See `editor/toolbar-kit.ts`.
    */
    const toolbar = createToolbarKit({
        element: toolbarElement,
        segments: toolbarSegments,
        syncs: toolbarSyncs,
    });

    /**
    The legend swatch colour picker. See `editor/swatch-picker.ts`.
    */
    const swatchPicker = createSwatchPicker({
        canvas: canvasElement,
        svg: () => svg,
        geometry: () => geom,
        model: () => host.getModel(),
        updateCurveColor: (index) => {
            liveUpdates.updateCurveColor(index);
        },
        onCommit: () => {
            host.onCommit();
        },
        onLive: () => {
            host.onLive();
        },
    });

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
    The editor's mutable state, shared with the extracted modules. A write through `context` is a write
    to this closure's own binding — there is no copy to keep in step.
    */
    const context: EditorContext = {
        get selectedCurve() {
            return selectedCurve;
        },
        set selectedCurve(value) {
            selectedCurve = value;
        },
        get selectedPoint() {
            return selectedPoint;
        },
        set selectedPoint(value) {
            selectedPoint = value;
        },
        get isSnapEnabled() {
            return isSnapEnabled;
        },
        set isSnapEnabled(value) {
            isSnapEnabled = value;
        },
        get geom() {
            return geom;
        },
        set geom(value) {
            geom = value;
        },
        get svg() {
            return svg;
        },
        set svg(value) {
            svg = value;
        },
        get handlePoints() {
            return handlePoints;
        },
        set handlePoints(value) {
            handlePoints = value;
        },
    };

    /**
    The selected curve, or undefined when nothing (or something stale) is picked.
    */
    const selected = (): Curve | undefined =>
        selectedCurve === undefined ? undefined : model().curves[selectedCurve];

    buildToolbar();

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
            updateToolbar();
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
            updateToolbar();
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

    // --- Toolbar -------------------------------------------------------------

    function buildToolbar(): void {
        toolbarElement.textContent = '';
        // Three segments separated by visual dividers: generic (always), curve (selection only),
        // graph (always). Within the curve segment, controls that cannot apply to the current
        // curve/selection are disabled rather than hidden, so nothing shifts.
        const segGeneric = toolbar.segment();
        const gHistory = toolbar.group(segGeneric);
        toolbar.button(
            gHistory,
            '↶',
            'Undo (Ctrl+Z)',
            () => {
                host.undo();
            },
            () => host.canUndo()
        );
        toolbar.button(
            gHistory,
            '↷',
            'Redo (Ctrl+Y)',
            () => {
                host.redo();
            },
            () => host.canRedo()
        );

        // Preset picker: applying replaces the whole model. The selection is cleared BEFORE the
        // replace — replaceModel renders immediately, and stale selection state would paint
        // handles on the new model's first curve.
        const presetSelect = document.createElement('select');
        presetSelect.title = 'Apply a preset';
        presetSelect.append(
            makeElement('option', '', 'Preset…'),
            ...PRESETS.map((preset, index) => makeElement('option', String(index), preset.name))
        );
        presetSelect.addEventListener('change', () => {
            const { value } = presetSelect;
            if (value === '') {
                return;
            }
            selectedCurve = undefined;
            selectedPoint = undefined;
            host.replaceModel(cloneModel(PRESETS[Number(value)].data));
            presetSelect.value = '';
        });
        segGeneric.append(presetSelect);

        const segCurve = toolbar.segment(() => selected() !== undefined);
        const gCurves = toolbar.group(segCurve);
        toolbar.button(
            gCurves,
            '🗑',
            'Delete selected curve',
            () => {
                if (selectedCurve === undefined || !didRemoveCurve(model(), selectedCurve)) {
                    return;
                }

                selectedCurve = undefined;
                selectedPoint = undefined;
                host.onCommit();
            },
            () => selected() !== undefined && canRemoveCurve(model())
        );

        const gStyle = toolbar.group(segCurve);
        toolbar.check(
            gStyle,
            'Smooth',
            () => selected()?.smooth ?? false,
            (checked) => {
                const curve = selected();
                if (curve === undefined) {
                    return;
                }

                curve.smooth = checked;
                host.onCommit();
            }
        );
        toolbar.range(gStyle, {
            caption: 'Opacity',
            title: 'Selected curve opacity',
            min: MIN_OPACITY,
            max: MAX_OPACITY,
            step: '0.05',
            get: () => selected()?.opacity ?? DEFAULT_OPACITY,
            setLive: (value) => {
                const curve = selected();
                if (curve === undefined || selectedCurve === undefined) {
                    return;
                }
                curve.opacity = clampOpacity(value);
                liveUpdates.updateCurveOpacity(selectedCurve);
                host.onLive();
            },
            commit: () => {
                host.onCommit();
            },
            enabled: () => selected() !== undefined,
        });

        const gOrder = toolbar.group(segCurve);
        toolbar.button(
            gOrder,
            '⟨',
            'Send curve backward',
            () => {
                if (selectedCurve === undefined || !didMoveCurve(model(), selectedCurve, -1)) {
                    return;
                }

                // Follow the moved curve so the selection stays on it.
                selectedCurve = afterMove(selectedCurve, selectedCurve, selectedCurve - 1);
                host.onCommit();
            },
            () => selectedCurve !== undefined && selectedCurve > 0
        );
        toolbar.button(
            gOrder,
            '⟩',
            'Bring curve forward',
            () => {
                if (selectedCurve === undefined || !didMoveCurve(model(), selectedCurve, 1)) {
                    return;
                }

                selectedCurve = afterMove(selectedCurve, selectedCurve, selectedCurve + 1);
                host.onCommit();
            },
            () => selectedCurve !== undefined && selectedCurve < model().curves.length - 1
        );

        const segGraph = toolbar.segment();
        const gToggles = toolbar.group(segGraph);
        toolbar.check(
            gToggles,
            'Snap to phases',
            () => isSnapEnabled,
            (checked) => {
                isSnapEnabled = checked;
            }
        );
        toolbar.check(
            gToggles,
            'Numeric axis',
            () => model().numericAxis,
            (checked) => {
                model().numericAxis = checked;
                host.onCommit();
            }
        );
    }

    function updateToolbar(): void {
        for (const segment of toolbarSegments) {
            const isVisible = segment.visible();
            segment.element.style.display = isVisible ? '' : 'none';
            // A hidden segment takes its leading divider with it, so the row never shows a
            // dangling separator when the curve segment is collapsed.
            if (segment.divider !== undefined) {
                segment.divider.style.display = isVisible ? '' : 'none';
            }
        }
        for (const sync of toolbarSyncs) {
            sync();
        }
    }

    // --- Public actions ------------------------------------------------------

    function deleteSelected(): void {
        const m = model();
        if (selectedPoint !== undefined && selectedCurve !== undefined) {
            const curve = itemAt(m.curves, selectedCurve);
            if (curve && canRemovePoint(curve)) {
                didRemovePoint(m, selectedCurve, curve.points.indexOf(selectedPoint));
                selectedPoint = undefined;
                host.onCommit();
                return;
            }
        }
        if (selectedCurve === undefined || !didRemoveCurve(m, selectedCurve)) {
            return;
        }

        selectedCurve = undefined;
        selectedPoint = undefined;
        host.onCommit();
    }

    function clearSelection(): void {
        if (selectedCurve === undefined && selectedPoint === undefined) {
            return;
        }
        selectedCurve = undefined;
        selectedPoint = undefined;
        render();
    }

    function didNudge(dx: number, dy: number): boolean {
        if (selectedPoint === undefined || selectedCurve === undefined) {
            return false;
        }
        const curve = itemAt(model().curves, selectedCurve);
        if (curve?.points.includes(selectedPoint) !== true) {
            return false;
        }
        didSetPoint(
            model(),
            selectedCurve,
            selectedPoint,
            selectedPoint.x + dx,
            selectedPoint.y + dy
        );
        host.onCommit();
        return true;
    }

    return { render, deleteSelected, clearSelection, nudge: didNudge };
}
