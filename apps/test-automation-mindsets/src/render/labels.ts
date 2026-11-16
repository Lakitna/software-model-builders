/**
Region and avoid labels: a vector icon beside the name, drawn through the shared label treatment so
each style keeps its own chip, bubble or halo.

Two rules are here rather than in the data. A label block is kept inside the plane, because the two
narrow bands sit against the axis and their chips would otherwise be drawn over the tick words. And an
avoid label wears the style's chip with the warning colour as its text: red on a hatch is unreadable,
and a bare red word reads as a sixth mindset.
*/
import { drawLabel, fontSpec, svgElement, textWidth } from '@repo/svg';

import { toScreenX, toScreenY, type MindsetsModel, type PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';
import { appendIcon } from './icons';

/**
How far a label block keeps away from the plane's edge.
*/
const EDGE_INSET = 4;

interface IconLabelOptions {
    readonly icon: string;
    readonly text: string;
    readonly anchorX: number;
    readonly anchorY: number;
    readonly style: MindsetsStyle;
    readonly palette: MindsetsStyle['canvas']['light'];
    readonly plot: PlotBox;
    readonly iconColor: string;
    readonly textColor: string;
    /**
    Editable labels carry the same hooks the title does, so a click starts the inline editor.
    */
    readonly editAttributes?: Record<string, string>;
    /**
    The region this label belongs to. Set on the group, so the icon, the chip and the text all
    resolve to the same region when the pointer lands on any of them.
    */
    readonly regionId?: string;
}

/**
Icon plus text, centred as one block on the anchor and clamped into the plane.
*/
function appendIconLabel(svg: SVGSVGElement, options: IconLabelOptions): void {
    const { icon, text, anchorY, style, palette, plot, iconColor, textColor } = options;
    const role = style.typography.roles.regionLabel;
    const spec = fontSpec(role, style.typography.fallback);
    const textWide = textWidth(text, spec);
    const total = style.layout.iconSize + style.layout.labelGap + textWide;
    const half = total / 2;

    const centerX = Math.min(
        Math.max(options.anchorX, plot.x + half + EDGE_INSET),
        plot.x + plot.width - half - EDGE_INSET
    );
    const iconCx = centerX - half + style.layout.iconSize / 2;
    const textCx = centerX - half + style.layout.iconSize + style.layout.labelGap + textWide / 2;
    const textY = anchorY + role.size * 0.35;

    // One group per label: a press on the icon, the chip or the text is a press on the region.
    const group = svgElement(
        'g',
        options.regionId === undefined ? {} : { 'data-region-label': options.regionId }
    );
    svg.append(group);

    appendIcon(group, icon, {
        cx: iconCx,
        cy: anchorY,
        size: style.layout.iconSize,
        color: iconColor,
    });

    drawLabel(group, {
        text,
        centerX: textCx,
        textY,
        role,
        fallback: style.typography.fallback,
        treatment: style.label,
        colors: {
            haloText: textColor,
            halo: palette.chip,
            chip: palette.chip,
            chipStroke: palette.chipStroke,
            chipText: textColor,
            // `drawLabel` strokes a non-`chip` box with `colors.ink`, and a plate's edge is this
            // app's `chipStroke` token; every other mode keeps the plane ink.
            ink: style.label.mode === 'plate' ? palette.chipStroke : palette.ink,
        },
        textAttributes: options.editAttributes ?? {},
        boxAttributes: {},
    });
}

export function appendRegionLabels(
    svg: SVGSVGElement,
    model: MindsetsModel,
    style: MindsetsStyle,
    isDark: boolean,
    plot: PlotBox
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    for (const region of model.regions) {
        appendIconLabel(svg, {
            icon: region.icon,
            text: region.label,
            anchorX: toScreenX(region.anchor.x, plot),
            anchorY: toScreenY(region.anchor.y, plot),
            style,
            palette,
            plot,
            iconColor: palette.regionLabel,
            textColor: palette.chipText,
            regionId: region.id,
            editAttributes: {
                'data-edit-field': 'region-label',
                'data-region-id': region.id,
            },
        });
    }
}

export function appendAvoidLabels(
    svg: SVGSVGElement,
    model: MindsetsModel,
    style: MindsetsStyle,
    isDark: boolean,
    plot: PlotBox
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    for (const zone of model.avoid) {
        appendIconLabel(svg, {
            icon: 'no-entry',
            text: 'Avoid',
            anchorX: toScreenX(zone.anchor.x, plot),
            anchorY: toScreenY(zone.anchor.y, plot),
            style,
            palette,
            plot,
            iconColor: palette.avoid,
            textColor: palette.avoid,
        });
    }
}
