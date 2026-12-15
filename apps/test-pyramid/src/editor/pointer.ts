/**
 * The pyramid's pointer handling: hit-testing, gesture start and the drag lifecycle (width resize and
 * layer reorder).
 *
 * The DOM under the canvas is rebuilt on every render, so a pointer event's original target may
 * already be detached — `hitElement` re-resolves it from coordinates. Delegation is attached once,
 * which is why this module owns the listeners rather than the renderer. State arrives as
 * `EditorContext`; the selection chrome it moves is the `Selection` module's.
 */

import type { EditorHandlers } from '@repo/ui';

import { type PyramidModel, canAddLayer, clampWidth, insertLayer, reorderLayer } from '../model';
import { edgeGeometry, layerHeightFor, unitFor } from '../render';
import { getActiveStyle } from '../style-state';
import { dataValue, hitElement } from './domain/utility';
import type { InlineEdit } from './editing';
import type { Selection } from './selection';
import type { EditorContext } from './state';

/**
The `data-layer-index` of the element or its nearest ancestor, when it has one.
*/
function layerIndexOf(target: Element): number | undefined {
    const element = target.closest('[data-layer-index]');
    return element === null ? undefined : Number(dataValue(element, 'layerIndex'));
}

export interface PointerDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<PyramidModel>;
    readonly inlineEdit: InlineEdit;
    readonly canvas: HTMLElement;
    readonly selection: Selection;
    model(): PyramidModel;
    render(): void;
}

export interface PointerEvents {
    /**
    Attach the three canvas listeners. Called once, at editor construction.
    */
    attach(): void;
    /**
    Commit an open inline editor; called before a drag or a rebuild.
    */
    commitActive(): void;
}

export function createPointerEvents(dependencies: PointerDependencies): PointerEvents {
    const { context, selection } = dependencies;

    /**
     * Resolve the element under the cursor from coordinates. The DOM is rebuilt whenever an
     * edit commits, so the original event target may already be detached.
     */
    function onCanvasDoubleClick(event: MouseEvent): void {
        if (
            context.widthDrag !== undefined ||
            dependencies.inlineEdit.hasActive() ||
            context.layerDrag !== undefined
        ) {
            return;
        }
        const target = hitElement(event);
        const polygon = target?.closest('path[data-layer-index]');
        if (polygon === null || polygon === undefined) {
            return;
        }
        const label = layerFieldElement('label', Number(dataValue(polygon, 'layerIndex')));
        if (label !== undefined) {
            dependencies.inlineEdit.start(label);
        }
    }

    /**
     * A layer's label or notes element in the CURRENT svg. Everything that opens an inline editor on
     * a layer goes through here, because anything that repaints first (selecting does) detaches the
     * element the press matched.
     */
    function layerFieldElement(field: string, index: number): SVGElement | undefined {
        const element = context.svg?.querySelector(
            `[data-edit-field="${CSS.escape(field)}"][data-layer-index="${CSS.escape(String(index))}"]`
        );
        return element instanceof SVGElement ? element : undefined;
    }

    /**
     * Track which layer the pointer is over (layer body, chip, label or legend notes row).
     * The hover outline is drawn inside the editing-UI group, which always sits above every
     * layer — no reordering needed, no occlusion by neighboring layers.
     */
    function onCanvasPointerOver(event: PointerEvent): void {
        if (context.svg === undefined) {
            return;
        }
        const target = event.target instanceof Element ? event.target : undefined;
        if (target === undefined) {
            return;
        }
        let index: number | undefined;
        const hit = target.closest('[data-layer-index]');
        if (
            hit !== null &&
            hit.closest('.editing-ui') === null &&
            (hit.matches('polygon, path') ||
                hit.matches('[data-edit-field]') ||
                hit.matches('rect[data-label-chip]'))
        ) {
            index = Number(dataValue(hit, 'layerIndex'));
        }
        if (index === context.hoveredLayer) {
            return;
        }
        context.hoveredLayer = index;
        selection.updateHoverOutline();
    }

    // --- Pointer down: selection, inline editing, insert, drag start ----------
    function onPointerDown(event: PointerEvent): void {
        const rawTarget = event.target instanceof Element ? event.target : undefined;
        if (rawTarget === undefined || didConsumePointerDown(event, rawTarget)) {
            return;
        }
        clearSelection();
    }

    /**
    Every specific press target, in priority order. Returns true when one of them consumed the
    press, so the caller knows not to fall through to "empty canvas".
    */
    function didConsumePointerDown(event: PointerEvent, rawTarget: Element): boolean {
        // 1. Width resize handle drag, or 2. a click inside the inline editor itself (the browser's
        // business, not ours).
        if (didStartWidthDrag(event, rawTarget) || rawTarget.closest('.inline-editor') !== null) {
            return true;
        }
        // 3. A pending inline edit is committed first, so this same pointer press can open the next
        // editor / tool in one click.
        dependencies.inlineEdit.commitActive();

        const target = hitElement(event);
        if (target === null) {
            return true;
        }
        const index = layerIndexOf(target);
        // 4. Inline "+" handles, 4b. model-level editable text, 5. layer text, 6. layer body.
        return (
            didInsertLayerAt(event, target) ||
            didOpenModelFieldEditor(target) ||
            didOpenLayerFieldEditor(index, target) ||
            didStartLayerDrag(event, target, index)
        );
    }

    function didStartWidthDrag(event: PointerEvent, rawTarget: Element): boolean {
        const handle = rawTarget.closest('.width-handle');
        if (handle === null) {
            return false;
        }
        event.preventDefault();
        context.widthDrag = {
            edge: Number(dataValue(handle, 'edge')),
            side: dataValue(handle, 'side') === 'left' ? 'left' : 'right',
        };
        selection.updateDragBadge();
        // Capture on the persistent canvas so re-renders during the drag are safe.
        dependencies.canvas.setPointerCapture(event.pointerId);
        dependencies.canvas.addEventListener('pointermove', onDragMove);
        dependencies.canvas.addEventListener('pointerup', onDragEnd);
        dependencies.canvas.addEventListener('pointercancel', onDragEnd);
        return true;
    }

    function didInsertLayerAt(event: PointerEvent, target: Element): boolean {
        const handle = target.closest('.add-layer');
        if (handle === null) {
            return false;
        }
        event.preventDefault();
        const edge = Number(dataValue(handle, 'addEdge'));
        if (canAddLayer(dependencies.model())) {
            insertLayer(dependencies.model(), edge);
            context.selected = edge;
            dependencies.host.onCommit();
        }
        return true;
    }

    function didOpenModelFieldEditor(target: Element): boolean {
        const element = target.closest('[data-edit-field="title"], [data-edit-field="descriptor"]');
        const field = element === null ? undefined : dataValue(element, 'editField');
        if (!(element instanceof SVGElement) || (field !== 'title' && field !== 'descriptor')) {
            return false;
        }
        dependencies.inlineEdit.start(element);
        return true;
    }

    function didOpenLayerFieldEditor(index: number | undefined, target: Element): boolean {
        const fieldElement = target.closest('[data-layer-index][data-edit-field]');
        const field = fieldElement === null ? undefined : dataValue(fieldElement, 'editField');
        if (index === undefined || (field !== 'label' && field !== 'notes')) {
            return false;
        }
        // Selecting REPAINTS, which replaces the whole SVG — so the element this press matched is
        // detached by the next line. Re-resolve it afterwards or the editor is centred on a node with
        // a 0×0 rect and the user has to click twice to get one they can type into.
        selectLayer(index);
        const live = layerFieldElement(field, index);
        if (live !== undefined) {
            dependencies.inlineEdit.start(live);
        }
        return true;
    }

    function didStartLayerDrag(
        event: PointerEvent,
        target: Element,
        index: number | undefined
    ): boolean {
        const polygon = target.closest('path[data-layer-index]');
        const from = polygon === null ? undefined : Number(dataValue(polygon, 'layerIndex'));
        if (from === undefined) {
            return false;
        }
        if (index !== undefined) {
            selectLayer(index);
        }
        context.layerDrag = { from, insertAt: from, startY: event.clientY, started: false };
        dependencies.canvas.setPointerCapture(event.pointerId);
        dependencies.canvas.addEventListener('pointermove', onLayerDragMove);
        dependencies.canvas.addEventListener('pointerup', onLayerDragEnd);
        dependencies.canvas.addEventListener('pointercancel', onLayerDragEnd);
        return true;
    }

    /**
    Select a layer and re-render, unless it is already the selection.
    */
    function selectLayer(index: number): void {
        if (index === context.selected) {
            return;
        }
        context.selected = index;
        dependencies.render();
    }

    // 7. Empty canvas: deselect.
    function clearSelection(): void {
        if (context.selected === undefined) {
            return;
        }
        context.selected = undefined;
        dependencies.render();
    }

    function onLayerDragMove(event: PointerEvent): void {
        if (context.layerDrag === undefined || context.svg === undefined) {
            return;
        }
        if (!context.layerDrag.started) {
            if (Math.abs(event.clientY - context.layerDrag.startY) < 6) {
                return;
            }
            context.layerDrag.started = true;
            // Dim the dragged layer in place: a pointermove never rebuilds the SVG.
            context.svg
                .querySelectorAll(
                    `path[data-layer-index="${CSS.escape(String(context.layerDrag.from))}"]`
                )
                .forEach((shape) => {
                    shape.setAttribute('opacity', '0.45');
                });
        }
        const ctm = context.svg.getScreenCTM();
        if (ctm === null) {
            return;
        }
        const point = context.svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const svgY = point.matrixTransform(ctm.inverse()).y;
        const m = dependencies.model();
        const style = getActiveStyle();
        const layerHeight = layerHeightFor(m, style);
        // Rows start below the title band (see edgeGeometry), not at the raw padding.
        const bandsTop = edgeGeometry(m, 0, style).y;
        const band = Math.floor((svgY - bandsTop) / layerHeight);
        let insertAt: number;
        if (band < 0) {
            insertAt = 0;
        } else if (band >= m.layers.length) {
            insertAt = m.layers.length;
        } else {
            const within = svgY - (bandsTop + band * layerHeight);
            insertAt = within < layerHeight / 2 ? band : band + 1;
        }
        context.layerDrag.insertAt = insertAt;
        selection.updateDropIndicator();
    }

    function onLayerDragEnd(): void {
        dependencies.canvas.removeEventListener('pointermove', onLayerDragMove);
        dependencies.canvas.removeEventListener('pointerup', onLayerDragEnd);
        dependencies.canvas.removeEventListener('pointercancel', onLayerDragEnd);
        if (context.layerDrag === undefined) {
            return;
        }
        const drag = context.layerDrag;
        context.layerDrag = undefined;
        if (!drag.started) {
            return; // plain press without movement; selection was handled on pointerdown
        }
        const m = dependencies.model();
        const to = drag.insertAt > drag.from ? drag.insertAt - 1 : drag.insertAt;
        if (drag.from >= 0 && drag.from < m.layers.length && drag.from !== to) {
            reorderLayer(m, drag.from, to);
            context.selected = to;
        }
        dependencies.host.onCommit();
    }

    function onDragMove(event: PointerEvent): void {
        if (context.widthDrag === undefined || context.svg === undefined) {
            return;
        }
        const ctm = context.svg.getScreenCTM();
        if (ctm === null) {
            return;
        }
        const point = context.svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const svgPoint = point.matrixTransform(ctm.inverse());
        const style = getActiveStyle();
        const { centerX } = edgeGeometry(dependencies.model(), context.widthDrag.edge, style);
        // Signed distance per dragged side: past the horizontal middle the width sticks at 0,
        // mirroring the 100 cap at the other end.
        const distance =
            context.widthDrag.side === 'right' ? svgPoint.x - centerX : centerX - svgPoint.x;
        const width = clampWidth((distance * 2) / unitFor(dependencies.model(), style));
        if (width === dependencies.model().widths[context.widthDrag.edge]) {
            return;
        }
        dependencies.model().widths[context.widthDrag.edge] = width;
        selection.updateGeometryLive();
        dependencies.host.onLive();
    }

    function onDragEnd(): void {
        if (context.widthDrag === undefined) {
            return;
        }
        context.widthDrag = undefined;
        dependencies.canvas.removeEventListener('pointermove', onDragMove);
        dependencies.canvas.removeEventListener('pointerup', onDragEnd);
        dependencies.canvas.removeEventListener('pointercancel', onDragEnd);
        dependencies.host.onCommit();
    }

    return {
        attach(): void {
            dependencies.canvas.addEventListener('dblclick', onCanvasDoubleClick);
            dependencies.canvas.addEventListener('pointerdown', onPointerDown);
            dependencies.canvas.addEventListener('pointerover', onCanvasPointerOver);
        },
        commitActive(): void {
            dependencies.inlineEdit.commitActive();
        },
    };
}
