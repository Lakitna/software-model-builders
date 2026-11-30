/**
The region icons, drawn as paths instead of the original's emoji.

An exported SVG cannot rely on a host emoji font, so every glyph on the sheet is either text in the
style's face or a path. Each icon is line art in a 24 × 24 box, stroked in the colour its caller
passes — the label's text colour when it sits on a ground, the plane ink when it does not — and
scaled to the label; an unknown name draws a dot rather than throwing, which is what lets a model
carry a mindset this file has never heard of.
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
A footprint outline — the ball and toes at the top are the widest part, the instep below them the
narrowest, the heel rounded — with its ball and heel lines, drawn in local coordinates.
*/
const FOOT_SOLE =
    'M -3.4 -8.8 C -1.4 -9.6 1.4 -9.6 3.4 -8.8 C 4.6 -7.8 5 -6.2 4.8 -4.8 ' +
    'C 4.6 -2.6 3.6 -0.8 2.6 0.4 C 2.2 1 2.2 1.6 2.6 3.2 C 3.0 5 3.4 4.4 3.4 5.4 ' +
    'C 3.4 7.4 2.4 8.8 0.6 9 C -1.4 9.2 -3 8.6 -3.3 6.8 C -3.6 5 -3.6 4.4 -3.2 3.4 ' +
    'C -2.6 1.8 -2.2 0.6 -2.8 -0.8 C -3.2 -2 -4.6 -3.2 -5 -4.8 ' +
    'C -5.4 -6.4 -4.6 -8 -3.4 -8.8 Z';
const FOOT_BALL = 'M -4.9 -5 C -1.7 -5.9 1.7 -5.9 4.9 -5';
const FOOT_HEEL = 'M -1.6 5.4 L 1.6 5.4';

/**
Each entry draws into a 24 × 24 box centred on the origin.
*/
const DRAW: Record<string, (group: SVGGElement) => void> = {
    footprints(group) {
        // Two prints, one a step ahead of the other, mirrored so the big toes face inwards.
        for (const transform of ['translate(-5 -1.5)', 'translate(5 1.5) scale(-1 1)']) {
            group.append(
                svgElement('path', { d: FOOT_SOLE, transform }),
                svgElement('path', { d: FOOT_BALL, transform }),
                svgElement('path', { d: FOOT_HEEL, transform })
            );
        }
    },
    cherry(group) {
        // Two fruit, one forked stem and one leaf.
        group.append(
            svgElement('circle', { cx: -4, cy: 5, r: 4 }),
            svgElement('circle', { cx: 5, cy: 6, r: 4 }),
            svgElement('path', { d: 'M -4 1 C -4 -4 -1 -8 4 -9' }),
            svgElement('path', { d: 'M 5 2 C 5 -3 4 -6 4 -9' }),
            svgElement('path', { d: 'M 4 -9 C 6 -12 10 -11 10 -8 C 7 -7 5 -8 4 -9 Z' })
        );
    },
    rocket(group) {
        // Nose cone, two swept fins, round window.
        group.append(
            svgElement('path', {
                d: 'M 0 -11 C 4.5 -7 5.5 -2 4.5 3 L -4.5 3 C -5.5 -2 -4.5 -7 0 -11 Z',
            }),
            svgElement('path', { d: 'M -4.5 0 C -7.5 2 -8.5 5.5 -8.5 8 L -4.5 5' }),
            svgElement('path', { d: 'M 4.5 0 C 7.5 2 8.5 5.5 8.5 8 L 4.5 5' }),
            svgElement('circle', { cx: 0, cy: -2.5, r: 2 })
        );
    },
    handshake(group) {
        // A team mark: two people, the second standing behind and higher. The model's name stays
        // `handshake` for the payload, but a clasp could not read at 22 px.
        group.append(
            svgElement('circle', { cx: -3.6, cy: -2.4, r: 3 }),
            svgElement('path', {
                d: 'M -8 8.4 C -8 4.4 -6 1.6 -3.6 0.6 C -1.2 1.6 0.8 4.4 0.8 8.4',
            }),
            svgElement('circle', { cx: 3.2, cy: -6, r: 2.7 }),
            svgElement('path', {
                d: 'M 0.2 8.4 C 0.8 3.6 2 0.2 3.2 -3.3 C 4.6 0 6 4 6.4 8.4',
            })
        );
    },
    globe(group) {
        // Sphere, one meridian and the equator: the canonical globe mark, legible at 22 px.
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
