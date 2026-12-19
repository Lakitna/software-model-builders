/**
 * The mindsets pointer handling: placing markers, selecting a marker or region, and picking up the
 * drag a movement and release then follow in `editor/drag.ts`.
 *
 * Press dispatch goes through `@repo/ui`'s canvas-pointer kit while the hit rules, armed and
 * double-press state, and drag capture stay app-local. The hit-testing and pointer geometry helpers
 * (`markerUnder`, region lookup by point) come from `editor/geometry.ts`, the drag state from
 * `editor/state.ts` and the draft bookkeeping from `editor/draft.ts`.
 */

import { type PointerCandidate, createCanvasPointer } from '@repo/ui';

import { MAX_MARKERS, mindsetAt, nextMarkerId, type Marker, type MindsetsModel } from '../model';
import type { MarkerHit } from '../render/marker-hit';
import { createDrag } from './drag';
import type { InlineEditor } from './editing';
import {
    markerUnder,
    placementPointOf,
    pressTargetOf,
    selectedArrowAffordance,
    toModelOf,
} from './geometry';
import {
    arrowControlDrag,
    didConsumeArmedTip,
    disarmStaleArmedTip,
    DOUBLE_PRESS_MS,
    type MindsetsState,
} from './state';

interface MarkerUnder {
    readonly marker: Marker;
    readonly mode: MarkerHit;
}
interface MarkerDragHit {
    readonly marker: Marker;
    readonly mode: 'body' | 'leader';
}

/**
Build a press candidate from one hit test and its action, so the hit test is owned once and the
candidate's `match` and `consume` can never disagree.
*/
function pressCandidate<Hit>(
    hit: (target: Element, event: PointerEvent) => Hit | undefined,
    action: (matched: Hit, target: Element, event: PointerEvent) => void
): PointerCandidate {
    return {
        match: (target, event) => hit(target, event) !== undefined,
        consume: (target, event) => {
            const matched = hit(target, event);
            if (matched !== undefined) {
                action(matched, target, event);
            }
        },
    };
}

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

export function createPointer(dependencies: PointerDependencies): PointerHandling {
    const { state, canvas } = dependencies;
    const drag = createDrag(dependencies);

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
     Only the free-standing text fields edit on the first press; a region's name belongs to a thing
     you can select, so it follows the marker rule below.
     */
    function hitTextField(target: Element): SVGElement | undefined {
        if (state.isArmed) {
            return undefined;
        }
        const field = target.closest<SVGElement>('[data-edit-field]');
        const fieldName = field === null ? undefined : field.dataset.editField;
        return field === null || (fieldName !== 'title' && fieldName !== 'descriptor')
            ? undefined
            : field;
    }

    function hitArmedPlacement(): 'armed' | undefined {
        return state.isArmed ? 'armed' : undefined;
    }

    function placeArmedMarker(event: PointerEvent): void {
        const point = placementPointOf(state, dependencies.model(), event);
        if (point !== undefined) {
            placeMarker(point);
        }
    }

    function hitMarkerUnder(_target: Element, event: PointerEvent): MarkerUnder | undefined {
        return markerUnder(state, dependencies.model(), event);
    }

    function hitArrowArm(target: Element, event: PointerEvent): MarkerUnder | undefined {
        const hit = hitMarkerUnder(target, event);
        return hit?.mode === 'arrow-arm' ? hit : undefined; // oxlint-disable-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    }

    function hitMarkerDrag(target: Element, event: PointerEvent): MarkerDragHit | undefined {
        const hit = hitMarkerUnder(target, event);
        return hit === undefined || hit.mode === 'arrow-arm'
            ? undefined
            : { marker: hit.marker, mode: hit.mode };
    }

    /**
     A drag handle: a press starts a leader drag, and a no-move release arms the two-press
     placement (`onPointerUp`); the armed-placement candidate runs first. This stays above the
     `armedLeader` consume and the double-click check (a quick pair reads as one).
     */
    function startArrowControlDrag(marker: Marker, event: PointerEvent): void {
        dependencies.select({ marker: marker.id });
        state.drag = arrowControlDrag(marker, event);
        canvas.setPointerCapture(event.pointerId);
        dependencies.syncDraft();
        dependencies.render();
    }

    function hitArmedLeader(): string | undefined {
        return state.armedLeader;
    }

    function finishArmedLeader(id: string, event: PointerEvent): void {
        const point = placementPointOf(state, dependencies.model(), event);
        const current = dependencies.model();
        const marker = current.markers.find((entry) => entry.id === id);
        // The marker may be gone (deleted while armed); commit only when a tip was written, so
        // the history does not record a press that changed nothing.
        state.armedLeader = undefined;
        if (point === undefined || marker === undefined) {
            return;
        }
        marker.target = point;
        state.armedTip = { id: marker.id, time: event.timeStamp };
        dependencies.onCommit();
    }

    function pressMarker(hit: MarkerDragHit, event: PointerEvent): void {
        const last = state.lastMarkerPress;
        if (
            hit.mode === 'body' &&
            last?.id === hit.marker.id && // oxlint-disable-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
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
        // No armed arrow can be live: the `armedLeader` candidate above already ran for this press.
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
    }

    function hitRegionLabel(target: Element): string | undefined {
        const pressedLabel = target.closest('[data-region-label]');
        const labelId =
            pressedLabel instanceof SVGElement ? pressedLabel.dataset.regionLabel : undefined;
        const labelRegion =
            labelId === undefined
                ? undefined
                : dependencies.model().regions.find((entry) => entry.id === labelId);
        return labelRegion === undefined ? undefined : labelRegion.id;
    }

    /**
     A region label sits on its own region, so pressing it selects that region — the same rule as a
     marker: the first press selects, a press on the selected one types on it.
     */
    function pressRegionLabel(id: string): void {
        if (state.selected.region !== id) {
            dependencies.select({ region: id });
            return;
        }
        const text = canvas.querySelector(
            `[data-edit-field="region-label"][data-region-id="${CSS.escape(id)}"]`
        );
        if (text instanceof SVGElement) {
            dependencies.inlineEditor.start(text);
        }
    }

    function hitRegion(_target: Element, event: PointerEvent): string | undefined {
        const point = toModelOf(state, dependencies.model(), event);
        const region =
            point === undefined ? undefined : mindsetAt(dependencies.model().regions, point);
        return region === undefined ? undefined : region.id;
    }

    const candidates: readonly PointerCandidate[] = [
        pressCandidate(hitTextField, (field) => {
            dependencies.inlineEditor.start(field);
        }),
        pressCandidate(hitArmedPlacement, (_armed, _target, event) => {
            placeArmedMarker(event);
        }),
        pressCandidate(hitArrowArm, (hit, _target, event) => {
            startArrowControlDrag(hit.marker, event);
        }),
        pressCandidate(hitArmedLeader, (id, _target, event) => {
            finishArmedLeader(id, event);
        }),
        pressCandidate(hitMarkerDrag, (hit, _target, event) => {
            pressMarker(hit, event);
        }),
        pressCandidate(hitRegionLabel, (id) => {
            pressRegionLabel(id);
        }),
        pressCandidate(hitRegion, (id) => {
            dependencies.select({ region: id });
        }),
    ];

    const pointer = createCanvasPointer({
        canvas,
        editor: dependencies.inlineEditor,
        candidates,
        resolveTarget: (event) => pressTargetOf(event),
        onUnhandled: () => {
            dependencies.select({});
        },
    });

    /**
     A press owns the gesture: the hover cursor is recomputed after it, not during. The non-primary
     button and editor deferral end the gesture before dispatch; the kit owns the deferral itself,
     so only the button guard stays ahead of it here.
     */
    function onPointerDown(event: PointerEvent): void {
        canvas.style.cursor = '';
        // An armed tip only suppresses the second press of its own pair.
        disarmStaleArmedTip(state, event.timeStamp);
        if (event.button !== 0) {
            return;
        }
        pointer.onPointerDown(event);
    }

    /**
     A secondary click on one of the selected marker's arrow affordances is the leader's delete: the
     two discs clear `target` and suppress the browser menu only there, while the border band, the
     shaft and the plate keep their gestures and their menu. The hit test is
     `selectedArrowAffordance`, because `markerHit` reports the band and the tip handle as the same
     `'leader'` mode.
     */
    function onContextMenu(event: MouseEvent): void {
        if (selectedArrowAffordance(state, dependencies.model(), event) === undefined) {
            return;
        }
        event.preventDefault();
        if (dependencies.inlineEditor.hasActive()) {
            dependencies.inlineEditor.commitActive();
        }
        const id = state.selected.marker;
        const marker =
            id === undefined
                ? undefined
                : dependencies.model().markers.find((entry) => entry.id === id);
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        if (marker?.target === undefined) {
            return;
        }
        marker.target = undefined;
        dependencies.onCommit();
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
        // This pair's first press wrote an armed tip, so the dblclick must not also place a marker
        // (`REQ-app-tam-10`); read once, so a later pair in the window is not swallowed.
        if (didConsumeArmedTip(state, event.timeStamp)) {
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

    // The drag lifecycle lives in `editor/drag.ts`; these keep the listener bindings below naming the
    // pointer's own handlers, and call the factory's methods on the object that owns them.
    function onPointerMove(event: PointerEvent): void {
        drag.move(event);
    }

    function onPointerUp(event: PointerEvent): void {
        drag.up(event);
    }

    return {
        attach(): void {
            canvas.addEventListener('pointerdown', onPointerDown);
            canvas.addEventListener('pointermove', onPointerMove);
            canvas.addEventListener('pointerup', onPointerUp);
            canvas.addEventListener('pointercancel', onPointerUp);
            canvas.addEventListener('pointerleave', onPointerLeave);
            canvas.addEventListener('dblclick', onDoubleClick);
            canvas.addEventListener('contextmenu', onContextMenu);
        },
    };
}
