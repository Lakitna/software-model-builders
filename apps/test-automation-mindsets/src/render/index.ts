/**
The sheet: one SVG element that is both what the page shows and what an export serializes, so what
you see is what you download.

The drawing order is the reading order: ground, chrome, grid and axes, the regions, the avoid
hatches, the labels, the author's markers, then the words above and below.
*/
import { appendFrame, appendSparkles, svgElement } from '@repo/svg';

import type { MindsetsModel } from '../model';
import type { MindsetsStyle } from '../styles';
import { appendAxes } from './axes';
import { appendAvoidLabels, appendRegionLabels } from './labels';
import { layoutSheet } from './layout';
import { appendMarkers } from './markers';
import { appendPaintDefs } from './paint';
import { appendAvoidZones, appendRegions } from './regions';
import { appendDescriptor, appendTitle } from './title';

export { layoutSheet } from './layout';

/**
What the editor has selected. Both are optional: a sheet is normally drawn with nothing selected.
*/
export interface RenderSelection {
    readonly region?: string;
    readonly marker?: string;
}

export interface RenderOptions {
    readonly style: MindsetsStyle;
    readonly isDark: boolean;
    /**
    Leave the ground out, so an export can carry transparency.
    */
    readonly isTransparent?: boolean;
    /**
    Keep room for an empty title and description and mark them as editable.
    */
    readonly isEditing?: boolean;
    readonly selected?: RenderSelection;
    readonly showAvoidZones?: boolean;
    readonly showRegionLabels?: boolean;
}

export interface RenderResult {
    readonly svg: SVGSVGElement;
    readonly width: number;
    readonly height: number;
}

export function renderSheet(model: MindsetsModel, options: RenderOptions): RenderResult {
    const { style, isDark } = options;
    const isEditing = options.isEditing === true;
    const layout = layoutSheet(model, style, { isEditing });
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const title = (model.title ?? '').trim();

    const svg = svgElement('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: `0 0 ${String(layout.width)} ${String(layout.height)}`,
        width: layout.width,
        height: layout.height,
        role: 'img',
        'aria-label': title === '' ? 'Test automation mindsets' : title,
    });

    svg.append(
        svgElement('rect', {
            x: 0,
            y: 0,
            width: layout.width,
            height: layout.height,
            fill: options.isTransparent === true ? 'none' : palette.background,
        })
    );

    const defs = svgElement('defs', {});
    appendPaintDefs(defs, model, style, isDark);
    svg.append(defs);

    const bounds = { width: layout.width, height: layout.height };
    appendSparkles(svg, { bounds, inset: 8, salt: 3, sparkles: style.sparkles });
    appendFrame(svg, { bounds, frame: style.frame, stroke: palette.ink });

    appendAxes(svg, layout.plot, style, isDark);
    appendRegions(svg, {
        model,
        style,
        isDark,
        plot: layout.plot,
        selectedRegionId: options.selected?.region,
    });

    if (options.showAvoidZones !== false) {
        appendAvoidZones(svg, model, style, isDark, layout.plot);
    }
    if (options.showRegionLabels !== false) {
        appendRegionLabels(svg, model, style, isDark, layout.plot);
        if (options.showAvoidZones !== false) {
            appendAvoidLabels(svg, model, style, isDark, layout.plot);
        }
    }

    appendMarkers(svg, {
        model,
        style,
        isDark,
        plot: layout.plot,
        selectedMarkerId: options.selected?.marker,
    });
    appendTitle(svg, { layout, model, style, isDark, isEditing });
    appendDescriptor(svg, layout, style, isDark, isEditing);

    return { svg, width: layout.width, height: layout.height };
}
