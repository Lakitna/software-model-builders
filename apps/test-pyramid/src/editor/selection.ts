/**
 * The pyramid's selection: what is selected, the chrome drawn on top of it, and the live repaint of
 * that chrome during a drag.
 *
 * Every affordance here is rebuilt from scratch on a full render (the underlying SVG is rebuilt
 * too), so there is nothing worth patching in place — but a pointer move during a drag updates the
 * same chrome in place, through `updateGeometryLive` / `updateDragBadge` / `updateDropIndicator`, so
 * a drag never rebuilds the canvas.
 *
 * This folds the old `selection-ui.ts` overlay and the three "chrome" draw functions that used to
 * live in `canvas-events.ts` into one module, because they are the same concern.
 */

import { SVG_NS } from '@repo/svg';
import { isDarkMode } from '@repo/theme';
import type { EditorHandlers } from '@repo/ui';

import { type PyramidModel, canAddLayer } from '../model';
import {
    edgeGeometry,
    layerHeightFor,
    layerPolygonPoints,
    layerShapePath,
    renderPyramidSvg,
} from '../render';
import { getActiveStyle } from '../style-state';
import type { EditorContext } from './state';

export interface SelectionDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<PyramidModel>;
    readonly canvas: HTMLElement;
    readonly toolbar: HTMLElement;
    model(): PyramidModel;
}

export interface Selection {
    /**
    Rebuild the SVG and its overlay (the editing chrome) from the current model.
    */
    renderCanvas(): void;
    /**
    Re-draw the selection chrome into the current SVG.
    */
    render(): void;
    /**
    Update geometry attributes in place (polygons, outline, handles, toolbar numbers) without
    rebuilding the toolbar DOM — keeps focused inputs alive.
    */
    updateGeometryLive(): void;
    updateDragBadge(): void;
    updateDropIndicator(): void;
    updateHoverOutline(): void;
}

export function createSelection(dependencies: SelectionDependencies): Selection {
    const { context } = dependencies;

    /**
    Rebuild the canvas and its overlay, leaving the toolbar — and any open picker — alone. The fill
    tabs need this: they rewrite a layer's fill, which invalidates the SVG defs, but a toolbar rebuild
    would destroy the picker the user is still working in.
    */
    function renderCanvas(): void {
        dependencies.canvas.textContent = '';
        dependencies.canvas.classList.add('editing');
        context.svg = renderPyramidSvg(dependencies.model(), {
            isEditing: true,
            isDark: isDarkMode(),
            style: getActiveStyle(),
        });
        dependencies.canvas.append(context.svg);
        render();
        const { layerDrag } = context;
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
        if (layerDrag?.started !== true) {
            return;
        }
        for (const shape of context.svg.querySelectorAll(
            `path[data-layer-index="${CSS.escape(String(layerDrag.from))}"]`
        )) {
            shape.setAttribute('opacity', '0.45');
        }
    }

    function render(): void {
        if (context.svg === undefined) {
            return;
        }
        const m = dependencies.model();
        const style = getActiveStyle();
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

        // Inline "+" insert handles: only on the selected layer's top and bottom edges,
        // centered horizontally — keeps the pyramid clean when nothing is selected.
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
                // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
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
        updateDropIndicator();
        // Layer labels always paint above everything, including the editing-UI overlays.
        for (const element of context.svg.querySelectorAll(
            'rect[data-label-chip], [data-edit-field="label"]'
        )) {
            context.svg.append(element);
        }
        updateHoverOutline();
    }

    /**
    Track which layer the pointer is over (layer body, chip, label or legend notes row), drawing the
    hover outline inside the editing-UI group so it always sits above every layer.
    */
    function updateHoverOutline(): void {
        if (context.svg === undefined) {
            return;
        }
        const ui = context.svg.querySelector('.editing-ui');
        if (ui === null) {
            return;
        }
        const m = dependencies.model();
        let group = ui.querySelector('g.hover-ui');
        if (
            context.hoveredLayer === context.selected ||
            context.hoveredLayer === undefined ||
            context.hoveredLayer >= m.layers.length
        ) {
            if (group !== null) {
                group.remove();
            }
            return;
        }
        if (group === null) {
            group = document.createElementNS(SVG_NS, 'g');
            group.setAttribute('class', 'hover-ui');
            // Below the selection handles/tint but above all layer polygons.
            ui.prepend(group);
        }
        group.textContent = '';
        const points = layerPolygonPoints(m, context.hoveredLayer, getActiveStyle());
        for (const cls of ['hover-inner', 'hover-outline']) {
            const polygon = document.createElementNS(SVG_NS, 'polygon');
            polygon.setAttribute('class', cls);
            polygon.setAttribute('points', points);
            group.append(polygon);
        }
    }

    /**
    Update geometry attributes in place (polygons, outline, handles, toolbar numbers) without
    rebuilding the toolbar DOM — keeps focused inputs alive.
    */
    function updateGeometryLive(): void {
        if (context.svg === undefined) {
            return;
        }
        const m = dependencies.model();
        const style = getActiveStyle();
        for (const index of m.layers.keys()) {
            // Both the fill path and the overlay stroke path share the same geometry.
            const d = layerShapePath(m, index, style);
            for (const shape of context.svg.querySelectorAll(
                `path[data-layer-index="${CSS.escape(String(index))}"]`
            )) {
                shape.setAttribute('d', d);
            }
        }
        if (context.selected !== undefined && context.selected < m.layers.length) {
            const outline = context.svg.querySelector('.selection-outline');
            if (outline !== null) {
                outline.setAttribute('points', layerPolygonPoints(m, context.selected, style));
            }
            const inner = context.svg.querySelector('.selection-inner');
            if (inner !== null) {
                inner.setAttribute('points', layerPolygonPoints(m, context.selected, style));
            }
        }
        updateHoverOutline();
        for (const handle of context.svg.querySelectorAll<SVGCircleElement>('.width-handle')) {
            const edge = Number(handle.dataset.edge);
            const geometry = edgeGeometry(m, edge, style);
            handle.setAttribute(
                'cx',
                String(handle.dataset.side === 'left' ? geometry.leftX : geometry.rightX)
            );
            handle.setAttribute('cy', String(geometry.y));
        }
        for (const input of dependencies.toolbar.querySelectorAll<HTMLInputElement>(
            'input[data-width-edge]'
        )) {
            const edge = Number(input.dataset.widthEdge);
            if (document.activeElement !== input) {
                input.value = String(m.widths[edge] ?? 0);
            }
        }
        updateDragBadge();
    }

    /**
    Create or move the live width badge in place — a drag pointermove must not rebuild the SVG.
    `render` draws the same badge for full renders.
    */
    function updateDragBadge(): void {
        if (context.svg === undefined) {
            return;
        }
        const existing = context.svg.querySelector<SVGTextElement>('.drag-badge');
        if (context.widthDrag === undefined) {
            if (existing !== null) {
                existing.remove();
            }
            return;
        }
        const m = dependencies.model();
        const style = getActiveStyle();
        const geometry = edgeGeometry(m, context.widthDrag.edge, style);
        let badge = existing;
        if (badge === null) {
            badge = document.createElementNS(SVG_NS, 'text');
            badge.setAttribute('text-anchor', 'middle');
            badge.setAttribute('class', 'drag-badge');
            (context.svg.querySelector('.editing-ui') ?? context.svg).append(badge);
        }
        badge.setAttribute('x', String(geometry.rightX));
        badge.setAttribute('y', String(geometry.y - 12));
        badge.textContent = String(m.widths[context.widthDrag.edge] ?? 0);
    }

    /**
    Create or move the reorder drop line in place. `render` calls this too, so a full render and a
    pointermove cannot disagree about where the line goes.
    */
    function updateDropIndicator(): void {
        if (context.svg === undefined) {
            return;
        }
        const existing = context.svg.querySelector<SVGLineElement>('.drop-indicator');
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
        if (context.layerDrag?.started !== true) {
            if (existing !== null) {
                existing.remove();
            }
            return;
        }
        const m = dependencies.model();
        const style = getActiveStyle();
        const indicatorY =
            edgeGeometry(m, 0, style).y + context.layerDrag.insertAt * layerHeightFor(m, style);
        let indicator = existing;
        if (indicator === null) {
            const pyramidWidth = edgeGeometry(m, 0, style).centerX * 2;
            indicator = document.createElementNS(SVG_NS, 'line');
            indicator.setAttribute('class', 'drop-indicator');
            indicator.setAttribute('x1', '8');
            indicator.setAttribute('x2', String(pyramidWidth - 8));
            (context.svg.querySelector('.editing-ui') ?? context.svg).append(indicator);
        }
        indicator.setAttribute('y1', String(indicatorY));
        indicator.setAttribute('y2', String(indicatorY));
    }

    return {
        renderCanvas,
        render,
        updateGeometryLive,
        updateDragBadge,
        updateDropIndicator,
        updateHoverOutline,
    };
}
