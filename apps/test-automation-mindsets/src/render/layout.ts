/**
Every number the sheet needs: the plot box, the title band and the description block.

The sheet is a fixed drawing (1200-ish wide) rather than the browser window, so the export is
identical to the screen at any window size. Bands for a title or a description nobody wrote collapse
on an export but stay reserved while editing, so the page does not jump around while it is typed
into.
*/
import { fontSpec, wrapToWidth } from '@repo/svg';

import type { MindsetsModel, PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';

/**
The title's optical top margin as a share of the band. The margin belongs to the band, not to the
type: the band was drawn for a 34 px title whose baseline sat at 62% of it, putting the ink's top at
25%. Anchoring the ink's top there keeps the gap above the glyphs the same at every size, so a
smaller title does not float in air the old one filled. `LAYOUT.margin.top` is 12 rather than 28 for
that reason: `12 + 64 × 0.25` puts the ink's top 28 px below the frame, the sheet's own padding.
*/
export const TITLE_INK_TOP = 0.25;

/**
How far a role's ink rises above its baseline, as a share of its size — the same 0.7 the labels'
vertical centring uses (0.35 above the centre, 0.35 below).
*/
export const INK_ASCENT = 0.7;

/**
The baseline that puts a title's ink top at `TITLE_INK_TOP` of the band: the band is fixed
(`plot.y` and the sheet height do not move), only the type's own height changes. `marginTop` is
`padding − titleSpace × TITLE_INK_TOP`, so the blank above the title's ink is the sheet's own
padding (28 px) in every style.
*/
function titleBaseline(marginTop: number, band: number, size: number): number {
    return marginTop + Math.round(band * TITLE_INK_TOP + size * INK_ASCENT);
}

export interface SheetLayout {
    readonly width: number;
    /**
    The sheet's own content height, without the export's attribution strip.
    */
    readonly frameHeight: number;
    /**
    The full height, including the attribution strip an export reserves below the frame.
    */
    readonly height: number;
    readonly plot: PlotBox;
    readonly titleY: number;
    readonly hasTitle: boolean;
    readonly descriptorTop: number;
    readonly descriptorLines: readonly string[];
    readonly hasDescriptor: boolean;
}

export interface LayoutOptions {
    /**
    The editing canvas keeps room for empty fields; an export drops it.
    */
    readonly isEditing: boolean;
    /**
    An export can also drop a written field; the editing canvas keeps its band regardless.
    */
    readonly shouldIncludeTitle?: boolean;
    readonly shouldIncludeDescription?: boolean;
    /**
    An export reserves a strip below the frame for the attribution URL; the canvas does not.
    */
    readonly shouldDrawAttribution?: boolean;
}

export function layoutSheet(
    model: MindsetsModel,
    style: MindsetsStyle,
    options: LayoutOptions
): SheetLayout {
    const { layout, typography } = style;
    const title = (model.title ?? '').trim();
    const hasTitle = options.isEditing || ((options.shouldIncludeTitle ?? true) && title !== '');
    const titleSpace = hasTitle ? layout.titleSpace : layout.padding;
    const plot: PlotBox = {
        x: layout.margin.left,
        y: layout.margin.top + titleSpace,
        width: layout.plotWidth,
        height: layout.plotHeight,
    };

    const descriptor = model.descriptor ?? '';
    const descriptorLines =
        descriptor.trim() === ''
            ? []
            : wrapToWidth(
                  descriptor,
                  layout.plotWidth,
                  fontSpec(typography.roles.descriptor, typography.fallback)
              );
    const hasDescriptor =
        options.isEditing ||
        ((options.shouldIncludeDescription ?? true) && descriptorLines.length > 0);
    const descriptorTop = plot.y + plot.height + layout.descriptorSpace;
    const contentHeight = hasDescriptor
        ? descriptorTop +
          Math.max(1, descriptorLines.length) * typography.roles.descriptor.lineHeight +
          layout.padding
        : plot.y + plot.height + layout.margin.bottom;

    return {
        width: layout.margin.left + layout.plotWidth + layout.margin.right,
        frameHeight: contentHeight,
        height: contentHeight + (options.shouldDrawAttribution === true ? 18 : 0),
        plot,
        titleY: titleBaseline(layout.margin.top, titleSpace, typography.roles.title.size),
        hasTitle,
        descriptorTop,
        descriptorLines,
        hasDescriptor,
    };
}
