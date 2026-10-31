/**
 * The markup harness: builds the three things `REQ-pkg-svg-05` claims, into a real document.
 *
 * Nothing is asserted here — the page only produces the evidence the spec reads:
 * 1. a `<defs>` for three shapes where the middle one has no hatch and two of them share a kind,
 * 2. a frame derived from the caller's bounds,
 * 3. the serialisation of an `<svg>` that lives in a *different realm* (an iframe), which is the
 *    structural check `serializeSvg` uses instead of `instanceof`.
 */

import type { FillGradient, FillPattern, StyleFills } from '@repo/styles';

import { appendFrame, fillDefsElement, serializeSvg } from '../../src/index';

/**
One element the page must provide, narrowed once here so the code below needs no guards of its own.
*/
function required<T extends Element>(
    selector: string,
    isExpected: (element: Element) => element is T
): T {
    const element = document.querySelector(selector);
    if (element === null || !isExpected(element)) {
        throw new TypeError(`the harness page has no ${selector}`);
    }
    return element;
}

const FILLS: StyleFills = {
    mode: 'pattern',
    patterns: [
        { name: 'diag45', color: '#b3455a' },
        { name: 'cross', color: '#2a6df4' },
    ],
    patternSpacing: 10,
    patternStroke: 2,
    patternOpacity: 0.75,
};

const BOUNDS = { width: 200, height: 120 };

const sheet = required(
    '#sheet',
    (element): element is SVGSVGElement => element instanceof SVGSVGElement
);

// 1. One def per shape that needs one: shape 0 hatches, shape 1 ramps, shape 2 does both but its
//    hatch is `none` (the style saying "no hatch here", not an empty hatch).
const defs = fillDefsElement({
    count: 3,
    prefix: 'sheet',
    fills: FILLS,
    patternAt: (index): FillPattern | undefined => {
        if (index === 1) {
            return undefined;
        }
        return index === 2
            ? { name: 'none', color: '#000000' }
            : { name: 'diag45', color: '#b3455a' };
    },
    gradientAt: (index): FillGradient | undefined =>
        index === 0 ? undefined : { angle: 90, stops: ['#ffffff', '#111111'] },
});
if (defs !== undefined) {
    sheet.append(defs);
}

// 2. Geometry comes from the caller: the frame is derived from these bounds, never assumed.
appendFrame(sheet, { bounds: BOUNDS, frame: 'double', stroke: '#123456' });

// 3. An `<svg>` in another document. An `instanceof SVGSVGElement` check would reject this node.
const output = required(
    '#serialized',
    (element): element is HTMLElement => element instanceof HTMLElement
);
const realmFrame = required(
    '#realm',
    (element): element is HTMLIFrameElement => element instanceof HTMLIFrameElement
);

try {
    const foreign = realmFrame.contentDocument?.querySelector('svg');
    if (foreign === null || foreign === undefined) {
        throw new TypeError('the second realm has no svg');
    }
    output.textContent = serializeSvg(foreign);
} catch (error) {
    output.textContent = `ERROR ${error instanceof Error ? error.message : String(error)}`;
}
