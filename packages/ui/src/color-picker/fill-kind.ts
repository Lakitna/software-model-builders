/**
 * The fill-kind vocabulary: the three tabs the picker can offer, and the pure rules that say which
 * tab a fill implies and which chip stands for it.
 *
 * It is data and lookups only — no DOM, no app access.
 */

import type { FillChip, FillChipGroups } from '@repo/styles';

import type { ColorPickerFills } from './index';

/**
Kinds of fill the picker can offer. `colour` is the custom-colour tab; the other two come from the
style, so they only exist when the app supplies fill data.
*/
export const FILL_TABS = ['color', 'pattern', 'gradient'] as const;
export type FillTab = (typeof FILL_TABS)[number];

export const FILL_TAB_LABELS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern',
    gradient: 'Gradient',
};

/**
What the shared editor below the tabs is editing — the heading that makes it obvious that the
channels tint a hatch rather than the shape behind it.
*/
export const FILL_TAB_HEADINGS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern colour',
    gradient: 'Gradient colour',
};

/**
 * The fill a tab stands for: its own kind's entry, skipping `none` for patterns so a tab click always
 * leaves something visible on the canvas.
 */
export function fillForTab(tab: FillTab, fills: ColorPickerFills): string | undefined {
    if (tab === 'gradient') {
        const firstGradient = fills.chips.gradients.at(0);
        return firstGradient === undefined ? undefined : firstGradient.value;
    }
    if (tab !== 'pattern') {
        return fills.chips.color.value;
    }
    // Picking Pattern on a style-default shape keeps the hatch the style already paints, so the tab
    // changes nothing on screen. Only a style with no hatch of its own needs a guess.
    const { defaultPattern } = fills.chips;
    const styleHatch = defaultPattern === undefined ? undefined : `pat:${defaultPattern}`;
    const matching = fills.chips.patterns.find((chip) => chip.value === styleHatch);
    if (matching !== undefined) {
        return matching.value;
    }
    const firstPattern = fills.chips.patterns.at(0);
    return firstPattern === undefined ? undefined : firstPattern.value;
}

/**
Copy one fills snapshot with new chips (and optionally a new selected value), preserving the
optional pattern/gradient hooks only when the app supplies them.
*/
export function withChips(
    fills: ColorPickerFills,
    chips: FillChipGroups,
    value: string = fills.value
): ColorPickerFills {
    const next: {
        value: string;
        chips: FillChipGroups;
        select: ColorPickerFills['select'];
        selectStop: ColorPickerFills['selectStop'];
        pattern?: ColorPickerFills['pattern'];
        gradient?: ColorPickerFills['gradient'];
    } = {
        value,
        chips,
        select: (nextValue: string, hex: string) => fills.select(nextValue, hex),
        selectStop: (index: number) => {
            fills.selectStop(index);
        },
    };
    if (fills.pattern !== undefined) {
        next.pattern = fills.pattern;
    }
    if (fills.gradient !== undefined) {
        next.gradient = fills.gradient;
    }
    return next;
}

/**
The value to mark as active. `Style default` has no chip of its own in the pattern row, so the hatch
the style paints for this shape stands in for it — otherwise a style-default shape opens with no chip
selected and a preview of some other pattern.
*/
export function activeChipValue(fills: ColorPickerFills | undefined): string | undefined {
    if (fills === undefined) {
        return undefined;
    }
    return fills.value === fills.chips.styleDefault.value &&
        fills.chips.defaultPattern !== undefined
        ? `pat:${fills.chips.defaultPattern}`
        : fills.value;
}

/**
The chip that paints `value` as a hatch, if there is one.
*/
export function hatchChipFor(fills: ColorPickerFills, value: string): FillChip | undefined {
    return fills.chips.patterns.find((chip) => chip.value === value && chip.mask !== undefined);
}

/**
The tab a style-default shape should open on: the kind the **style** paints.
*/
export function firstFillTab(fills: ColorPickerFills): FillTab {
    if (fills.value.startsWith('pat:')) {
        return 'pattern';
    }
    if (fills.value.startsWith('grad:')) {
        return 'gradient';
    }
    return fills.value === fills.chips.styleDefault.value ? fills.chips.defaultKind : 'color';
}
