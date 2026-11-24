/**
The five regions and the avoid zones: polygons, their shared edges, and the selection outline.

Every polygon is drawn as its own path with a border in the paper colour, so two neighbours share one
visible line rather than two. The avoid zones are hatched on top, and their hatch is the style's
`avoid` ink — the original's red diagonal, in whatever each style calls red.
*/
import { svgElement } from '@repo/svg';

import { toScreenX, toScreenY, type MindsetsModel, type ModelPoint, type PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';
import { HATCH_ID, regionOpacity, regionPaint } from './paint';

/**
Model-space polygon to an SVG path, closing the ring.
*/
export function polygonPath(boundary: readonly ModelPoint[], plot: PlotBox): string {
    const commands = boundary.map((entry, index) => {
        const x = toScreenX(entry.x, plot);
        const y = toScreenY(entry.y, plot);
        return `${index === 0 ? 'M' : 'L'}${String(x)} ${String(y)}`;
    });
    return `${commands.join(' ')} Z`;
}

export interface RegionLayerOptions {
    readonly model: MindsetsModel;
    readonly style: MindsetsStyle;
    readonly isDark: boolean;
    readonly plot: PlotBox;
    readonly selectedRegionId: string | undefined;
}

export function appendRegions(svg: SVGSVGElement, options: RegionLayerOptions): void {
    const { model, style, isDark, plot, selectedRegionId } = options;
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    // A style either lets the paper show through between regions or draws an ink outline around
    // each one; the outline is what lets a cartoon or a high-contrast style use loud fills.
    const outline = style.stroke.regionOutline;
    const stroke = outline > 0 ? palette.ink : palette.regionBorder;
    const strokeWidth = outline > 0 ? outline : style.stroke.regionBorder;

    for (const [index, region] of model.regions.entries()) {
        const path = svgElement('path', {
            d: polygonPath(region.boundary, plot),
            fill: regionPaint(model, style, region, index, isDark),
            // The picker's alpha rides the fill only; the border keeps the style's stroke.
            'fill-opacity': regionOpacity(model, style, region, index, isDark),
            stroke,
            'stroke-width': strokeWidth,
            'stroke-linejoin': 'round',
            'data-region': region.id,
        });
        svg.append(path);
    }

    if (selectedRegionId === undefined) {
        return;
    }
    const selected = model.regions.find((region) => region.id === selectedRegionId);
    if (selected === undefined) {
        return;
    }
    const selectionPath = polygonPath(selected.boundary, plot);
    // The dashed line alone is invisible wherever the region's border is the same ink (contrast,
    // toon, de-stijl): a chip-coloured casing under it keeps the selection readable in every style.
    svg.append(
        svgElement('path', {
            d: selectionPath,
            fill: 'none',
            stroke: palette.chip,
            'stroke-width': 5,
            'stroke-linejoin': 'round',
            'data-selection-halo': '',
            'pointer-events': 'none',
        })
    );
    svg.append(
        svgElement('path', {
            d: selectionPath,
            fill: 'none',
            stroke: palette.ink,
            'stroke-width': 2,
            'stroke-linejoin': 'round',
            'stroke-dasharray': '7 5',
            'data-selection': 'region',
            'pointer-events': 'none',
        })
    );
}

export function appendAvoidZones(
    svg: SVGSVGElement,
    model: MindsetsModel,
    style: MindsetsStyle,
    isDark: boolean,
    plot: PlotBox
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    for (const zone of model.avoid) {
        svg.append(
            svgElement('path', {
                d: polygonPath(zone.boundary, plot),
                fill: `url(#${HATCH_ID})`,
                stroke: palette.avoid,
                'stroke-width': 1,
                'stroke-opacity': 0.6,
                'data-avoid': zone.id,
                'pointer-events': 'none',
            })
        );
    }
}
