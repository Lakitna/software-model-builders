/**
 * The mindsets pointer handling: placing markers, selecting a marker or region, and dragging a marker
 * or its leader.
 *
 * Hit-testing lives here (`markerUnder`, region lookup by point); the geometry helpers come from
 * `editor/state.ts` and the colour/draft bookkeeping from `editor/selection.ts`.
 */

import { isDarkMode } from '@repo/theme';

import { MAX_MARKERS, mindsetAt, nextMarkerId, type Marker, type MindsetsModel } from '../model';
import { clampMarkerAt } from '../render/marker-layout';
import type { InlineEditor } from './editing';
import {
    arrowControlDrag,
    markerUnder,
    placementPointOf,
    selectedArrowAffordance,
    sheetOf,
    style,
    toModelOf,
    type MindsetsState,
} from './state';

export interface PointerDependencies {
    readonly state: MindsetsState;
    readonly canvas: HTMLElement;
    model(): MindsetsModel;
    render(): void;
    select(next: { marker?: string; region?: string }): void;
    syncDraft(): void;
    onCommit(): void;
    syncToolbar(): void;
    warn(message: string): void;
    readonly inlineEditor: InlineEditor;
}

export interface PointerHandling {
    attach(): void;
}

/**
The window in which a second press on the same marker counts as a double-click. Measured from
`event.timeStamp` (monotonic, unaffected by clock changes).
*/
const DOUBLE_PRESS_MS = 400;

/**
What a press lands on. Committing an open editor replaces the canvas, so the pressed node can be
gone by the time a branch reads it: the pointer is asked again, as the pyramid and graph builders do.
*/
function pressTargetOf(event: PointerEvent): Element | undefined {
    const underPointer = document.elementFromPoint(event.clientX, event.clientY);
    if (underPointer !== null) {
        return underPointer;
    }
    return event.target instanceof Element ? event.target : undefined;
}

export function createPointer(dependencies: PointerDependencies): PointerHandling {
    const { state, canvas } = dependencies;

    function placeMarker(point: { x: number; y: number }): void {
        const current = dependencies.model();
        if (current.markers.length >= MAX_MARKERS) {
            dependencies.warn(`A model holds at most ${String(MAX_MARKERS)} markers.`);
            state.isArmed = false;
            dependencies.syncToolbar();
            return;
        }
        const marker: Marker = {
            id: nextMarkerId(current.markers),
            text: '',
            at: point,
            target: undefined,
        };
        current.markers.push(marker);
        state.isArmed = false;
        state.pendingNewMarker = marker.id;
        dependencies.select({ marker: marker.id });
        dependencies.onCommit();
        const group = canvas.querySelector(`[data-marker-text="${CSS.escape(marker.id)}"]`);
        if (group instanceof SVGElement) {
            dependencies.inlineEditor.start(group);
        }
    }

    /**
    Commit the open inline editor before this press repaints, and say whether the press belongs to
    the editor itself.

    One editor at a time: a repaint while its input is open removes the input, and the commit that
    removal fires then repaints from within a repaint — leaving `state.svg` naming an element that is
    no longer on the sheet, so every later press would map through a stale matrix. (`inline-text.ts`
    asks callers to commit before anything rebuilds the canvas.)
    */
    function didDeferToEditor(event: PointerEvent): boolean {
        if (!dependencies.inlineEditor.hasActive()) {
            return false;
        }
        if (event.target instanceof Element && event.target.closest('.inline-editor') !== null) {
            // A press inside the open editor places the caret; that is the browser's business.
            return true;
        }
        dependencies.inlineEditor.commitActive();
        return false;
    }

    /**
    Only the free-standing text fields edit on the first press; a region's name belongs to a thing
    you can select, so it follows the marker rule below.
    */
    function didStartTextField(target: Element | undefined): boolean {
        if (target === undefined || state.isArmed) {
            return false;
        }
        const field = target.closest<SVGElement>('[data-edit-field]');
        const fieldName = field?.dataset.editField;
        if (field === null || (fieldName !== 'title' && fieldName !== 'descriptor')) {
            return false;
        }
        dependencies.inlineEditor.start(field);
        return true;
    }

    /**
    Resolve a press that an armed control owns: an armed placement puts a marker at the press, and an
    armed arrow sets that marker's tip — both take `placementPointOf`, not the plot-clamped
    `toModelOf`. Returns whether the press was consumed.
    */
    function didConsumeArmedPress(event: PointerEvent): boolean {
        if (state.isArmed) {
            const point = placementPointOf(state, dependencies.model(), event);
            if (point !== undefined) {
                placeMarker(point);
            }
            return true;
        }
        if (state.armedLeader !== undefined) {
            const point = placementPointOf(state, dependencies.model(), event);
            const current = dependencies.model();
            const marker = current.markers.find((entry) => entry.id === state.armedLeader);
            // The marker may be gone (deleted while armed); commit only when a tip was written, so
            // the history does not record a press that changed nothing.
            state.armedLeader = undefined;
            if (point !== undefined && marker !== undefined) {
                marker.target = point;
                dependencies.onCommit();
            }
            return true;
        }
        return false;
    }

    /**
    A region label sits on its own region, so pressing it selects that region — the same rule as a
    marker: the first press selects, a press on the selected one types on it. Returns whether the
    press was consumed.
    */
    function didPressRegionLabel(target: Element | undefined): boolean {
        const pressedLabel =
            target === undefined ? undefined : target.closest('[data-region-label]');
        const labelId =
            pressedLabel instanceof SVGElement ? pressedLabel.dataset.regionLabel : undefined;
        const labelRegion =
            labelId === undefined
                ? undefined
                : dependencies.model().regions.find((entry) => entry.id === labelId);
        if (labelRegion === undefined) {
            return false;
        }
        if (state.selected.region !== labelRegion.id) {
            dependencies.select({ region: labelRegion.id });
            return true;
        }
        const text = canvas.querySelector(
            `[data-edit-field="region-label"][data-region-id="${CSS.escape(labelRegion.id)}"]`
        );
        if (text instanceof SVGElement) {
            dependencies.inlineEditor.start(text);
        }
        return true;
    }

    function onPointerDown(event: PointerEvent): void {
        // A press owns the gesture: the hover cursor is recomputed after it, not during.
        canvas.style.cursor = '';
        // A press that is not the primary button, and a press that only defers to the open editor,
        // both end the gesture here.
        if (event.button !== 0 || didDeferToEditor(event)) {
            return;
        }
        const target = pressTargetOf(event);
        if (didStartTextField(target)) {
            return;
        }
        if (state.isArmed) {
            didConsumeArmedPress(event);
            return;
        }
        const hit = markerUnder(state, dependencies.model(), event);
        if (hit?.mode === 'arrow-arm') {
            // A drag handle: a press starts a leader drag, and a no-move release arms the two-press
            // placement (`onPointerUp`); the armed-placement branch above runs first. This stays
            // above the `armedLeader` consume and the double-click check (a quick pair reads as one).
            dependencies.select({ marker: hit.marker.id });
            state.drag = arrowControlDrag(hit.marker, event);
            canvas.setPointerCapture(event.pointerId);
            dependencies.syncDraft();
            dependencies.render();
            return;
        }
        if (didConsumeArmedPress(event)) {
            return;
        }
        if (hit !== undefined) {
            const last = state.lastMarkerPress;
            if (
                hit.mode === 'body' &&
                last?.id === hit.marker.id &&
                event.timeStamp - last.time <= DOUBLE_PRESS_MS
            ) {
                // The second press of a pair opens the editor in one gesture, whether or not the
                // marker was selected. Do not start a drag: a quick double-click must not nudge it.
                // Only a press on the plate's body is a double-click: a press on the border band (or
                // the leader tip's grip) stays the gesture it was, so a drag inside the window still
                // pulls or moves a leader (`REQ-app-tam-10`).
                state.drag = undefined;
                const element = canvas.querySelector(
                    `[data-marker-text="${CSS.escape(hit.marker.id)}"]`
                );
                if (element instanceof SVGElement) {
                    dependencies.inlineEditor.start(element);
                }
                return;
            }
            state.lastMarkerPress = { id: hit.marker.id, time: event.timeStamp };
            const wasSelected = state.selected.marker === hit.marker.id;
            // No armed arrow can be live: `didConsumeArmedPress` above already ran for this press.
            state.selected = { marker: hit.marker.id };
            dependencies.syncDraft();
            state.drag = {
                marker: hit.marker,
                mode: hit.mode,
                startX: event.clientX,
                startY: event.clientY,
                wasSelected,
                fromArrowControl: false,
                moved: false,
            };
            canvas.setPointerCapture(event.pointerId);
            // Re-rendering a marker that is already selected would destroy the node under the
            // pointer — and with it the click the inline editor needs to open.
            if (!wasSelected) {
                dependencies.render();
            }
            return;
        }
        if (didPressRegionLabel(target)) {
            return;
        }
        const point = toModelOf(state, dependencies.model(), event);
        const region =
            point === undefined ? undefined : mindsetAt(dependencies.model().regions, point);
        if (region !== undefined) {
            dependencies.select({ region: region.id });
            return;
        }
        dependencies.select({});
    }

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
        if (!gesture.wasSelected) {
            return;
        }
        // A press that did not move on an already-selected marker is a click: type on it.
        const group = canvas.querySelector(`[data-marker-text="${CSS.escape(gesture.marker.id)}"]`);
        if (group instanceof SVGElement) {
            dependencies.inlineEditor.start(group);
        }
    }

    function onDoubleClick(event: MouseEvent): void {
        const group =
            event.target instanceof Element
                ? event.target.closest('[data-marker-text]')
                : undefined;
        if (group instanceof SVGElement) {
            dependencies.inlineEditor.start(group);
        }
        // The press that opened the editor owns the gesture: a double-click on a marker (or any
        // editable text) types on it, and the editor's input then sits over the plane, so it must
        // not also place a marker (`REQ-app-tam-21`). The armed control places on the first press,
        // and a drag that ends in a double-click must not add a marker; both already own their
        // gesture too.
        if (dependencies.inlineEditor.hasActive() || state.isArmed || state.drag !== undefined) {
            return;
        }
        // A region name and an editable field already select or type on the press; one gesture does
        // one thing (`REQ-app-tam-21`).
        if (
            event.target instanceof Element &&
            event.target.closest('[data-region-label], [data-edit-field], [data-marker-text]')
        ) {
            return;
        }
        // Otherwise a double-click on the plane places a marker at the pointer, the same result the
        // armed toolbar control produces.
        const point = placementPointOf(state, dependencies.model(), event);
        if (point !== undefined) {
            placeMarker(point);
        }
    }

    function onPointerLeave(): void {
        // Leaving the sheet abandons any hover affordance, so the pointer outside it stays default.
        canvas.style.cursor = '';
    }

    return {
        attach(): void {
            canvas.addEventListener('pointerdown', onPointerDown);
            canvas.addEventListener('pointermove', onPointerMove);
            canvas.addEventListener('pointerup', onPointerUp);
            canvas.addEventListener('pointercancel', onPointerUp);
            canvas.addEventListener('pointerleave', onPointerLeave);
            canvas.addEventListener('dblclick', onDoubleClick);
        },
    };
}
