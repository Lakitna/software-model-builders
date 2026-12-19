/**
 * Pointer handling: turning a click or drag on the canvas into an edit.
 *
 * The `hit*` tests resolve a target element (a handle, a curve band, a phase label, an event gate, a
 * legend swatch, a draggable legend row, an editable label) and `pressCandidate` pairs each with its
 * `handle*` action, in priority order, for the canvas-pointer kit. Hit-testing happens here and
 * nowhere else, which is why the renderer's contract is data attributes rather than event callbacks;
 * the drag mechanics live in `editor/domain/` (`curve-drag`, `axis-drag`, `legend-drag`) and the
 * selected-curve commands in `editor/selection`.
 */

import { type EditorHandlers, type PointerCandidate, createCanvasPointer } from '@repo/ui';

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
    readonly canvas: HTMLElement;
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
    attach(): void;
}

type ShapeControlHit =
    | { readonly kind: 'handle'; readonly element: SVGElement }
    | { readonly kind: 'curve-move'; readonly element: SVGElement }
    | { readonly kind: 'insert'; readonly element: SVGElement };

type ModelControlHit =
    | { readonly kind: 'phase-remove' | 'event-remove'; readonly element: SVGElement }
    | { readonly kind: 'phase-add' | 'event-add' | 'curve-add' };

type LabelInteractionHit =
    | { readonly kind: 'phase'; readonly element: SVGElement }
    | { readonly kind: 'event'; readonly element: SVGElement };

type LegendControlHit =
    | { readonly kind: 'drag'; readonly element: SVGElement }
    | { readonly kind: 'remove'; readonly element: SVGElement };

function hitShapeControl(target: Element): ShapeControlHit | undefined {
    const handle = target.closest<SVGElement>('[data-handle-index]');
    if (handle !== null) {
        return { kind: 'handle', element: handle };
    }
    const move = target.closest<SVGElement>('[data-curve-move]');
    if (move !== null) {
        return { kind: 'curve-move', element: move };
    }
    const insert = target.closest<SVGElement>('[data-insert-x]');
    return insert === null ? undefined : { kind: 'insert', element: insert };
}

function hitModelControl(target: Element): ModelControlHit | undefined {
    const phaseRemove = target.closest<SVGElement>('[data-phase-remove]');
    if (phaseRemove !== null) {
        return { kind: 'phase-remove', element: phaseRemove };
    }
    if (target.closest('[data-phase-add]') !== null) {
        return { kind: 'phase-add' };
    }
    const eventRemove = target.closest<SVGElement>('[data-event-remove]');
    if (eventRemove !== null) {
        return { kind: 'event-remove', element: eventRemove };
    }
    if (target.closest('[data-event-add]') !== null) {
        return { kind: 'event-add' };
    }
    return target.closest('[data-curve-add]') === null ? undefined : { kind: 'curve-add' };
}

function hitLabelInteraction(target: Element): LabelInteractionHit | undefined {
    const phaseText = target.closest<SVGElement>('text[data-phase-index]');
    if (phaseText !== null) {
        return { kind: 'phase', element: phaseText };
    }
    const eventText = target.closest<SVGElement>('text[data-event-index]');
    return eventText === null ? undefined : { kind: 'event', element: eventText };
}

function hitLegendControl(target: Element): LegendControlHit | undefined {
    const drag = target.closest<SVGElement>('[data-curve-drag]');
    if (drag !== null) {
        return { kind: 'drag', element: drag };
    }
    const remove = target.closest<SVGElement>('[data-curve-remove]');
    return remove === null ? undefined : { kind: 'remove', element: remove };
}

function hitFieldEdit(target: Element): SVGElement | undefined {
    return target.closest<SVGElement>('[data-edit-field]') ?? undefined;
}

function hitCurve(target: Element): SVGElement | undefined {
    return target.closest<SVGElement>('[data-curve-index]') ?? undefined;
}

/**
Build a press candidate from one hit test and its action, so the selector list is owned only by
`hit` and the candidate's `match` and `consume` can never disagree.
*/
function pressCandidate<Hit>(
    hit: (target: Element) => Hit | undefined,
    action: (matched: Hit, target: Element, event: PointerEvent) => void
): PointerCandidate {
    return {
        match: (target) => hit(target) !== undefined,
        consume: (target, event) => {
            const matched = hit(target);
            if (matched !== undefined) {
                action(matched, target, event);
            }
        },
    };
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

    /**
    The press candidates, in priority order: each delegates to the graph's hit handler and
    consumes the press when it matched; nothing left over is the empty canvas. Hit tests stay
    here; the kit owns only the press-dispatch skeleton.
    */
    const candidates: readonly PointerCandidate[] = [
        pressCandidate(hitShapeControl, (hit, _target, event) => {
            handleShapeControl(hit, event);
        }),
        pressCandidate(hitModelControl, (hit) => {
            handleModelControl(hit);
        }),
        pressCandidate(hitLabelInteraction, (hit, _target, event) => {
            handleLabelInteraction(hit, event);
        }),
        pressCandidate(hitLegendControl, (hit, _target, event) => {
            handleLegendControl(hit, event);
        }),
        pressCandidate(hitFieldEdit, (edit, target, event) => {
            startFieldEdit(edit, target, event);
        }),
        pressCandidate(hitCurve, (curve) => {
            selection.selectCurve(curve);
        }),
    ];

    const pointer = createCanvasPointer({
        canvas: dependencies.canvas,
        editor: inlineEditor,
        candidates,
        resolveTarget: (event, isCommitted) => {
            if (!isCommitted) {
                return event.target instanceof Element ? event.target : undefined;
            }
            // The commit rebuilt the canvas, so re-resolve the element now under the pointer.
            return document.elementFromPoint(event.clientX, event.clientY) ?? undefined;
        },
        onUnhandled: () => {
            selection.clear();
        },
    });

    /**
Drag handles, curve move handles, and the "+" that inserts a control point.
*/
    function handleShapeControl(hit: ShapeControlHit, event: PointerEvent): void {
        if (hit.kind === 'handle') {
            curveDrag.startPointDrag(Number(hit.element.dataset.handleIndex), event);
            return;
        }
        if (hit.kind === 'curve-move') {
            curveDrag.startMoveCurve(Number(hit.element.dataset.curveMove), event);
            return;
        }
        const insert = hit.element;
        const curveIndex = Number(insert.dataset.curveIndex);
        const x = Number(insert.dataset.insertX);
        const yAttribute = insert.dataset.insertY;
        const y = yAttribute === undefined ? undefined : Number(yAttribute);
        if (!didInsertPoint(dependencies.model(), curveIndex, { x, y })) {
            return;
        }
        context.selectedCurve = curveIndex;
        context.selectedPoint = undefined;
        dependencies.host.onCommit();
    }

    /**
Add/remove phases, events and curves: model edits that also commit to history.
*/
    function handleModelControl(hit: ModelControlHit): void {
        if (hit.kind === 'phase-remove') {
            commitIfChanged(
                didRemovePhase(dependencies.model(), Number(hit.element.dataset.phaseRemove))
            );
            return;
        }
        if (hit.kind === 'phase-add') {
            commitIfChanged(didAddPhase(dependencies.model()));
            return;
        }
        if (hit.kind === 'event-remove') {
            commitIfChanged(
                didRemoveEvent(dependencies.model(), Number(hit.element.dataset.eventRemove))
            );
            return;
        }
        // "+" at the end of the event band: append an event and open its label for typing so the
        // new event is named right where it was added (mirrors "+ Add curve").
        if (hit.kind === 'event-add') {
            addEventAndEditLabel();
            return;
        }
        // Legend "+ Add curve" row: append a curve, select it, and open its label for typing so
        // the new curve is named right where it was clicked.
        addCurveAndEditLabel();
    }

    /**
Phase and event label text: click to edit, drag to reorder or delete.
*/
    function handleLabelInteraction(hit: LabelInteractionHit, event: PointerEvent): void {
        if (hit.kind === 'phase') {
            // Phase labels carry three interactions on one element: a plain click edits the text,
            // a horizontal drag reorders the phase, and a drag below the label row deletes it.
            axisDrag.startPhaseInteraction(
                Number(hit.element.dataset.phaseIndex),
                hit.element,
                event
            );
            return;
        }
        // Event labels are click-to-edit AND drag-to-reposition (snap to the nearest phase
        // boundary with Shift or the "Snap to phases" toggle).
        axisDrag.startEventInteraction(Number(hit.element.dataset.eventIndex), hit.element, event);
    }

    /**
Legend rows: the hover-reveal drag handle and the hover-reveal ✕.
*/
    function handleLegendControl(hit: LegendControlHit, event: PointerEvent): void {
        if (hit.kind === 'drag') {
            // Legend row hover-reveal drag handle: reorders the curve's paint layer.
            legendDrag.start(Number(hit.element.dataset.curveDrag), event);
            return;
        }
        // Legend row hover-reveal ✕: removes that curve (mirrors the phase-row ✕).
        const index = Number(hit.element.dataset.curveRemove);
        if (!didRemoveCurve(dependencies.model(), index)) {
            return;
        }
        context.selectedCurve = afterRemove(context.selectedCurve, index);
        if (context.selectedCurve === undefined) {
            context.selectedPoint = undefined;
        }
        dependencies.host.onCommit();
    }

    /**
Editable text: the legend swatch opens the colour picker, everything else the inline editor.
*/
    function startFieldEdit(edit: SVGElement, target: Element, event: PointerEvent): void {
        // The legend swatch is a color selector, not a text field.
        if (edit.dataset.editField === 'legend-block') {
            const swatch = target.closest<SVGElement>('[data-swatch-index]');
            if (swatch !== null) {
                event.preventDefault();
                dependencies.swatchPicker.open(Number(swatch.dataset.swatchIndex));
                return;
            }
        }
        // Without preventDefault the browser's default focus handling blurs the freshly opened
        // editor, and its blur-commit closes it again in the same click.
        event.preventDefault();
        inlineEditor.start(edit);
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
        const label =
            context.svg === undefined
                ? undefined
                : context.svg.querySelector(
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
        const block =
            context.svg === undefined
                ? undefined
                : context.svg.querySelector(
                      `.legend-block[data-curve-index="${CSS.escape(String(index))}"]`
                  );
        if (block instanceof SVGElement) {
            inlineEditor.start(block);
        }
    }

    return pointer;
}
