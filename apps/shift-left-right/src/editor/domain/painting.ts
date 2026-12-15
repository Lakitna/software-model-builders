/**
 * Painting: the whole-SVG render, and the editing overlay drawn on top of it.
 *
 * `render` rebuilds the sheet from the model and then the overlay; the toolbar is synced last so
 * every control reflects the model the user is now looking at. The overlay is editor-only — exports
 * render a fresh SVG from the model and never see handles or badges.
 *
 * Moved out of `editor.ts`; state arrives as `EditorContext` and helpers as `dependencies`.
 */

import { isDarkMode } from '@repo/theme';
import type { EditorHandlers } from '@repo/ui';

import { addBadge, svgElement } from '../../dom';
import type { GraphModel } from '../../model';
import { canAddPhase } from '../../model';
import { curveLinePath, pointPx, renderGraphSvg, segmentMidpoint } from '../../render';
import { getActiveStyle } from '../../style-state';
import type { EditorContext } from '../state';
import { itemAt } from '../utility';

export interface PaintingDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<GraphModel>;
    model(): GraphModel;
    buildOverlay(model: GraphModel): void;
    updateToolbar(): void;
    repositionHandles(): void;
    readonly canvas: HTMLElement;
    /**
    The editor accent: selection rings, handles and "+" badges follow the style's canvas accent.
    */
    accent(): string;
}

export interface Painting {
    render(): void;
    buildOverlay(model: GraphModel): void;
}

export function createPainting(dependencies: PaintingDependencies): Painting {
    const { context } = dependencies;

    function render(): void {
        const m = dependencies.model();
        if (
            context.selectedCurve !== undefined &&
            (context.selectedCurve < 0 || context.selectedCurve >= m.curves.length)
        ) {
            context.selectedCurve = undefined;
            context.selectedPoint = undefined;
        }
        const isDark = isDarkMode();
        const { svg: painted, geom: layout } = renderGraphSvg(m, {
            style: getActiveStyle(),
            isDark,
            isEditing: true,
        });
        context.svg = painted;
        context.geom = layout; // the editor reuses the layout the SVG was built with
        dependencies.canvas.replaceChildren(context.svg);
        dependencies.buildOverlay(m);
        dependencies.updateToolbar();
    }

    function buildOverlay(m: GraphModel): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const g = context.geom; // capture the non-null geometry for use inside callbacks
        const overlay = svgElement('g', { class: 'editing-ui' });
        const accumulator = dependencies.accent();
        const canvas = g.style.canvas[isDarkMode() ? 'dark' : 'light'];
        const badgeForeground = canvas.badgeForeground ?? accumulator;

        if (context.selectedCurve === undefined) {
            context.handlePoints = [];
        } else {
            const curve = itemAt(m.curves, context.selectedCurve);
            if (curve !== undefined) {
                overlay.append(
                    svgElement('path', {
                        class: 'curve-move',
                        d: curveLinePath(curve, g),
                        fill: 'none',
                        stroke: accumulator,
                        'stroke-width': g.style.curveStrokeWidth + 3,
                        'stroke-opacity': 0.35,
                        'stroke-linecap': 'round',
                        'stroke-linejoin': 'round',
                        'data-curve-move': context.selectedCurve,
                    })
                );
                context.handlePoints = [...curve.points];
                for (const [index, point] of context.handlePoints.entries()) {
                    const p = pointPx(point, g);
                    const isSelected = point === context.selectedPoint;
                    overlay.append(
                        svgElement('circle', {
                            cx: p.x,
                            cy: p.y,
                            r: g.style.pointRadius,
                            class: 'point-handle',
                            'data-handle-index': index,
                            fill: isSelected ? accumulator : '#ffffff',
                            stroke: accumulator,
                            'stroke-width': 2,
                        })
                    );
                }
                for (let index = 0; index < context.handlePoints.length - 1; index++) {
                    // Sit the "+" on the drawn curve (spline midpoint), not on the chord between
                    // the two control points. Round to the model's integer coordinates first so
                    // the inserted point lands exactly where the handle is.
                    const rawMid = segmentMidpoint(curve, index);
                    const midX = Math.round(rawMid.x);
                    const midY = Math.round(rawMid.y);
                    const mid = g.toPx(midX, midY);
                    overlay.append(
                        addBadge(mid.x, mid.y, badgeForeground, {
                            class: 'insert-handle',
                            'data-insert-x': midX,
                            'data-insert-y': midY,
                            'data-curve-index': context.selectedCurve,
                        })
                    );
                }
            }
        }

        // "+" at the end of the phase row: WYSIWYG add-phase (append; drag to reposition).
        if (canAddPhase(m)) {
            overlay.append(
                addBadge(g.plotX1 + 28, g.phaseLabelY - 5, badgeForeground, {
                    class: 'phase-add',
                    'data-phase-add': 1,
                })
            );
        }

        context.svg.append(overlay);
    }

    return { render, buildOverlay };
}
