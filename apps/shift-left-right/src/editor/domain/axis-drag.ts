/**
 * Axis drag mechanics: the click-vs-drag on a phase label (edit text / reorder phase) and on an event
 * label (edit text / move event along the timeline).
 *
 * Moved out of `editor/pointer.ts`, which keeps the hit tests: this module is handed the index and
 * element a hit test already resolved.
 */

import { startGesture } from '@repo/ui';
import type { EditorHost } from '../../editor';
import {
    type GraphModel,
    clampCoord,
    didRemovePhase,
    didReorderPhase,
    didSetEventX,
    nearestBoundaryX,
} from '../../model';
import type { InlineEditor } from '../editing';
import type { EditorContext } from '../state';
import { itemAt } from '../utility';
import { svgPointToModel } from './coords';

export interface AxisDragDependencies {
    readonly context: EditorContext;
    readonly host: EditorHost;
    readonly inlineEditor: InlineEditor;
    model(): GraphModel;
    render(): void;
    updateEvent(index: number): void;
}

export interface AxisDrag {
    startPhaseInteraction(index: number, element: SVGElement, event: PointerEvent): void;
    startEventInteraction(index: number, element: SVGElement, event: PointerEvent): void;
}

export function createAxisDrag(dependencies: AxisDragDependencies): AxisDrag {
    const { context } = dependencies;

    /**
     * Click-vs-drag on a phase label: releasing without dragging opens the inline text editor;
     * dragging follows the pointer and, on release, reorders the phase to the nearest tick when it
     * stays in the label row. A release below the row removes the phase; the ✕ revealed on hover
     * (see `src/render/`) is the second way to remove one.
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
                const p = toSvg(state.event.clientX, state.event.clientY);
                // A release below the label row is the out-of-row gesture: it removes the phase.
                if (p.y > g.phaseBottom && didRemovePhase(dependencies.model(), index)) {
                    dependencies.host.onCommit();
                    return;
                }
                // Otherwise reorder to the phase tick nearest the release point.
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
     * (see `src/render/`) is the single way to remove an event.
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
                const mapped = svgPointToModel(context, state.event.clientX, state.event.clientY);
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

    return { startPhaseInteraction, startEventInteraction };
}
