/**
 * Live updates: the cheap repaints that run *during* a gesture.
 *
 * A drag must not re-render the whole SVG on every pointer move, so each of these patches just the
 * nodes a change touched — one curve's band, one swatch, the handles, the toolbar. A commit still
 * goes through `render()`.
 *
 * Moved out of `editor.ts`; state arrives as `EditorContext` and helpers as `dependencies`.
 */

import type { EditorHandlers } from '@repo/ui';

import type { GraphModel } from '../../model';
import { calloutAnchor, curveAreaPath, curveLinePath, pointPx } from '../../render';
import type { EditorContext } from '../state';
import { itemAt } from '../utility';

/**
The three path nodes a curve group carries: the filled band, the stroked top edge, and the wide
invisible hit band.
*/
interface CurvePaths {
    readonly fill: SVGPathElement;
    readonly line: SVGPathElement;
    readonly hit: SVGPathElement;
}

export interface LiveUpdateDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<GraphModel>;
    model(): GraphModel;
    render(): void;
}

export interface LiveUpdates {
    updateCurvePaths(index: number): CurvePaths | undefined;
    updateCurve(index: number): void;
    updateCurveColor(index: number): void;
    updateCurvePattern(index: number, color: string): void;
    updateCurveOpacity(index: number): void;
    updateEvent(index: number): void;
    repositionHandles(): void;
}

export function createLiveUpdates(dependencies: LiveUpdateDependencies): LiveUpdates {
    const { context } = dependencies;

    function updateCurvePaths(index: number): CurvePaths | undefined {
        if (context.svg === undefined) {
            return undefined;
        }
        const group = context.svg.querySelector(
            `.curves g[data-curve-index="${CSS.escape(String(index))}"]`
        );
        if (group === null) {
            return undefined;
        }
        // Query by class, not by child order: live repaints must not break if the renderer ever
        // adds or reorders a path inside the curve group.
        const fill = group.querySelector<SVGPathElement>('.curve-fill');
        const line = group.querySelector<SVGPathElement>('.curve-line');
        const hit = group.querySelector<SVGPathElement>('.curve-hit');
        return fill === null || line === null || hit === null ? undefined : { fill, line, hit };
    }

    /**
Repaint a curve's geometry after a live point drag.
*/
    function updateCurve(index: number): void {
        if (context.geom === undefined) {
            return;
        }
        const curve = itemAt(dependencies.model().curves, index);
        const paths = updateCurvePaths(index);
        if (curve === undefined || paths === undefined) {
            return;
        }
        paths.fill.setAttribute('d', curveAreaPath(curve, context.geom));
        paths.line.setAttribute('d', curveLinePath(curve, context.geom));
    }

    function updateCurveColor(index: number): void {
        const curve = itemAt(dependencies.model().curves, index);
        const paths = updateCurvePaths(index);
        if (curve === undefined || paths === undefined || context.geom === undefined) {
            return;
        }
        paths.fill.setAttribute('fill', curve.color);
        // A picked color is a custom SOLID fill; styles with an ink outline keep their
        // stroked top edge in ink regardless of the fill.
        if (context.geom.style.stroke.curveOutline === 0) {
            paths.line.setAttribute('stroke', curve.color);
        }
        // The invisible hit band is a wide stroke too — keep it transparent so the hover
        // highlight never paints through it.
        paths.hit.setAttribute('stroke', 'transparent');
    }

    /**
    Repaint one curve's hatch after a live tint: the def's paint, plus the top edge in the styles that
    let it follow the fill. `onLive()` only syncs the URL, so without this a tint would be invisible
    until the popover closed — which is exactly what it looked like from the outside.
    */
    function updateCurvePattern(index: number, color: string): void {
        const paths = updateCurvePaths(index);
        if (paths === undefined || context.svg === undefined) {
            return;
        }
        const tile = context.svg.querySelector(`pattern[id$="-pat-${CSS.escape(String(index))}"]`);
        if (tile !== null) {
            const path = tile.querySelector('path');
            if (path !== null) {
                path.setAttribute('stroke', color);
            }
            const circle = tile.querySelector('circle');
            if (circle !== null) {
                circle.setAttribute('fill', color);
            }
        }
        const { geom } = context;
        if (geom === undefined) {
            return;
        }
        if (geom.style.stroke.curveOutline === 0) {
            paths.line.setAttribute('stroke', color);
        }
    }

    function updateCurveOpacity(index: number): void {
        const curve = itemAt(dependencies.model().curves, index);
        const paths = updateCurvePaths(index);
        if (curve === undefined || paths === undefined) {
            return;
        }
        paths.fill.setAttribute('fill-opacity', String(curve.opacity));
    }

    function repositionHandles(): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const g = context.geom;
        for (const circle of context.svg.querySelectorAll<SVGCircleElement>(
            'circle.point-handle'
        )) {
            const index = Number(circle.dataset.handleIndex);
            const point = itemAt(context.handlePoints, index);
            if (point === undefined) {
                continue;
            }
            const p = pointPx(point, g);
            circle.setAttribute('cx', String(p.x));
            circle.setAttribute('cy', String(p.y));
        }
    }

    /**
     * Repaint one event after a live drag: move its gate line, leader tick, baseline diamond, and
     * callout text to the event's current x. The callout anchor is recomputed with the same
     * `calloutAnchor` rule the renderer uses, so the label hugs the gate near the plot edges
     * instead of drifting away from it.
     */
    function updateEvent(index: number): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const g = context.geom;
        const event = itemAt(dependencies.model().events, index);
        if (event === undefined) {
            return;
        }
        const px = g.toPx(event.x, 0).x;
        const { anchor, textX } = calloutAnchor({
            gateX: px,
            plotX0: g.plotX0,
            plotX1: g.plotX1,
            maxWidth: g.style.layout.eventCalloutMaxWidth,
        });
        const dm = 5;
        const byY = g.baselineY;
        const line = context.svg.querySelector(`[data-event-line="${CSS.escape(String(index))}"]`);
        if (line !== null) {
            line.setAttribute('x1', String(px));
            line.setAttribute('x2', String(px));
        }
        const leader = context.svg.querySelector(
            `[data-event-leader="${CSS.escape(String(index))}"]`
        );
        if (leader !== null) {
            leader.setAttribute('x1', String(px));
            leader.setAttribute('x2', String(px));
        }
        const diamond = context.svg.querySelector(
            `[data-event-diamond="${CSS.escape(String(index))}"]`
        );
        if (diamond !== null) {
            const points = `${String(px)},${String(byY - dm)} ${String(px + dm)},${String(byY)} ${String(px)},${String(byY + dm)} ${String(px - dm)},${String(byY)}`;
            diamond.setAttribute('points', points);
        }
        for (const element of context.svg.querySelectorAll(
            `text[data-event-index="${CSS.escape(String(index))}"], text[data-event-note="${CSS.escape(String(index))}"]`
        )) {
            element.setAttribute('x', String(textX));
            element.setAttribute('text-anchor', anchor);
        }
    }

    return {
        updateCurvePaths,
        updateCurve,
        updateCurveColor,
        updateCurvePattern,
        updateCurveOpacity,
        updateEvent,
        repositionHandles,
    };
}
