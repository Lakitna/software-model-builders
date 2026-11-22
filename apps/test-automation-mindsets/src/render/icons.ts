/**
The region icons, drawn as paths instead of the original's emoji.

An exported SVG cannot rely on a host emoji font, so every glyph on the sheet is either text in the
style's face or a path. Each icon is line art in a 24 × 24 box, stroked in the style's ink and scaled
to the label; an unknown name draws a dot rather than throwing, which is what lets a model carry a
mindset this file has never heard of.
*/
import { svgElement } from '@repo/svg';

export interface IconOptions {
    readonly cx: number;
    readonly cy: number;
    readonly size: number;
    readonly color: string;
}

const STROKE = 2;

/**
Each entry draws into a 24 × 24 box centred on the origin.
*/
const DRAW: Record<string, (group: SVGGElement) => void> = {
    footprints(group) {
        group.append(
            svgElement('rect', { x: -9, y: -8, width: 7, height: 13, rx: 3.5 }),
            svgElement('rect', { x: 2, y: 0, width: 7, height: 13, rx: 3.5 })
        );
    },
    cherry(group) {
        group.append(
            svgElement('circle', { cx: -4, cy: 6, r: 4.5 }),
            svgElement('circle', { cx: 5, cy: 7, r: 4.5 }),
            svgElement('path', { d: 'M -4 2 C -2 -7 5 -10 9 -10' })
        );
    },
    rocket(group) {
        group.append(
            svgElement('path', { d: 'M 0 -11 C 6 -6 7 1 4 7 L -4 7 C -7 1 -6 -6 0 -11 Z' }),
            svgElement('path', { d: 'M -4 7 L 0 11 L 4 7' }),
            svgElement('path', { d: 'M -2 3 L 2 3' })
        );
    },
    handshake(group) {
        group.append(
            svgElement('circle', { cx: -6, cy: -6, r: 3 }),
            svgElement('circle', { cx: 6, cy: -6, r: 3 }),
            svgElement('path', { d: 'M -11 8 C -11 2 -6 1 -3 4 L 0 6 L 3 4 C 6 1 11 2 11 8' })
        );
    },
    globe(group) {
        group.append(
            svgElement('circle', { cx: 0, cy: 0, r: 9 }),
            svgElement('ellipse', { cx: 0, cy: 0, rx: 4, ry: 9 }),
            svgElement('path', { d: 'M -9 0 L 9 0' })
        );
    },
    'no-entry'(group) {
        group.append(
            svgElement('circle', { cx: 0, cy: 0, r: 9 }),
            svgElement('path', { d: 'M -6 0 L 6 0' })
        );
    },
    arrow(group) {
        group.append(svgElement('path', { d: 'M -8 0 L 6 0 M 1 -6 L 6 0 L 1 6' }));
    },
};

/**
What an unknown icon name draws: a plain dot, so a model may carry a mindset this file has never
heard of and still render.
*/
const FALLBACK_DRAW = (group: SVGGElement): void => {
    group.append(svgElement('circle', { cx: 0, cy: 0, r: 5 }));
};

export function appendIcon(parent: SVGElement, name: string, options: IconOptions): void {
    const scale = options.size / 24;
    const group = svgElement('g', {
        transform: `translate(${String(options.cx)} ${String(options.cy)}) scale(${String(scale)})`,
        fill: 'none',
        stroke: options.color,
        'stroke-width': STROKE,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
    });
    const draw = DRAW[name] ?? FALLBACK_DRAW;
    draw(group);
    parent.append(group);
}
