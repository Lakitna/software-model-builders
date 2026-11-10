/**
 * Curve drag mechanics: dragging a control point, and translating a whole curve horizontally.
 *
 * Moved out of `editor/pointer.ts`, which keeps the hit tests: this module is handed an index that a
 * hit test already resolved, and runs the gesture through the shared `startGesture`.
 */

import { startGesture } from '@repo/ui';
import type { EditorHost } from '../../editor';
import { type GraphModel, clampCoord, didSetPoint, nearestPhaseX } from '../../model';
import type { EditorContext } from '../state';
import { itemAt } from '../utility';
import { svgPointToModel } from './coords';

export interface CurveDragDependencies {
    readonly context: EditorContext;
    readonly host: EditorHost;
    model(): GraphModel;
    updateCurve(index: number): void;
    repositionHandles(): void;
}

export interface CurveDrag {
    startPointDrag(handleIndex: number, event: PointerEvent): void;
    startMoveCurve(curveIndex: number, event: PointerEvent): void;
}

export function createCurveDrag(dependencies: CurveDragDependencies): CurveDrag {
    const { context } = dependencies;

    function startPointDrag(handleIndex: number, event: PointerEvent): void {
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
                const mapped = svgPointToModel(context, state.event.clientX, state.event.clientY);
                if (mapped === undefined) {
                    return;
                }
                const x =
                    context.isSnapEnabled || state.event.shiftKey
                        ? nearestPhaseX(mapped.x, dependencies.model().phases.length)
                        : mapped.x;
                didSetPoint(dependencies.model(), curveIndex, {
                    point,
                    x: clampCoord(x),
                    y: clampCoord(mapped.y),
                });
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
        const start = svgPointToModel(context, event.clientX, event.clientY);
        if (start === undefined) {
            return;
        }
        const snapshot = curve.points.map((point) => ({ point, x0: point.x }));
        const minX = Math.min(...snapshot.map((s) => s.x0));
        const maxX = Math.max(...snapshot.map((s) => s.x0));

        startGesture(event, {
            onMove: (state) => {
                const mapped = svgPointToModel(context, state.event.clientX, state.event.clientY);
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

    return { startPointDrag, startMoveCurve };
}
