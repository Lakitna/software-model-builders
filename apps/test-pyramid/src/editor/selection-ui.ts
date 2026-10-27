/**
 * The editing affordances drawn on top of the pyramid: the selection outline, the width handles, and
 * the "+" inserts between layers.
 *
 * Rebuilt from scratch on every selection change, because the underlying SVG is rebuilt too — there
 * is nothing worth patching in place.
 *
 * Moved out of `editor.ts`; state arrives as `EditorContext` and helpers as `dependencies`.
 */

import { SVG_NS } from '@repo/svg';

import { canAddLayer } from '../model';
import type { PyramidModel } from '../model';
import { edgeGeometry, layerPolygonPoints } from '../render';
import type { PyramidStyle } from '../styles/types';
import type { EditorHost } from '../editor';
import type { EditorContext } from './state';

export interface SelectionUiDependencies {
    readonly context: EditorContext;
    readonly host: EditorHost;
    readonly canvas: HTMLElement;
    model(): PyramidModel;
    style(): PyramidStyle;
    isDark(): boolean;
    canvasEvents: {
        updateGeometryLive(): void;
        updateDragBadge(): void;
        updateDropIndicator(): void;
        updateHoverOutline(): void;
    };
}

export interface SelectionUi {
    render(): void;
}

export function createSelectionUi(dependencies: SelectionUiDependencies): SelectionUi {
    const { context } = dependencies;

    function renderSelectionUi(): void {
        if (context.svg === undefined) {
            return;
        }
        const m = dependencies.model();
        const style = dependencies.style();
        if (context.selected !== undefined && context.selected >= m.layers.length) {
            context.selected = undefined;
        }
        const group = document.createElementNS(SVG_NS, 'g');
        group.setAttribute('class', 'editing-ui');

        if (context.selected !== undefined) {
            const tint = document.createElementNS(SVG_NS, 'polygon');
            tint.setAttribute('class', 'selection-tint');
            tint.setAttribute('points', layerPolygonPoints(m, context.selected, style));
            tint.setAttribute('opacity', '0.12');
            tint.setAttribute('pointer-events', 'none');
            group.append(tint);

            const inner = document.createElementNS(SVG_NS, 'polygon');
            inner.setAttribute('class', 'selection-inner');
            inner.setAttribute('points', layerPolygonPoints(m, context.selected, style));
            inner.setAttribute('fill', 'none');
            inner.setAttribute('pointer-events', 'none');
            group.append(inner);

            const outline = document.createElementNS(SVG_NS, 'polygon');
            outline.setAttribute('class', 'selection-outline');
            outline.setAttribute('points', layerPolygonPoints(m, context.selected, style));
            outline.setAttribute('fill', 'none');
            outline.setAttribute('pointer-events', 'none');
            group.append(outline);
        }

        // Inline "+" insert handles: only on the context.selected layer's top and bottom edges,
        // centered horizontally — keeps the pyramid clean when nothing is context.selected.
        if (context.selected !== undefined && canAddLayer(m)) {
            for (const edge of [context.selected, context.selected + 1]) {
                const geometry = edgeGeometry(m, edge, style);
                const insertButton = document.createElementNS(SVG_NS, 'g');
                insertButton.setAttribute('class', 'add-layer');
                insertButton.dataset.addEdge = String(edge);
                const insertTitle = document.createElementNS(SVG_NS, 'title');
                insertTitle.textContent =
                    edge === context.selected ? 'Add a layer above' : 'Add a layer below';
                insertButton.append(insertTitle);
                const insertCircle = document.createElementNS(SVG_NS, 'circle');
                insertCircle.setAttribute('cx', String(geometry.centerX));
                insertCircle.setAttribute('cy', String(geometry.y));
                insertCircle.setAttribute('r', '10');
                insertButton.append(insertCircle);
                const plus = document.createElementNS(SVG_NS, 'text');
                plus.setAttribute('x', String(geometry.centerX));
                plus.setAttribute('y', String(geometry.y - 1.5));
                plus.setAttribute('text-anchor', 'middle');
                plus.setAttribute('dominant-baseline', 'central');
                plus.setAttribute('class', 'add-layer-plus');
                plus.textContent = '+';
                insertButton.append(plus);
                group.append(insertButton);
            }
        }

        if (context.selected !== undefined) {
            for (const edge of [context.selected, context.selected + 1]) {
                const geometry = edgeGeometry(m, edge, style);
                for (const side of ['left', 'right'] as const) {
                    const handle = document.createElementNS(SVG_NS, 'circle');
                    handle.setAttribute('class', 'width-handle');
                    handle.dataset.edge = String(edge);
                    handle.dataset.side = side;
                    handle.setAttribute(
                        'cx',
                        String(side === 'left' ? geometry.leftX : geometry.rightX)
                    );
                    handle.setAttribute('cy', String(geometry.y));
                    handle.setAttribute('r', '7');
                    const handleTitle = document.createElementNS(SVG_NS, 'title');
                    handleTitle.textContent = 'Drag to resize this edge';
                    handle.append(handleTitle);
                    group.append(handle);
                }
                if (context.widthDrag?.edge !== edge) {
                    continue;
                }
                const badge = document.createElementNS(SVG_NS, 'text');
                badge.setAttribute('x', String(edgeGeometry(m, edge, style).rightX));
                badge.setAttribute('y', String(edgeGeometry(m, edge, style).y - 12));
                badge.setAttribute('text-anchor', 'middle');
                badge.setAttribute('class', 'drag-badge');
                badge.textContent = String(m.widths[edge]);
                group.append(badge);
            }
        }

        context.svg.append(group);
        // Full renders and drag pointermoves share one code path for the drop line.
        dependencies.canvasEvents.updateDropIndicator();
        // Layer labels always paint above everything, including the editing-UI overlays.
        for (const element of context.svg.querySelectorAll(
            'rect[data-label-chip], [data-edit-field="label"]'
        )) {
            context.svg.append(element);
        }
        dependencies.canvasEvents.updateHoverOutline();
    }

    return { render: renderSelectionUi };
}
