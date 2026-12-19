/**
 * The per-shape fill menu, as data.
 *
 * Every builder offers the same choices in the same order, so the menu is defined once here and both
 * editors map it onto their own controls. Keeping it out of a DOM module means the rules can be
 * unit-tested without a browser: which options a style offers, which one a shape currently shows, and
 * the override-visibility rule that keeps a hatched shape hatchable after the viewer switches to a
 * style with no hatches.
 */

import { parseHex, toHex } from './color';
import type { ShapeFill } from './fills';
import { gradientForShape } from './fills';
import type { PatternName, StyleFills } from './types';

/**
Visible labels for the hatch patterns. Pattern names are data (they travel in the URL), so these
labels are the only human wording the menu adds. `none` stays in the register because a style uses it
to say "no hatch at this position" and because stored models may still carry it — it is never offered
as a fill: transparency is a first-class control (the alpha row), so "no fill" is not a pattern.
*/
export const PATTERN_LABELS: Record<PatternName, string> = {
    none: 'Plain (no fill)',
    diag45: 'Diagonal hatch',
    'diag-45': 'Reverse diagonal hatch',
    cross: 'Cross hatch',
    dots: 'Dots',
    horizontal: 'Horizontal lines',
};

/**
The `<select>` values. Empty string means "no override — follow the style", which is why it is the
default that clears every shape field.
*/
export const FILL_VALUE = {
    styleDefault: '',
    color: 'color',
    customGradient: 'grad:custom',
} as const;

export const PATTERN_PREFIX = 'pat:';
export const GRADIENT_PREFIX = 'grad:';
export const CUSTOM_GRADIENT = `${GRADIENT_PREFIX}custom`;

/**
Narrow `unknown` to a hatch name. The labels are the register of what exists, so a name that is not
in there cannot be offered or parsed.
*/
export function isPatternName(value: unknown): value is PatternName {
    return typeof value === 'string' && Object.hasOwn(PATTERN_LABELS, value);
}

export interface FillOption {
    readonly value: string;
    readonly label: string;
}

/**
 * Every fill a shape can be switched to in this style.
 *
 * `Style default` and `Custom color` are always offered. A pattern style adds one entry per hatch it
 * ships, de-duplicated because styles list patterns per palette token. `Custom gradient` is always
 * offered too — a style that ships no gradients must not lock the user out of authoring one, and a
 * shape that already carries stops can always get back to them. The style's own gradients are not
 * menu entries: they are chips in the picker's Gradient tab. A shape that already carries an
 * override keeps it visible even when the current style does not offer it, so the override can
 * always be reset: a hatched shape stays hatchable after switching to a style with no hatches.
 */
export function fillOptionsFor(fills: StyleFills, shape: ShapeFill): FillOption[] {
    const options: FillOption[] = [
        { value: FILL_VALUE.styleDefault, label: 'Style default' },
        { value: FILL_VALUE.color, label: 'Custom color' },
    ];

    if (fills.mode === 'pattern') {
        const patternNames = new Set(fills.patterns.map((pattern) => pattern.name));
        for (const name of patternNames) {
            // `none` is the style saying "no hatch here", not a look the user can pick.
            if (name !== 'none') {
                options.push({ value: `${PATTERN_PREFIX}${name}`, label: PATTERN_LABELS[name] });
            }
        }
    }

    // Never limit what can be authored: `Custom gradient` is offered whatever the style ships, so a
    // gradient-free style still has a way into the Gradient tab.
    options.push({ value: FILL_VALUE.customGradient, label: 'Custom gradient' });

    const existingPattern = shape.fillPattern;
    if (
        existingPattern !== undefined &&
        existingPattern !== 'none' &&
        options.every((option) => option.value !== `${PATTERN_PREFIX}${existingPattern}`)
    ) {
        options.push({
            value: `${PATTERN_PREFIX}${existingPattern}`,
            label: PATTERN_LABELS[existingPattern],
        });
    }

    return options;
}

/**
 * The `<select>` value that shows what the shape actually paints. A hand-picked colour beats an
 * inherited pattern, and a hatch beats gradient stops — the same precedence the renderer resolves
 * fills with.
 */
export function fillSelectionFor(shape: ShapeFill): string {
    if (shape.colorCustom === true) {
        return FILL_VALUE.color;
    }
    if (shape.fillPattern !== undefined) {
        return `${PATTERN_PREFIX}${shape.fillPattern}`;
    }
    return shape.gradientColors === undefined ? FILL_VALUE.styleDefault : FILL_VALUE.customGradient;
}

/**
 * The fill a menu value stands for, as a patch to apply to the shape. Central so an editor never
 * re-implements the value vocabulary — and so the two editors cannot drift apart.
 */
export type FillChoice =
    | { readonly kind: 'styleDefault' }
    | { readonly kind: 'customColor' }
    | { readonly kind: 'pattern'; readonly name: PatternName }
    | { readonly kind: 'customGradient' }
    | { readonly kind: 'styleGradient'; readonly index: number };

export function fillChoiceOf(value: string): FillChoice | undefined {
    if (value === FILL_VALUE.styleDefault) {
        return { kind: 'styleDefault' };
    }
    if (value === FILL_VALUE.color) {
        return { kind: 'customColor' };
    }
    if (value === CUSTOM_GRADIENT) {
        return { kind: 'customGradient' };
    }
    if (value.startsWith(PATTERN_PREFIX)) {
        const name: unknown = value.slice(PATTERN_PREFIX.length);
        return isPatternName(name) ? { kind: 'pattern', name } : undefined;
    }
    if (value.startsWith(GRADIENT_PREFIX)) {
        // `grad:<index>` picks one of the style's own gradients; anything else is not a fill.
        const index = Number(value.slice(GRADIENT_PREFIX.length));
        return Number.isSafeInteger(index) && index >= 0
            ? { kind: 'styleGradient', index }
            : undefined;
    }
    return undefined;
}

/**
A shape an editor is allowed to mutate: the writable twin of `ShapeFill`, whose fields are all
`readonly` because they are the *read* side of the contract. Applying a fill choice is a mutation —
it assigns the chosen fields and `delete`s the ones the choice does not describe — so it needs this
shape, and every builder's own layer/curve type satisfies it structurally.
*/
export interface MutableShapeFill {
    color: string;
    colorCustom?: boolean;
    fillPattern?: PatternName;
    patternColor?: string;
    patternScale?: number;
    gradientColors?: string[];
    gradientAngle?: number;
    opacity?: number;
}

export interface FillChoiceContext {
    readonly fills: StyleFills;
    /**
    The shape's position in the style's cycle: seeds a custom gradient from the style's own.
    */
    readonly index: number;
    /**
    The colour the picker is showing at the moment of the click. A colour or hatch choice stores it,
    so the fill the picker previewed and the fill the shape paints cannot disagree.
    */
    readonly colour: string;
    /**
    The active theme's ink: the last-resort hatch colour, exactly as the renderer resolves it.
    */
    readonly ink: string;
}

/**
 * Perform one fill-menu choice on a shape — the single transition every builder runs, so a layer and
 * a curve cannot drift apart.
 *
 * Every choice starts from "no explicit hatch, no explicit stops", because a choice replaces the
 * previous one; each branch then sets what it stands for. Two fields belong to the kind that owns
 * them and are dropped when the shape leaves it: `patternScale` to a hatch, `gradientAngle` to a
 * ramp. The caller repaints and hands the chips back; this only touches the model.
 */
export function applyFillChoiceToShape(
    shape: MutableShapeFill,
    choice: FillChoice,
    context: FillChoiceContext
): void {
    // The chip resolves the ramp on the shape the click reads: an explicit hatch is cleared by every
    // choice, so a custom-gradient press must seed from the same shape the chip previewed.
    const shownGradient =
        choice.kind === 'customGradient'
            ? gradientForShape(
                  context.fills,
                  Object.assign(structuredClone(shape), { fillPattern: undefined }),
                  context.index
              )
            : undefined;
    delete shape.fillPattern;
    delete shape.gradientColors;
    switch (choice.kind) {
        case 'styleDefault': {
            delete shape.colorCustom;
            break;
        }
        case 'customColor': {
            // Paint the colour the picker is showing, not whatever the shape carried before: the
            // chip the user pressed showed that colour.
            shape.colorCustom = true;
            shape.color = context.colour;
            break;
        }
        case 'pattern': {
            // The same rule for a hatch: the colour the picker previewed in the tile is the colour
            // the hatch paints.
            shape.fillPattern = choice.name;
            shape.patternColor = context.colour;
            delete shape.colorCustom;
            break;
        }
        case 'customGradient': {
            // Seed from what the shape shows now, so switching to custom never changes the look —
            // it just unlocks the stops. A style that ships no gradients has nothing to inherit, so
            // the seed is the one the popover displayed.
            const current = shownGradient;
            shape.gradientColors = [
                ...(current === undefined ? gradientSeedStops(context.colour) : current.stops),
            ];
            delete shape.colorCustom;
            break;
        }
        case 'styleGradient': {
            // `.at()` keeps "this style may not ship that many gradients" representable.
            const gradient = (context.fills.gradients ?? []).at(choice.index);
            if (gradient !== undefined) {
                shape.gradientColors = [...gradient.stops];
            }
            delete shape.colorCustom;
            break;
        }
        default: {
            // Unreachable: `FillChoice` is a closed union. Kept so a new kind fails loudly here
            // instead of silently clearing the shape's fill.
            throw new Error('Unhandled fill choice');
        }
    }
    // A density belongs to the hatch that is painted: leaving Pattern drops it, while switching
    // hatch to hatch keeps it, so the picker's Scale row stays where the user put it.
    if (choice.kind !== 'pattern') {
        delete shape.patternScale;
    }
    // An angle belongs to the ramp it describes: leaving Gradient drops it.
    if (choice.kind !== 'customGradient' && choice.kind !== 'styleGradient') {
        delete shape.gradientAngle;
    }
}

/**
A gradient needs two different stops to read as one, and a style may ship none. The seed is then the
shape's own colour plus a shade of it, so `Custom gradient` visibly changes the shape on the first
click instead of waiting for the user to hunt for a second stop.
*/
export function gradientSeedStops(color: string): readonly string[] {
    const parsed = parseHex(color);
    if (parsed === undefined) {
        return [color, color];
    }
    // Halfway to the far end of the scale: dark colours lighten, light colours darken.
    const isDark = (parsed.r * 299 + parsed.g * 587 + parsed.b * 114) / 1000 < 128;
    const target = isDark ? 255 : 0;
    const mix = (channel: number): number => Math.round((channel + target) / 2);
    return [color, toHex({ r: mix(parsed.r), g: mix(parsed.g), b: mix(parsed.b), a: 1 })];
}
