/**
 * Pointer handling: turning a click or drag on the canvas into an edit.
 *
 * `routePointer` maps a target element (a handle, a curve band, a phase label, an event gate, a
 * legend swatch, a draggable legend row, an editable label) to an interaction. Hit-testing happens
 * here and nowhere else, which is why the renderer's contract is data attributes rather than event
 * callbacks; the drag mechanics live in `editor/domain/` (`curve-drag`, `axis-drag`, `legend-drag`)
 * and the selected-curve commands in `editor/selection`.
 */

import type { EditorHandlers } from '@repo/ui';

import {
    type GraphModel,
    addEvent,
    didAddCurve,
    didAddPhase,
    didInsertPoint,
    didRemoveCurve,
    didRemoveEvent,
    didRemovePhase,
} from '../model';
import { createAxisDrag } from './domain/axis-drag';
import { createCurveDrag } from './domain/curve-drag';
import { createLegendDrag } from './domain/legend-drag';
import type { SwatchPicker } from './domain/swatch-picker';
import type { InlineEditor } from './editing';
import type { Selection } from './selection';
import type { EditorContext } from './state';
import { afterRemove } from './utility';

export interface PointerDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<GraphModel>;
    readonly inlineEditor: InlineEditor;
    readonly swatchPicker: SwatchPicker;
    readonly selection: Selection;
    model(): GraphModel;
    render(): void;
    updateCurve(index: number): void;
    updateEvent(index: number): void;
    repositionHandles(): void;
}

export interface PointerHandling {
    onPointerDown(event: PointerEvent): void;
}

export function createPointerHandling(dependencies: PointerDependencies): PointerHandling {
    const { context, selection, inlineEditor } = dependencies;

    /**
    The drag mechanics, each handed the index a hit test below resolves. See `editor/domain/`.
    */
    const legendDrag = createLegendDrag({
        context,
        host: dependencies.host,
        model: () => dependencies.model(),
    });
    const curveDrag = createCurveDrag({
        context,
        host: dependencies.host,
        model: () => dependencies.model(),
        updateCurve: (index) => {
            dependencies.updateCurve(index);
        },
        repositionHandles: () => {
            dependencies.repositionHandles();
        },
    });
    const axisDrag = createAxisDrag({
        context,
        host: dependencies.host,
        inlineEditor,
        model: () => dependencies.model(),
        render: () => {
            dependencies.render();
        },
        updateEvent: (index) => {
            dependencies.updateEvent(index);
        },
    });

    function onPointerDown(event: PointerEvent): void {
        if (inlineEditor.hasActive()) {
            const eventTarget = event.target instanceof Element ? event.target : undefined;
            // Clicks inside the open editor (caret placement, text selection) must not commit it.
            if (eventTarget !== undefined && eventTarget.closest('.inline-editor') !== null) {
                return;
            }
            inlineEditor.commitActive();
            // Route the same click to whatever is now under the pointer (the DOM was re-rendered),
            // so clicking another label while editing commits the first and opens the second.
            const fresh = document.elementFromPoint(event.clientX, event.clientY);
            if (fresh !== null) {
                routePointer(fresh, event);
            }
            return;
        }
        if (event.target instanceof Element) {
            routePointer(event.target, event);
        }
    }

    /**
    Route a pointer press to the control under it. The groups run in priority order and each one
    reports whether it consumed the press; nothing left over means "empty canvas".
    */
    function routePointer(target: Element, event: PointerEvent): void {
        const didConsume =
            didHandleShapeControl(target, event) ||
            didHandleModelControl(target) ||
            didHandleLabelInteraction(target, event) ||
            didHandleLegendControl(target, event) ||
            didStartFieldEdit(target, event) ||
            selection.didSelectCurve(target);
        if (!didConsume) {
            selection.clear();
        }
    }

    /**
Drag handles, curve move handles, and the "+" that inserts a control point.
*/
    function didHandleShapeControl(target: Element, event: PointerEvent): boolean {
        const handle = target.closest<SVGElement>('[data-handle-index]');
        if (handle !== null) {
            curveDrag.startPointDrag(Number(handle.dataset.handleIndex), event);
            return true;
        }

        const moveHandle = target.closest<SVGElement>('[data-curve-move]');
        if (moveHandle !== null) {
            curveDrag.startMoveCurve(Number(moveHandle.dataset.curveMove), event);
            return true;
        }

        const insert = target.closest<SVGElement>('[data-insert-x]');
        if (insert === null) {
            return false;
        }
        const curveIndex = Number(insert.dataset.curveIndex);
        const x = Number(insert.dataset.insertX);
        const yAttribute = insert.dataset.insertY;
        const y = yAttribute === undefined ? undefined : Number(yAttribute);
        if (didInsertPoint(dependencies.model(), curveIndex, { x, y })) {
            context.selectedCurve = curveIndex;
            context.selectedPoint = undefined;
            dependencies.host.onCommit();
        }
        return true;
    }

    /**
Add/remove phases, events and curves: model edits that also commit to history.
*/
    function didHandleModelControl(target: Element): boolean {
        const phaseRemove = target.closest<SVGElement>('[data-phase-remove]');
        if (phaseRemove !== null) {
            commitIfChanged(
                didRemovePhase(dependencies.model(), Number(phaseRemove.dataset.phaseRemove))
            );
            return true;
        }

        if (target.closest('[data-phase-add]') !== null) {
            commitIfChanged(didAddPhase(dependencies.model()));
            return true;
        }

        const eventRemove = target.closest<SVGElement>('[data-event-remove]');
        if (eventRemove !== null) {
            commitIfChanged(
                didRemoveEvent(dependencies.model(), Number(eventRemove.dataset.eventRemove))
            );
            return true;
        }

        // "+" at the end of the event band: append an event and open its label for typing so the
        // new event is named right where it was added (mirrors "+ Add curve").
        if (target.closest('[data-event-add]') !== null) {
            addEventAndEditLabel();
            return true;
        }

        // Legend "+ Add curve" row: append a curve, select it, and open its label for typing so
        // the new curve is named right where it was clicked.
        if (target.closest('[data-curve-add]') !== null) {
            addCurveAndEditLabel();
            return true;
        }

        return false;
    }

    /**
Phase and event label text: click to edit, drag to reorder or delete.
*/
    function didHandleLabelInteraction(target: Element, event: PointerEvent): boolean {
        const phaseText = target.closest<SVGElement>('text[data-phase-index]');
        if (phaseText !== null) {
            // Phase labels carry three interactions on one element: a plain click edits the text,
            // a horizontal drag reorders the phase, and a drag below the label row deletes it.
            axisDrag.startPhaseInteraction(Number(phaseText.dataset.phaseIndex), phaseText, event);
            return true;
        }

        const eventText = target.closest<SVGElement>('text[data-event-index]');
        if (eventText !== null) {
            // Event labels are click-to-edit AND drag-to-reposition (snap to the nearest phase
            // boundary with Shift or the "Snap to phases" toggle).
            axisDrag.startEventInteraction(Number(eventText.dataset.eventIndex), eventText, event);
            return true;
        }

        return false;
    }

    /**
Legend rows: the hover-reveal drag handle and the hover-reveal ✕.
*/
    function didHandleLegendControl(target: Element, event: PointerEvent): boolean {
        // Legend row hover-reveal drag handle: reorders the curve's paint layer.
        const curveDragElement = target.closest<SVGElement>('[data-curve-drag]');
        if (curveDragElement !== null) {
            legendDrag.start(Number(curveDragElement.dataset.curveDrag), event);
            return true;
        }

        // Legend row hover-reveal ✕: removes that curve (mirrors the phase-row ✕).
        const curveRemove = target.closest<SVGElement>('[data-curve-remove]');
        if (curveRemove === null) {
            return false;
        }
        const index = Number(curveRemove.dataset.curveRemove);
        if (didRemoveCurve(dependencies.model(), index)) {
            context.selectedCurve = afterRemove(context.selectedCurve, index);
            if (context.selectedCurve === undefined) {
                context.selectedPoint = undefined;
            }
            dependencies.host.onCommit();
        }
        return true;
    }

    /**
Editable text: the legend swatch opens the colour picker, everything else the inline editor.
*/
    function didStartFieldEdit(target: Element, event: PointerEvent): boolean {
        const edit = target.closest<SVGElement>('[data-edit-field]');
        if (edit === null) {
            return false;
        }
        // The legend swatch is a color selector, not a text field.
        if (edit.dataset.editField === 'legend-block') {
            const swatch = target.closest<SVGElement>('[data-swatch-index]');
            if (swatch !== null) {
                event.preventDefault();
                dependencies.swatchPicker.open(Number(swatch.dataset.swatchIndex));
                return true;
            }
        }
        // Without preventDefault the browser's default focus handling blurs the freshly opened
        // editor, and its blur-commit closes it again in the same click.
        event.preventDefault();
        inlineEditor.start(edit);
        return true;
    }

    function commitIfChanged(didChange: boolean): void {
        if (didChange) {
            dependencies.host.onCommit();
        }
    }

    function addEventAndEditLabel(): void {
        const added = addEvent(dependencies.model());
        if (added === undefined) {
            return;
        }
        dependencies.host.onCommit();
        const index = dependencies.model().events.indexOf(added);
        const label = context.svg?.querySelector(
            `text[data-event-index="${CSS.escape(String(index))}"]`
        );
        if (label instanceof SVGElement) {
            inlineEditor.start(label);
        }
    }

    function addCurveAndEditLabel(): void {
        if (!didAddCurve(dependencies.model())) {
            return;
        }
        const index = dependencies.model().curves.length - 1;
        context.selectedCurve = index;
        context.selectedPoint = undefined;
        dependencies.host.onCommit();
        const block = context.svg?.querySelector(
            `.legend-block[data-curve-index="${CSS.escape(String(index))}"]`
        );
        if (block instanceof SVGElement) {
            inlineEditor.start(block);
        }
    }

    return { onPointerDown };
}
