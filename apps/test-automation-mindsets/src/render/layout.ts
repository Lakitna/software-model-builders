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

export interface SheetLayout {
    readonly width: number;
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
    const height = hasDescriptor
        ? descriptorTop +
          Math.max(1, descriptorLines.length) * typography.roles.descriptor.lineHeight +
          layout.padding
        : plot.y + plot.height + layout.margin.bottom;

    return {
        width: layout.margin.left + layout.plotWidth + layout.margin.right,
        height,
        plot,
        titleY: layout.margin.top + Math.round(titleSpace * 0.62),
        hasTitle,
        descriptorTop,
        descriptorLines,
        hasDescriptor,
    };
}
