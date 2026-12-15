/**
 * The mindsets editor's pointer geometry and hit-testing.
 *
 * The helpers map a pointer event onto the sheet/model using the SVG's own matrix (the sheet scales
 * with its container), and answer what a press lands on.
 */

import { isDarkMode } from '@repo/theme';

import {
    clampPoint,
    fromScreenX,
    fromScreenY,
    roundPoint,
    type Marker,
    type MindsetsModel,
    type ModelPoint,
} from '../model';
import { measureMarker } from '../render/marker-layout';
import { arrowAffordanceAt, markerHit, type MarkerHit } from '../render/marker-hit';
import { plotOf, sheetOf, style, type MindsetsState } from './state';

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
