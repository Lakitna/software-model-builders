/**
 * The mindsets drag lifecycle: what a pointer movement and release do to the marker a press picked
 * up.
 *
 * `pointer.ts` routes the press and records `state.drag`; this module follows it. The state object is
 * the same one every editor module receives, so the split adds no second container.
 */

import { isDarkMode } from '@repo/theme';

import { clampMarkerAt } from '../render/marker-layout';
import { placementPointOf, selectedArrowAffordance, toModelOf } from './geometry';
import type { PointerDependencies } from './pointer';
import { isArmedTipFor, sheetOf, style } from './state';

/**
The slice of the pointer's dependencies the drag lifecycle reads. `Pick` rather than a second
declaration, so the two cannot drift.
*/
export type DragDependencies = Pick<
    PointerDependencies,
    'state' | 'canvas' | 'model' | 'render' | 'onCommit' | 'syncDraft' | 'inlineEditor'
>;

export function createDrag(dependencies: DragDependencies): {
    move(event: PointerEvent): void;
    up(event: PointerEvent): void;
} {
    const { state, canvas } = dependencies;

    function onPointerMove(event: PointerEvent): void {
        const gesture = state.drag;
        if (gesture === undefined) {
            // A selected marker's arrow affordances are `pointer-events: none` and hit-tested
            // geometrically, so the container carries their hover cursor; it is inherited by the
            // `<svg>`, which is what the pointer is actually over.
            const affordance = selectedArrowAffordance(state, dependencies.model(), event);
            const cursor = affordance === undefined ? '' : 'pointer';
            if (canvas.style.cursor !== cursor) {
                canvas.style.cursor = cursor;
            }
            return;
        }
        if (
            !gesture.moved &&
            Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 3
        ) {
            return;
        }
        gesture.moved = true;
        if (gesture.mode === 'body') {
            // A body drag is a marker moving, so it keeps the press point the way placement does;
            // only a leader end means a point on the plane, below.
            const point = placementPointOf(state, dependencies.model(), event);
            if (point === undefined) {
                return;
            }
            const current = dependencies.model();
            const index = current.markers.findIndex((marker) => marker.id === gesture.marker.id);
            if (index !== -1) {
                const layout = sheetOf(current);
                gesture.marker.at = clampMarkerAt(point, gesture.marker, {
                    model: current,
                    style: style(),
                    isDark: isDarkMode(),
                    plot: layout.plot,
                    bounds: layout,
                    index,
                });
            }
        } else {
            const point = toModelOf(state, dependencies.model(), event);
            if (point === undefined) {
                return;
            }
            gesture.marker.target = point;
        }
        dependencies.render();
    }

    function onPointerUp(event: PointerEvent): void {
        const gesture = state.drag;
        if (gesture === undefined) {
            return;
        }
        state.drag = undefined;
        if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
        if (gesture.moved) {
            dependencies.onCommit();
            return;
        }
        if (gesture.fromArrowControl) {
            // A press that never moved arms the two-press placement; it never opens the field.
            state.armedLeader = gesture.marker.id;
            dependencies.syncDraft();
            dependencies.render();
            return;
        }
        // Only an already-selected marker types on a press that did not move, and the second press
        // of the armed pair belongs to that gesture instead (`REQ-app-tam-10`); its entry stays for
        // `onDoubleClick` to swallow the placement.
        if (!gesture.wasSelected || isArmedTipFor(state, gesture.marker.id, event.timeStamp)) {
            return;
        }
        // A press that did not move on an already-selected marker is a click: type on it.
        const group = canvas.querySelector(`[data-marker-text="${CSS.escape(gesture.marker.id)}"]`);
        if (group instanceof SVGElement) {
            dependencies.inlineEditor.start(group);
        }
    }

    return { move: onPointerMove, up: onPointerUp };
}
