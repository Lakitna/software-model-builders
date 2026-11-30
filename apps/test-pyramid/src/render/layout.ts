/**
 * Sheet layout for the pyramid renderer: every number the paint passes need — bands, legend column,
 * descriptor block and the caption band — computed once from the model and the style.
 *
 * Split out of `render/index.ts` so that file stays under the size budget; this is a pure move.
 */

import { styleFontSpec as fontSpec, wrapToWidth } from '@repo/svg';
import type { PyramidModel } from '../model';
import { classicStyle } from '../styles/classic';
import type { PyramidStyle } from '../styles/types';
import { SHEET_WIDTH } from '../vocabulary';
import { layerHeightFor, unitFor } from './geometry';
import type { RenderOptions } from './types';

/**
How far a role's ink rises above its baseline, as a share of its size.
*/
const INK_ASCENT = 0.7;

/**
The baseline that keeps a title's ink top at `titleInkTop` of its band. The band owns the optical
margin, not the type: a size change moves the baseline, while `marginTop`, `titleSpace` and the
sheet's geometry stay put.
*/
function titleBaseline(marginTop: number, band: number, size: number, inkTop: number): number {
    return marginTop + Math.round(band * inkTop + size * INK_ASCENT);
}

/**
One legend row: the layer it belongs to, its wrapped notes, and where that block sits.
*/
interface LegendRow {
    readonly index: number;
    readonly layer: PyramidModel['layers'][number];
    readonly notesLines: readonly string[];
    readonly rowY: number;
    readonly blockTop: number;
    readonly blockHeight: number;
}

/**
Everything the section renderers need: the model, the style, and the layout numbers, computed once.
*/
export interface PyramidSheet {
    readonly model: PyramidModel;
    readonly style: PyramidStyle;
    readonly palette: PyramidStyle['canvas']['light'];
    readonly options: RenderOptions;
    readonly isDark: boolean;
    readonly isEditing: boolean;
    readonly layerHeight: number;
    readonly hasTitle: boolean;
    readonly hasDescriptor: boolean;
    readonly hasLegend: boolean;
    readonly legendWidth: number;
    readonly legendGap: number;
    readonly legendX: number;
    readonly legendBottom: number;
    readonly bandsTop: number;
    readonly bandsBottom: number;
    readonly centerX: number;
    readonly totalWidth: number;
    readonly totalHeight: number;
    readonly contentHeight: number;
    readonly titleY: number;
    readonly descriptorTop: number;
    readonly descriptorLines: readonly string[];
    readonly rows: readonly LegendRow[];
}

/**
Whether this model's sheet can draw a legend at all: at least one layer carries notes. The export
rule and the dialog's legend control both read this, so the two cannot drift.
*/
export function hasLegendContent(model: PyramidModel): boolean {
    return model.layers.some((layer) => layer.notes !== '');
}

/**
Whether the title band is drawn: always while editing, and in an export only when it is both
requested and non-empty.
*/
function hasTitleInSheet(model: PyramidModel, options: RenderOptions, isEditing: boolean): boolean {
    return isEditing || ((options.shouldIncludeTitle ?? true) && (model.title ?? '') !== '');
}

/**
Whether the descriptor block is drawn. Hiding it is exactly "as if it were empty".
*/
function hasDescriptorInSheet(
    model: PyramidModel,
    options: RenderOptions,
    isEditing: boolean
): boolean {
    return (
        isEditing || ((options.shouldIncludeDescription ?? true) && (model.descriptor ?? '') !== '')
    );
}

/**
Every number the sheet needs: bands, legend column, descriptor block and the caption band.
*/
export function layoutSheet(model: PyramidModel, options: RenderOptions): PyramidSheet {
    const style = options.style ?? classicStyle;
    const isDark = options.isDark === true;
    const isEditing = options.isEditing === true;
    const palette = isDark ? style.canvas.dark : style.canvas.light;
    const { layers, widths } = model;
    const { layout } = style;
    const unit = unitFor(model, style);
    const layerHeight = layerHeightFor(model, style);

    // Exports (non-editing) drop reserved space for content that isn't there — a bare
    // pyramid must not export with huge empty title/descriptor bands or a full-width
    // empty legend column. The editing canvas keeps the full layout: placeholders need
    // the room, and the page must not jump around while the user types.
    const hasTitle = hasTitleInSheet(model, options, isEditing);
    const hasLegend =
        isEditing || ((options.shouldIncludeLegend ?? true) && hasLegendContent(model));
    // Without a title, keep a symmetric top clearance (one sheet padding) — collapsing it
    // to 0 jams the pyramid's apex against the frame and pulls the labels up with it.
    const titleSpace = hasTitle ? layout.titleSpace : layout.padding;
    const legendWidth = hasLegend ? layout.legendWidth : 0;
    const legendGap = hasLegend ? layout.legendGap : 0;

    const maxUnitWidth = Math.max(1, ...widths);
    const pyramidWidth = maxUnitWidth * unit + 2 * layout.padding;
    const bandsTop = layout.padding + titleSpace;
    const bandsBottom = bandsTop + layers.length * layerHeight;
    const centerX = pyramidWidth / 2;
    const legendX = pyramidWidth + legendGap;

    // Only lay out the legend rows when the column is drawn: with `legendWidth = 0` the
    // notes would wrap against a non-positive width, putting every character on its own
    // line, and `legendBottom` would then inflate `contentHeight` by a whole column of text.
    const rows = hasLegend
        ? layoutLegendRows({ style, layers, layerHeight, bandsTop, legendWidth })
        : [];
    let legendBottom = 0;
    for (const row of rows) {
        legendBottom = Math.max(legendBottom, row.blockTop + row.blockHeight);
    }
    const contentWidth = pyramidWidth + legendGap + legendWidth + layout.padding;
    // The editing canvas pins the sheet to the card's column so the frame meets the card's
    // edges whatever the layer count; a model wider than the column keeps its own width (the
    // card scrolls) instead of clipping. Exports stay content-aware so the legend option can
    // narrow them (`REQ-app-pyr-07`).
    const totalWidth = isEditing ? Math.max(SHEET_WIDTH, contentWidth) : contentWidth;

    // --- Descriptor layout: newlines are explicit breaks, long lines soft-wrap -----------
    const descriptorRole = style.typography.roles.descriptor;
    // descriptorSpace is the gap between the pyramid's bottom edge and the descriptor.
    const descriptorTop = bandsBottom + layout.descriptorSpace;
    // The same predicate also skips the wrap, so a hidden descriptor costs no height.
    const hasDescriptor = hasDescriptorInSheet(model, options, isEditing);
    const descriptorLines = hasDescriptor
        ? wrapToWidth(model.descriptor ?? '', pyramidWidth - 8, fontSpec(style, 'descriptor'))
        : [];
    // The sheet itself: everything the frame (or the implied box) contains.
    const contentHeight = Math.max(
        // Framed styles need breathing room below the descriptor — text must not touch
        // the border (classic keeps its original 6px margin). Without a descriptor, the
        // sheet ends right below the pyramid.
        hasDescriptor
            ? descriptorTop +
                  Math.max(1, descriptorLines.length) * descriptorRole.lineHeight +
                  (style.frame === 'none' ? 6 : 16)
            : bandsBottom + layout.padding,
        legendBottom + layout.padding
    );
    // The export attribution is a caption BELOW the sheet — outside the box holding the
    // model, title, descriptor and notes — so it gets its own band under the content.
    const attributionBand = options.shouldDrawAttribution === true ? 16 : 0;

    return {
        model,
        style,
        palette,
        options,
        isDark,
        isEditing,
        layerHeight,
        hasTitle,
        hasDescriptor,
        hasLegend,
        legendWidth,
        legendGap,
        legendX,
        legendBottom,
        bandsTop,
        bandsBottom,
        centerX,
        totalWidth,
        totalHeight: contentHeight + attributionBand,
        contentHeight,
        titleY: titleBaseline(
            layout.padding,
            layout.titleSpace,
            style.typography.roles.title.size,
            layout.titleInkTop
        ),
        descriptorTop,
        descriptorLines,
        rows,
    };
}

interface LegendRowInputs {
    readonly style: PyramidStyle;
    readonly layers: PyramidModel['layers'];
    readonly layerHeight: number;
    readonly bandsTop: number;
    readonly legendWidth: number;
}

/**
Wrap each layer's notes and centre the block in that layer's band.
*/
function layoutLegendRows(inputs: LegendRowInputs): LegendRow[] {
    const { style, layers, layerHeight, bandsTop, legendWidth } = inputs;
    const notesRole = style.typography.roles.notes;
    return layers.map((layer, index) => {
        // 3% safety factor: canvas measureText can run slightly narrower than SVG text
        // rendering (hinting/kerning), which would otherwise let a line poke past the
        // column edge and out of the viewBox.
        const notesLines = wrapToWidth(
            layer.notes,
            (legendWidth - 8) * 0.97,
            fontSpec(style, 'notes')
        );
        const blockHeight = notesLines.length * notesRole.lineHeight;
        const rowY = bandsTop + index * layerHeight;
        const blockTop = Math.max(rowY + 2, rowY + (layerHeight - blockHeight) / 2);
        return { index, layer, notesLines, rowY, blockTop, blockHeight };
    });
}
