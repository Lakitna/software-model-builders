/**
 * Domain-free SVG element builders and serialization. Everything here knows about
 * SVG, nothing about pyramids or graphs: element creation, coordinate rounding, standalone
 * document serialization, the sparkle star path and the hatch-pattern tile.
 */
import type { PatternName, StyleFills } from '@repo/styles';

export const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * A point in sheet coordinates. Both builders' geometry runs on this shape.
 */
export interface Pt {
    x: number;
    y: number;
}

export function svgElement<Tag extends keyof SVGElementTagNameMap>(
    tag: Tag,
    attributes: Record<string, string | number>
): SVGElementTagNameMap[Tag] {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, String(value));
    }
    return element;
}

export function textElement(
    content: string,
    attributes: Record<string, string | number>
): SVGTextElement {
    const element = svgElement('text', attributes);
    element.textContent = content;
    return element;
}

/**
 * Round to 2 decimals — keeps serialized paths stable and compact.
 */
export const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface SerializeOptions {
    /**
     * `@font-face` CSS (with data-URI sources) inlined as a <style> child so the exported
     * SVG renders with the style's fonts anywhere, offline. Build it with
     * `embeddedFontFaceCss()` from `@repo/fonts`.
     */
    embedFontCss?: string;
}

/**
True for an `<svg>` root node in any document (a realm-independent structural check).
*/
function isSvgRoot(node: Node): node is SVGSVGElement {
    // 1 === Node.ELEMENT_NODE, spelled out so the check does not depend on a global. `nodeName`
    // is lowercase for SVG elements in an HTML document and in a standalone SVG document alike.
    return node.nodeType === 1 && node.nodeName.toLowerCase() === 'svg';
}

/**
Serialize an SVG element into a standalone SVG document string.
*/
export function serializeSvg(svg: SVGSVGElement, options: SerializeOptions = {}): string {
    const clone = svg.cloneNode(true);
    if (!isSvgRoot(clone)) {
        throw new TypeError('serializeSvg expects an SVG document element');
    }
    clone.setAttribute('xmlns', SVG_NS);
    const viewBox = clone.getAttribute('viewBox')?.trim().split(/\s+/u).map(Number) ?? [];
    if (viewBox.length === 4 && viewBox[2] > 0) {
        clone.setAttribute('width', String(viewBox[2]));
        clone.setAttribute('height', String(viewBox[3]));
    }
    if (options.embedFontCss !== undefined) {
        const styleElement = document.createElementNS(SVG_NS, 'style');
        styleElement.setAttribute('type', 'text/css');
        styleElement.textContent = options.embedFontCss;
        clone.insertBefore(styleElement, clone.firstChild);
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

/**
Four-point sparkle star centered on (cx, cy) with arm length s.
*/
export function sparkleStar(cx: number, cy: number, s: number): string {
    const k = s * 0.22;
    return (
        `M${String(round2(cx))} ${String(round2(cy - s))} L${String(round2(cx + k))} ${String(round2(cy - k))} ` +
        `L${String(round2(cx + s))} ${String(round2(cy))} L${String(round2(cx + k))} ${String(round2(cy + k))} ` +
        `L${String(round2(cx))} ${String(round2(cy + s))} L${String(round2(cx - k))} ${String(round2(cy + k))} ` +
        `L${String(round2(cx - s))} ${String(round2(cy))} L${String(round2(cx - k))} ${String(round2(cy - k))} Z`
    );
}

/**
One hatch tile, addressed by a per-shape id so each layer/curve can carry its own color.

`scale` multiplies the tile spacing — and only the spacing, never the stroke — so a bigger shape can
keep the hatch legible without the lines getting heavier.
 */
export function patternElement(
    id: string,
    name: PatternName,
    color: string,
    fills: StyleFills,
    scale = 1
): SVGPatternElement {
    const s = fills.patternSpacing * scale;
    const w = fills.patternStroke;
    const op = fills.patternOpacity;
    const pattern = svgElement('pattern', {
        id,
        width: s,
        height: s,
        patternUnits: 'userSpaceOnUse',
    });
    if (name === 'dots') {
        pattern.append(
            svgElement('circle', {
                cx: s / 2,
                cy: s / 2,
                r: Math.max(1, w * 1.1),
                fill: color,
                opacity: op,
            })
        );
    } else {
        const spacing = String(s);
        const halfNeg = String(-s / 2);
        const halfPos = String(s / 2);
        const oneAndHalf = String(s * 1.5);
        const d45 = `M0 ${spacing} L${spacing} 0 M${halfNeg} ${halfPos} L${halfPos} ${halfNeg} M${halfPos} ${oneAndHalf} L${oneAndHalf} ${halfPos}`;
        const d135 = `M0 0 L${spacing} ${spacing} M${halfNeg} ${halfPos} L${halfPos} ${oneAndHalf} M${halfPos} ${halfNeg} L${oneAndHalf} ${halfPos}`;
        const dH = `M0 ${halfPos} L${spacing} ${halfPos}`;
        let d: string;
        switch (name) {
            case 'none': {
                // No pattern: an empty path renders nothing, which is what `none` means.
                d = '';
                break;
            }
            case 'diag45': {
                d = d45;
                break;
            }
            case 'diag-45': {
                d = d135;
                break;
            }
            case 'cross': {
                d = `${d45} ${d135}`;
                break;
            }
            case 'horizontal': {
                d = dH;
                break;
            }
            default: {
                // Unreachable: the switch covers every pattern name. Kept so a new pattern fails
                // loudly here instead of silently drawing nothing.
                throw new Error('Unhandled pattern');
            }
        }
        pattern.append(
            svgElement('path', { d, stroke: color, 'stroke-width': w, opacity: op, fill: 'none' })
        );
    }
    return pattern;
}
