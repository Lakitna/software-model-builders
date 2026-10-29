/**
 * The `<defs>` a sheet needs for its fills.
 *
 * Both builders emit the same markup: one hatch tile per patterned shape and one linear gradient per
 * gradient-filled shape, addressed by the shape's index so each shape can carry its own colour or
 * stops. Only the id prefix differs (`pyr-…` / `graph-…`), so it is an argument.
 *
 * *Which* hatch or gradient a shape gets is decided by `@repo/styles`' fill rule; this module only
 * turns two lookups into elements.
 */

import type { FillGradient, FillPattern, StyleFills } from '@repo/styles';

import { patternElement, svgElement } from './svg';

export interface FillDefsOptions {
    /**
    How many shapes the sheet has. Ids run `0`…`count - 1`.
    */
    readonly count: number;
    /**
    Id prefix. The fill strings must be built with the same prefix or they point at nothing.
    */
    readonly prefix: string;
    readonly fills: StyleFills;
    patternAt(index: number): FillPattern | undefined;
    gradientAt(index: number): FillGradient | undefined;
}

/**
Every pattern and gradient element the sheet needs, or `undefined` when it needs none (a solid-only
style), so callers can skip appending an empty `<defs>`.
*/
export function fillDefsElement(options: FillDefsOptions): SVGDefsElement | undefined {
    const { count, prefix, fills } = options;
    const defs = svgElement('defs', {});
    let isAny = false;

    for (let index = 0; index < count; index++) {
        const pattern = options.patternAt(index);
        // `none` means "no hatch", not "an empty hatch": nothing to define for it.
        if (pattern !== undefined && pattern.name !== 'none') {
            isAny = true;
            defs.append(
                patternElement(
                    `${prefix}-pat-${String(index)}`,
                    pattern.name,
                    pattern.color,
                    fills,
                    pattern.scale
                )
            );
        }

        const gradient = options.gradientAt(index);
        if (gradient === undefined) {
            continue;
        }
        isAny = true;
        const element = svgElement('linearGradient', {
            id: `${prefix}-grad-${String(index)}`,
            x1: '0%',
            y1: '0%',
            x2: '100%',
            y2: '100%',
        });
        for (const [stopIndex, color] of gradient.stops.entries()) {
            const percent = Math.round(
                gradient.stops.length === 1 ? 0 : (stopIndex / (gradient.stops.length - 1)) * 100
            );
            element.append(
                svgElement('stop', { offset: `${String(percent)}%`, 'stop-color': color })
            );
        }
        defs.append(element);
    }

    return isAny ? defs : undefined;
}
