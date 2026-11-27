/**
 * The mindsets editor's shared state and geometry.
 *
 * Every extracted module receives the same `MindsetsState` object, so a write through it is a write the
 * editor sees — there is no second binding to keep in step. The geometry helpers map a pointer event
 * onto the sheet/model using the SVG's own matrix (the sheet scales with its container).
 */

import { isDarkMode } from '@repo/theme';

import type { MutableShapeFill } from '@repo/styles';
import {
    clampPoint,
    fromScreenX,
    fromScreenY,
    mindsetAt,
    roundPoint,
    type Marker,
    type MindsetsModel,
    type ModelPoint,
} from '../model';
import { layoutSheet, type RenderSelection } from '../render';
import {
    arrowAffordanceAt,
    markerHit,
    measureMarker,
    type MarkerHit,
} from '../render/marker-layout';
import { getActiveStyle } from '../style-state';
import { regionColor, type MindsetsStyle } from '../styles';

/**
The window in which a second press on the same marker counts as a double-click. Measured from
`event.timeStamp` (monotonic, unaffected by clock changes).
*/
export const DOUBLE_PRESS_MS = 400;

/**
What a press lands on. Committing an open editor replaces the canvas, so the pressed node can be
gone by the time a branch reads it: the pointer is asked again, as the pyramid and graph builders do.
*/
export function pressTargetOf(event: PointerEvent): Element | undefined {
    const underPointer = document.elementFromPoint(event.clientX, event.clientY);
    if (underPointer !== null) {
        return underPointer;
    }
    return event.target instanceof Element ? event.target : undefined;
}

/**
A marker drag in progress.
*/
interface DragState {
    readonly marker: Marker;
    readonly mode: 'body' | 'leader';
    readonly startX: number;
    readonly startY: number;
    /**
    The marker was already selected when the press landed, so a press that does not move is a
    click on the selected marker — which types on it.
    */
    readonly wasSelected: boolean;
    /**
    The press started on the selected marker's arrow control rather than its plate or tip handle, so
    a release that never moved arms the two-press placement instead of opening the field.
    */
    readonly fromArrowControl: boolean;
    moved: boolean;
}

/**
The drag a press on a selected marker's arrow control starts: `mode: 'leader'` so the tip follows
the pointer, and `fromArrowControl` so a release that never moved arms the two-press placement
instead of opening the field. Only a selected marker is hit-tested as `'arrow-arm'`, so it is always
`wasSelected`.
*/
export function arrowControlDrag(marker: Marker, event: PointerEvent): DragState {
    return {
        marker,
        mode: 'leader',
        fromArrowControl: true,
        startX: event.clientX,
        startY: event.clientY,
        wasSelected: true,
        moved: false,
    };
}

export interface MindsetsState {
    selected: RenderSelection;
    isArmed: boolean;
    /**
    The marker whose arrow the next press on the sheet sets — the arrow sibling of `isArmed`. Cleared
    whenever the selection changes, so `Escape` (which clears the selection) disarms it too.
    */
    armedLeader: string | undefined;
    drag: DragState | undefined;
    draft: MutableShapeFill | undefined;
    /**
    What `draft` was taken from. Separate from `selected`: the picker commits on the press that
    dismisses it, by which time the selection may already have moved on.
    */
    draftTarget: RenderSelection;
    pendingNewMarker: string | undefined;
    svg: SVGSVGElement | undefined;
    /**
    The marker a press last landed on. The second press of a pair must be recognised without relying
    on the DOM node, because the first press re-renders the sheet and replaces it.
    */
    lastMarkerPress: { readonly id: string; readonly time: number } | undefined;
    /**
    The marker whose armed arrow press just wrote a tip, and when. The next press inside the same
    double-click window is the second half of that gesture: it must not also open the field.
    */
    armedTip: { readonly id: string; readonly time: number } | undefined;
}

export function createState(): MindsetsState {
    return {
        selected: {},
        isArmed: false,
        armedLeader: undefined,
        drag: undefined,
        draft: undefined,
        draftTarget: {},
        pendingNewMarker: undefined,
        svg: undefined,
        lastMarkerPress: undefined,
        armedTip: undefined,
    };
}

/**
Whether the armed tip recorded for `id` is still inside its double-click window at `timeStamp`.
*/
export function isArmedTipFor(state: MindsetsState, id: string, timestamp: number): boolean {
    return state.armedTip?.id === id && timestamp - state.armedTip.time <= DOUBLE_PRESS_MS;
}

/**
Clear an armed tip that has fallen outside its double-click window, so an old one cannot swallow a
later, unrelated press.
*/
export function disarmStaleArmedTip(state: MindsetsState, timestamp: number): void {
    if (state.armedTip !== undefined && timestamp - state.armedTip.time > DOUBLE_PRESS_MS) {
        state.armedTip = undefined;
    }
}

/**
Consume the armed tip still inside its window, so the `dblclick` its first press produced does not
also place a marker on the tip it just wrote.
*/
export function didConsumeArmedTip(state: MindsetsState, timestamp: number): boolean {
    if (state.armedTip === undefined || timestamp - state.armedTip.time > DOUBLE_PRESS_MS) {
        return false;
    }
    state.armedTip = undefined;
    return true;
}

/**
The active style, read at call time so a style switch is picked up without re-creating the editor.
*/
export const style = (): MindsetsStyle => getActiveStyle();

export const sheetOf = (model: MindsetsModel) => layoutSheet(model, style(), { isEditing: true });

const plotOf = (model: MindsetsModel) => sheetOf(model).plot;

/**
Keep a sheet coordinate inside the drawing, for a press that arrives from a synthetic event.
*/
const insideSheet = (value: number, limit: number): number => Math.min(Math.max(value, 0), limit);

/**
Client coordinates in sheet units. The sheet scales with its container, so this goes through the
SVG's own matrix rather than dividing by a remembered width.
*/
function localPointOf(
    state: MindsetsState,
    event: MouseEvent | PointerEvent
): DOMPoint | undefined {
    const element = state.svg;
    if (element === undefined) {
        return undefined;
    }
    const matrix = element.getScreenCTM() ?? undefined;
    if (matrix === undefined) {
        return undefined;
    }
    const point = element.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(matrix.inverse());
}

/**
The same press, in model units.
*/
export function toModelOf(
    state: MindsetsState,
    model: MindsetsModel,
    event: MouseEvent | PointerEvent
): ModelPoint | undefined {
    const local = localPointOf(state, event);
    if (local === undefined) {
        return undefined;
    }
    const box = plotOf(model);
    return clampPoint({
        x: fromScreenX(local.x, box),
        y: fromScreenY(local.y, box),
    });
}

/**
The same press, in model units, clamped to the **sheet** rather than the plot.

A marker's plate is allowed to sit over an axis or the margin — `measureMarker` clamps the plate to
the SVG, not to the plot — so a press there keeps its own point: clamping it into the plot would
move a marker placed beside an axis by that margin's width before its plate had to fit anything.
Keeping the plate on the sheet is the drawing's business (`clampBox`), not the author's point.
*/
export function placementPointOf(
    state: MindsetsState,
    model: MindsetsModel,
    event: MouseEvent | PointerEvent
): ModelPoint | undefined {
    const local = localPointOf(state, event);
    if (local === undefined) {
        return undefined;
    }
    const sheet = sheetOf(model);
    return roundPoint({
        x: fromScreenX(insideSheet(local.x, sheet.width), sheet.plot),
        y: fromScreenY(insideSheet(local.y, sheet.height), sheet.plot),
    });
}

/**
The marker under a press, topmost first. Screen distance, because a marker's disc is a pixel size
and must stay easy to hit at any scale.
*/
export function markerUnder(
    state: MindsetsState,
    model: MindsetsModel,
    event: MouseEvent
): { marker: Marker; mode: MarkerHit } | undefined {
    const local = localPointOf(state, event);
    if (local === undefined) {
        return undefined;
    }
    const layout = sheetOf(model);
    // Topmost first, exactly as before: the last marker pushed wins an overlapping press.
    for (let index = model.markers.length - 1; index >= 0; index -= 1) {
        const marker = model.markers[index];
        const measured = measureMarker({
            marker,
            model,
            style: style(),
            isDark: isDarkMode(),
            plot: layout.plot,
            bounds: layout,
            index,
        });
        const mode = markerHit(measured, local, marker.id === state.selected.marker);
        if (mode !== undefined) {
            return { marker, mode };
        }
    }
    return undefined;
}

/**
The selection-only arrow affordance the pointer is over, if any. Only the selected marker draws the
arrow control and the leader-tip handle, so this measures that marker alone; both nodes are
`pointer-events: none`, so the editor paints the container's cursor from the result rather than a
CSS rule on them.
*/
export function selectedArrowAffordance(
    state: MindsetsState,
    model: MindsetsModel,
    event: MouseEvent
): 'arrow-arm' | 'leader-grip' | undefined {
    const local = localPointOf(state, event);
    if (local === undefined) {
        return undefined;
    }
    const index = model.markers.findIndex((marker) => marker.id === state.selected.marker);
    if (index === -1) {
        return undefined;
    }
    const layout = sheetOf(model);
    const measured = measureMarker({
        marker: model.markers[index],
        model,
        style: style(),
        isDark: isDarkMode(),
        plot: layout.plot,
        bounds: layout,
        index,
    });
    return arrowAffordanceAt(measured, local, true);
}

/**
The default fill for a marker: the colour of the region it sits in, else the canvas marker ink.
*/
export function markerDefault(model: MindsetsModel, marker: Marker | undefined): string {
    const ink = style().canvas[isDarkMode() ? 'dark' : 'light'].markerInk;
    if (marker === undefined) {
        return ink;
    }
    const index = model.regions.findIndex(
        (region) => region.id === mindsetAt(model.regions, marker.at)?.id
    );
    return index === -1 ? ink : regionColor(style(), index, isDarkMode());
}
