/**
 * The tab a shape opens the picker on — the rule that used to be an app e2e case looping over three
 * styles. It is pure data (a `StyleFills` in, a tab id out), so all three kinds are cheap to pin in
 * node; the browser tier keeps only the wiring check (the picker really selects that tab on open).
 */
import { type StyleFills, fillChipsFor } from '@repo/styles';
import { describe, expect, it } from 'vitest';

import { firstFillTab } from '../../src/color-picker/fills-panel';

type Chips = ReturnType<typeof fillChipsFor>;

const SHARED = { patternSpacing: 10, patternStroke: 2, patternOpacity: 0.75 } as const;

const SOLID: StyleFills = { ...SHARED, mode: 'solid', patterns: [] };
const PATTERN: StyleFills = {
    ...SHARED,
    mode: 'pattern',
    patterns: [{ name: 'diag45', color: '#b3455a' }],
};
const GRADIENT: StyleFills = {
    ...SHARED,
    mode: 'gradient',
    patterns: [],
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'], angle: 90 }],
};

function chipsOf(fills: StyleFills): Chips {
    return fillChipsFor({
        fills,
        shape: { color: '#3366cc' },
        color: '#3366cc',
        index: 0,
        ink: '#000000',
    });
}

/**
`firstFillTab` only reads the fill state, so a call here would mean the premise is wrong.
*/
function mustNotMutate(): never {
    throw new TypeError('firstFillTab must not touch the fills');
}

function tabOf(chips: Chips, value: string): string {
    return firstFillTab({ value, chips, select: mustNotMutate, selectStop: mustNotMutate });
}

function chipValue(chip: { readonly value: string } | undefined, what: string): string {
    if (chip === undefined) {
        throw new TypeError(`the SOLID style has no ${what} chip`);
    }
    return chip.value;
}

describe('RISK-pkg-ui-10 firstFillTab', () => {
    it('opens a shape that has picked nothing on the kind its style paints', () => {
        const hatched = chipsOf(PATTERN);
        const ramp = chipsOf(GRADIENT);
        const plain = chipsOf(SOLID);

        expect(tabOf(hatched, hatched.styleDefault.value)).toBe('pattern');
        expect(tabOf(ramp, ramp.styleDefault.value)).toBe('gradient');
        // A style with no hatches and no gradients still has a fill of its own: the solid colour.
        expect(tabOf(plain, plain.styleDefault.value)).toBe('color');
    });

    it('follows the fill the shape actually carries', () => {
        const chips = chipsOf(SOLID);
        const hatch = chipValue(chips.patterns.at(0), 'pattern');
        const gradient = chipValue(chips.gradients.at(0), 'gradient');

        expect(tabOf(chips, hatch)).toBe('pattern');
        expect(tabOf(chips, gradient)).toBe('gradient');
        expect(tabOf(chips, chips.color.value)).toBe('color');
    });
});
