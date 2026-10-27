/**
 * Pointer handling: turning a click or drag on the canvas into an edit.
 *
 * `routePointer` maps a target element (a handle, a curve band, a phase label, an event gate, a
 * legend swatch, a draggable legend row, an editable label) to an interaction, and each `start*` runs
 * one gesture through `startGesture`. Hit-testing happens here and nowhere else, which is why the
 * renderer's contract is data attributes rather than event callbacks.
 *
 * Moved out of `editor.ts`; the editor's mutable state arrives as `EditorContext` and its helpers as
 * `dependencies`.
 */

import { startGesture } from '@repo/ui';
import type { EditorHost } from '../editor';
import type { CurvePoint, GraphModel } from '../model';
import {
    addEvent,
    clampCoord,
    didAddCurve,
    didAddPhase,
    didInsertPoint,
    didRemoveCurve,
    didRemoveEvent,
    didRemovePhase,
    didReorderCurve,
    didReorderPhase,
    didSetEventX,
    didSetPoint,
    nearestBoundaryX,
    nearestPhaseX,
} from '../model';
import type { InlineEditor } from './editing';
import type { EditorContext } from './state';
import type { SwatchPicker } from './swatch-picker';
import { afterMove, afterRemove, itemAt } from './utility';

export interface PointerDependencies {
    readonly context: EditorContext;
    readonly host: EditorHost;
    model(): GraphModel;
    render(): void;
    buildOverlay(model: GraphModel): void;
    updateCurve(index: number): void;
    updateEvent(index: number): void;
    repositionHandles(): void;
    updateToolbar(): void;
    readonly inlineEditor: InlineEditor;
    readonly swatchPicker: SwatchPicker;
    readonly canvas: HTMLElement;
}

export interface PointerHandling {
    onPointerDown(event: PointerEvent): void;
}

export function createPointerHandling(dependencies: PointerDependencies): PointerHandling {
    const { context } = dependencies;

    function svgPointToModel(clientX: number, clientY: number): CurvePoint | undefined {
        if (context.svg === undefined || context.geom === undefined) {
            return undefined;
        }
        const rect = context.svg.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
            return undefined;
        }
        const ux = (clientX - rect.left) * (context.geom.width / rect.width);
        const uy = (clientY - rect.top) * (context.geom.height / rect.height);
        return context.geom.fromPx(ux, uy);
    }

    function onPointerDown(event: PointerEvent): void {
        if (dependencies.inlineEditor.hasActive()) {
            const eventTarget = event.target instanceof Element ? event.target : undefined;
            // Clicks inside the open editor (caret placement, text selection) must not commit it.
            if (eventTarget !== undefined && eventTarget.closest('.inline-editor') !== null) {
                return;
            }
            dependencies.inlineEditor.commitActive();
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
            didSelectCurve(target);
        if (!didConsume) {
            clearCurveSelection();
        }
    }

    /**
Drag handles, curve move handles, and the "+" that inserts a control point.
*/
    function didHandleShapeControl(target: Element, event: PointerEvent): boolean {
        const handle = target.closest<SVGElement>('[data-handle-index]');
        if (handle !== null) {
            startDrag(Number(handle.dataset.handleIndex), event);
            return true;
        }

        const moveHandle = target.closest<SVGElement>('[data-curve-move]');
        if (moveHandle !== null) {
            startMoveCurve(Number(moveHandle.dataset.curveMove), event);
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
        if (didInsertPoint(dependencies.model(), curveIndex, x, y)) {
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
            startPhaseInteraction(Number(phaseText.dataset.phaseIndex), phaseText, event);
            return true;
        }

        const eventText = target.closest<SVGElement>('text[data-event-index]');
        if (eventText !== null) {
            // Event labels are click-to-edit AND drag-to-reposition (snap to the nearest phase
            // boundary with Shift or the "Snap to phases" toggle).
            startEventInteraction(Number(eventText.dataset.eventIndex), eventText, event);
            return true;
        }

        return false;
    }

    /**
Legend rows: the hover-reveal drag handle and the hover-reveal ✕.
*/
    function didHandleLegendControl(target: Element, event: PointerEvent): boolean {
        // Legend row hover-reveal drag handle: reorders the curve's paint layer.
        const curveDrag = target.closest<SVGElement>('[data-curve-drag]');
        if (curveDrag !== null) {
            startLegendDrag(Number(curveDrag.dataset.curveDrag), event);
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
        dependencies.inlineEditor.start(edit);
        return true;
    }

    /**
The curve body itself: select it, repainting only when the selection really changes.
*/
    function didSelectCurve(target: Element): boolean {
        const curveHit = target.closest<SVGElement>('[data-curve-index]');
        if (curveHit === null) {
            return false;
        }
        const index = Number(curveHit.dataset.curveIndex);
        // Repaint only when the selection really changes. `render` replaces the whole SVG, and
        // doing that on a pointerdown that changes nothing detaches the clicked element mid-click
        // and costs a full layout pass for no visible difference.
        if (index !== context.selectedCurve || context.selectedPoint !== undefined) {
            context.selectedCurve = index;
            context.selectedPoint = undefined;
            dependencies.render();
        }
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
            dependencies.inlineEditor.start(label);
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
            dependencies.inlineEditor.start(block);
        }
    }

    /**
Empty canvas: drop the selection.
*/
    function clearCurveSelection(): void {
        if (context.selectedCurve === undefined) {
            return;
        }
        context.selectedCurve = undefined;
        context.selectedPoint = undefined;
        dependencies.render();
    }

    function startDrag(handleIndex: number, event: PointerEvent): void {
        if (context.selectedCurve === undefined || context.geom === undefined) {
            return;
        }
        const point = itemAt(context.handlePoints, handleIndex);
        if (point === undefined) {
            return;
        }
        context.selectedPoint = point;
        const curveIndex = context.selectedCurve;

        startGesture(event, {
            onMove: (state) => {
                const mapped = svgPointToModel(state.event.clientX, state.event.clientY);
                if (mapped === undefined) {
                    return;
                }
                const x =
                    context.isSnapEnabled || state.event.shiftKey
                        ? nearestPhaseX(mapped.x, dependencies.model().phases.length)
                        : mapped.x;
                didSetPoint(
                    dependencies.model(),
                    curveIndex,
                    point,
                    clampCoord(x),
                    clampCoord(mapped.y)
                );
                dependencies.updateCurve(curveIndex);
                dependencies.repositionHandles();
                dependencies.host.onLive();
            },
            onEnd: () => {
                dependencies.host.onCommit();
            },
        });
        event.preventDefault();
    }

    /**
Drag the selected curve's top line to translate the whole curve horizontally (rigid).
*/
    function startMoveCurve(curveIndex: number, event: PointerEvent): void {
        const curve = itemAt(dependencies.model().curves, curveIndex);
        if (curve === undefined) {
            return;
        }
        const start = svgPointToModel(event.clientX, event.clientY);
        if (start === undefined) {
            return;
        }
        const snapshot = curve.points.map((point) => ({ point, x0: point.x }));
        const minX = Math.min(...snapshot.map((s) => s.x0));
        const maxX = Math.max(...snapshot.map((s) => s.x0));

        startGesture(event, {
            onMove: (state) => {
                const mapped = svgPointToModel(state.event.clientX, state.event.clientY);
                if (mapped === undefined) {
                    return;
                }
                const dx = Math.max(-minX, Math.min(100 - maxX, mapped.x - start.x));
                for (const s of snapshot) {
                    s.point.x = clampCoord(s.x0 + dx);
                }
                curve.points.sort((a, b) => a.x - b.x);
                dependencies.updateCurve(curveIndex);
                dependencies.repositionHandles();
                dependencies.host.onLive();
            },
            onEnd: () => {
                dependencies.host.onCommit();
            },
        });
        event.preventDefault();
    }

    /**
     * Click-vs-drag on a phase label: releasing without dragging opens the inline text editor;
     * dragging follows the pointer and, on release, reorders the phase to the nearest tick. The
     * ✕ revealed on hover (see render.ts) is the single way to remove a phase.
     */
    function startPhaseInteraction(index: number, element: SVGElement, event: PointerEvent): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const g = context.geom;
        const currentSvg = context.svg;

        const toSvg = (clientX: number, clientY: number): { x: number; y: number } => {
            const rect = currentSvg.getBoundingClientRect();
            return {
                x: (clientX - rect.left) * (g.width / rect.width),
                y: (clientY - rect.top) * (g.height / rect.height),
            };
        };

        startGesture(event, {
            threshold: 6,
            onMove: (state) => {
                const p = toSvg(state.event.clientX, state.event.clientY);
                const x = Math.min(g.plotX1, Math.max(g.plotX0, p.x));
                element.setAttribute('x', String(x));
            },
            onEnd: (state) => {
                // Releasing without dragging edits the label text.
                if (!state.hasMoved) {
                    dependencies.inlineEditor.start(element);
                    return;
                }
                // Reorder to the phase tick nearest the release point.
                const p = toSvg(state.event.clientX, state.event.clientY);
                let targetIndex = index;
                let best = Infinity;
                for (const [index_, tickX] of g.phaseXs.entries()) {
                    const distance = Math.abs(tickX - p.x);
                    if (!(distance < best)) {
                        continue;
                    }

                    best = distance;
                    targetIndex = index_;
                }
                if (didReorderPhase(dependencies.model(), index, targetIndex)) {
                    dependencies.host.onCommit();
                } else {
                    dependencies.render();
                }
            },
        });
        // Without preventDefault the browser's default focus handling blurs the inline editor
        // a plain click opens (same fix as the other edit fields).
        event.preventDefault();
    }

    /**
     * Click-vs-drag on an event label: releasing without dragging opens the inline text editor;
     * dragging moves the event along the timeline (snapping to the nearest phase BOUNDARY while
     * Shift is held or "Snap to phases" is on) and commits on release. The ✕ revealed on hover
     * (see render.ts) is the single way to remove an event.
     */
    function startEventInteraction(index: number, element: SVGElement, event: PointerEvent): void {
        const target = itemAt(dependencies.model().events, index);
        if (target === undefined) {
            return;
        }

        startGesture(event, {
            threshold: 6,
            onMove: (state) => {
                if (!state.hasMoved) {
                    return;
                }
                const mapped = svgPointToModel(state.event.clientX, state.event.clientY);
                if (mapped === undefined) {
                    return;
                }
                const x =
                    context.isSnapEnabled || state.event.shiftKey
                        ? nearestBoundaryX(mapped.x, dependencies.model().phases.length)
                        : mapped.x;
                target.x = clampCoord(x);
                dependencies.updateEvent(index);
                dependencies.host.onLive();
            },
            onEnd: (state) => {
                // Releasing without dragging edits the label + note.
                if (!state.hasMoved) {
                    dependencies.inlineEditor.start(element);
                    return;
                }
                // Commit the final position (re-sorts the event list).
                didSetEventX(dependencies.model(), target, target.x);
                dependencies.host.onCommit();
            },
        });
        // Without preventDefault the browser's default focus handling blurs the inline editor
        // a plain click opens (same fix as the other edit fields).
        event.preventDefault();
    }

    function startLegendDrag(curveIndex: number, event: PointerEvent): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const currentSvg = context.svg;
        const blocks = [...currentSvg.querySelectorAll<SVGGElement>('.legend-block')];
        // Display slot of the dragged curve (blocks are rendered front-most first).
        const index = blocks.findIndex((b) => Number(b.dataset.curveIndex) === curveIndex);
        const dragged = itemAt(blocks, index);
        if (dragged === undefined) {
            return;
        }
        // Only the row being dragged keeps its hover affordances; others stop reacting mid-drag.
        currentSvg.classList.add('legend-dragging');

        // SVG renders 1:1 inside the canvas, so layout units equal CSS pixels here.
        const tops = context.geom.legendRows.map((row) => row.top);
        // Preview shift for neighbours equals the dragged row's own slot size.
        const shiftPx = Math.max(1, context.geom.legendRows[index].height);

        const startY = event.clientY;
        let currentTarget = index;

        // Cumulative pointer distance against each crossed boundary of the original stack: to land
        // k slots away the dragged row must travel the summed pitch between those slots.
        const targetFor = (clientY: number): number => {
            const dy = clientY - startY;
            let t = index;
            if (dy > 0) {
                while (t < tops.length - 1 && dy >= tops[t + 1] - tops[index]) {
                    t += 1;
                }
            } else if (dy < 0) {
                while (t > 0 && -dy >= tops[index] - tops[t - 1]) {
                    t -= 1;
                }
            }
            return t;
        };

        // Shift the untouched rows out of the dragged row's slot while the pointer is over it.
        const applyPreview = (targetIndex: number): void => {
            if (targetIndex === currentTarget) {
                return;
            }
            currentTarget = targetIndex;
            for (const [index_, block] of blocks.entries()) {
                if (index_ === index) {
                    continue;
                }
                let shift = 0;
                if (index < targetIndex && index_ > index && index_ <= targetIndex) {
                    shift = -1;
                }
                if (index > targetIndex && index_ >= targetIndex && index_ < index) {
                    shift = 1;
                }
                block.style.transform =
                    shift === 0 ? '' : `translateY(${String(shift * shiftPx)}px)`;
            }
        };

        const resetPreview = (): void => {
            dragged.style.transform = '';
            dragged.classList.remove('dragging');
            for (const block of blocks) {
                if (block !== dragged) {
                    block.style.transform = '';
                }
            }
            currentSvg.classList.remove('legend-dragging');
        };

        startGesture(event, {
            threshold: 4,
            onMove: (state) => {
                dragged.style.transform = `translateY(${String(state.dy)}px)`;
                dragged.classList.add('dragging');
                applyPreview(targetFor(state.event.clientY));
            },
            onEnd: (state) => {
                resetPreview();
                if (!state.hasMoved) {
                    return;
                }
                const targetSlot = targetFor(state.event.clientY);
                if (targetSlot === index) {
                    return;
                }
                // Display slots run front-to-back; the model array runs back-to-front, so moving a
                // curve to display slot `targetSlot` is an insert-before in reversed coordinates.
                const n = blocks.length;
                const from = n - 1 - index;
                const to = n - 1 - targetSlot;
                if (!didReorderCurve(dependencies.model(), from, to)) {
                    return;
                }

                // Keep selection glued to the same curve after the splice.
                context.selectedCurve = afterMove(context.selectedCurve, from, to);
                dependencies.host.onCommit();
            },
        });
        event.preventDefault();
    }

    return { onPointerDown };
}
