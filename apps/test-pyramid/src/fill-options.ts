/**
 * The per-layer fill menu, as data.
 *
 * Extracted from the toolbar builder so the rules can be tested without a browser: which options a
 * style offers, which one a layer currently shows, and the override-visibility rule that keeps a
 * hatched layer hatchable after the viewer switches to a style with no hatches.
 *
 * Nothing here touches the DOM — the toolbar maps the result onto `<option>` elements.
 */

import type { GeneratorLayer } from './model';
import type { PatternName, PyramidStyle } from './styles/types';

/**
Visible labels for the hatch patterns. Pattern names are data (they travel in the URL), so these
labels are the only human wording the menu adds.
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
default that clears every layer field.
*/
const FILL_VALUE = {
    styleDefault: '',
    color: 'color',
    customGradient: 'grad:custom',
} as const;

const PATTERN_PREFIX = 'pat:';

export interface FillOption {
    readonly value: string;
    readonly label: string;
}

/**
 * Every fill a layer can be switched to in this style.
 *
 * `Style default` and `Custom color` are always offered. A pattern style adds one entry per hatch
 * pattern it ships, de-duplicated because styles list patterns per palette token. A gradient adds
 * `Custom gradient` — the style's own gradients stay the default cycle per layer position, so the
 * menu offers authoring your own stops rather than picking another preset. A layer that already
 * carries an override keeps it visible even when the current style does not offer it, so the
 * override can always be reset: a hatched layer stays hatchable in Cartoon.
 */
export function fillOptionsFor(style: PyramidStyle, layer: GeneratorLayer): FillOption[] {
    const options: FillOption[] = [
        { value: FILL_VALUE.styleDefault, label: 'Style default' },
        { value: FILL_VALUE.color, label: 'Custom color' },
    ];

    if (style.fills.mode === 'pattern') {
        const patternNames = new Set(style.fills.patterns.map((pattern) => pattern.name));
        for (const name of patternNames) {
            options.push({ value: `${PATTERN_PREFIX}${name}`, label: PATTERN_LABELS[name] });
        }
    }

    if ((style.fills.gradients ?? []).length > 0 || layer.gradientColors !== undefined) {
        options.push({ value: FILL_VALUE.customGradient, label: 'Custom gradient' });
    }

    const existingPattern = layer.fillPattern;
    if (
        existingPattern !== undefined &&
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
 * The `<select>` value that shows what the layer actually paints. A hand-picked colour beats an
 * inherited pattern, and an inherited pattern beats gradient stops — the same precedence the
 * renderer resolves fills with.
 */
export function fillSelectionFor(layer: GeneratorLayer): string {
    if (layer.colorCustom === true) {
        return FILL_VALUE.color;
    }
    if (layer.fillPattern !== undefined) {
        return `${PATTERN_PREFIX}${layer.fillPattern}`;
    }
    return layer.gradientColors === undefined ? FILL_VALUE.styleDefault : FILL_VALUE.customGradient;
}
