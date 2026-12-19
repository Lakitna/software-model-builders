/**
The sheet: one SVG element that is both what the page shows and what an export serializes, so what
you see is what you download.

The drawing order is the reading order: ground, chrome, grid and axes, the regions, the avoid
hatches, the labels, the author's markers, then the words above and below.
*/
import { appendFrame, appendSparkles, svgElement } from '@repo/svg';

import type { MindsetsModel } from '../model';
import { viewOf } from '../model';
import type { MindsetsStyle } from '../styles';
import { appendAttribution } from './attribution';
import { appendAxes, appendScaleBreaks } from './axes';
import { appendAvoidLabels, appendRegionLabels } from './labels';
import { layoutSheet } from './layout';
import { appendMarkers } from './markers';
import { appendPaintDefs } from './paint-defs';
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
    /**
    An export can drop the title or description band; the editing canvas keeps both.
    */
    readonly shouldIncludeTitle?: boolean;
    readonly shouldIncludeDescription?: boolean;
    /**
    Draw the builder's URL in a strip below the frame. Exports set it; the editing canvas does not.
    */
    readonly shouldDrawAttribution?: boolean;
    readonly selected?: RenderSelection;
}

export interface RenderResult {
    readonly svg: SVGSVGElement;
    readonly width: number;
    readonly height: number;
}

export function renderSheet(model: MindsetsModel, options: RenderOptions): RenderResult {
    const { style, isDark } = options;
    const isEditing = options.isEditing === true;
    const layout = layoutSheet(model, style, {
        isEditing,
        shouldIncludeTitle: options.shouldIncludeTitle,
        shouldIncludeDescription: options.shouldIncludeDescription,
        shouldDrawAttribution: options.shouldDrawAttribution,
    });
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
    appendFrame(svg, {
        bounds: { width: layout.width, height: layout.frameHeight },
        frame: style.frame,
        stroke: palette.ink,
    });

    appendAxes(svg, layout.plot, style, isDark);
    appendRegions(svg, {
        model,
        style,
        isDark,
        plot: layout.plot,
        selectedRegionId: options.selected === undefined ? undefined : options.selected.region,
    });

    // The view toggles ride in the payload, so a shared link shows the sheet its author was reading
    // and an export cannot disagree with the screen.
    const view = viewOf(model);
    if (view.avoidZones) {
        appendAvoidZones(svg, model, style, isDark, layout.plot);
    }
    // The unit changes sit above the fills, so the scale is legible whatever is painted under it.
    appendScaleBreaks(svg, layout.plot, style, isDark);
    if (view.regionLabels) {
        appendRegionLabels(svg, model, style, isDark, layout.plot);
        if (view.avoidZones) {
            appendAvoidLabels(svg, model, style, isDark, layout.plot);
        }
    }

    appendMarkers(svg, {
        model,
        style,
        isDark,
        plot: layout.plot,
        bounds: { width: layout.width, height: layout.height },
        selectedMarkerId: options.selected === undefined ? undefined : options.selected.marker,
    });
    appendTitle(svg, { layout, model, style, isDark, isEditing });
    appendDescriptor(svg, layout, style, isDark, isEditing);
    if (options.shouldDrawAttribution === true) {
        appendAttribution(svg, layout, style, palette);
    }

    return { svg, width: layout.width, height: layout.height };
}
