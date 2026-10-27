/**
 * DOM helpers for the renderer and the editor. The generic element builders are shared
 * (`@repo/svg`) and re-exported here so `./dom` stays the renderer's one import site; the
 * site; the badge builders below are graph-specific (their palette shape is app domain).
 */
import { svgElement, textElement } from '@repo/svg';

export { SVG_NS, svgElement, textElement } from '@repo/svg';

/**
Every part of a ✕ badge: its circle, the glyph size and the palette it borrows.
*/
export interface RemoveBadgeOptions {
    readonly cx: number;
    readonly cy: number;
    readonly radius: number;
    readonly fontSize: number;
    /**
    Baseline offset below `cy` for the glyph (kept per-badge so sizes match the old layout).
    */
    readonly textOffset: number;
    readonly palette: { background: string; legendSwatchStroke: string; phaseLabel: string };
    readonly attributes: Record<string, string | number>;
}

/**
A hover-revealed circular "✕" button group (used to remove a phase or a legend curve).
*/
export function removeBadge(options: RemoveBadgeOptions): SVGGElement {
    const { cx, cy, radius, fontSize, textOffset, palette, attributes } = options;
    const group = svgElement('g', attributes);
    group.append(
        svgElement('circle', {
            cx,
            cy,
            r: radius,
            fill: palette.background,
            stroke: palette.legendSwatchStroke,
            'stroke-width': 1,
        })
    );
    group.append(
        textElement('✕', {
            x: cx,
            y: cy + textOffset,
            'text-anchor': 'middle',
            fill: palette.phaseLabel,
            'font-size': fontSize,
            'font-weight': 700,
        })
    );
    return group;
}

/**
A white circular "+" affordance (insert point on a curve, add a phase).
*/
export function addBadge(
    cx: number,
    cy: number,
    color: string,
    attributes: Record<string, string | number>
): SVGGElement {
    const group = svgElement('g', attributes);
    group.append(
        svgElement('circle', { cx, cy, r: 9, fill: '#ffffff', stroke: color, 'stroke-width': 2 })
    );
    group.append(
        textElement('+', {
            x: cx,
            y: cy + 4,
            'text-anchor': 'middle',
            fill: color,
            'font-size': 13,
            'font-weight': 700,
            'pointer-events': 'none',
        })
    );
    return group;
}
