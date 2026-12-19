/**
 * Contract tests for the style factory (backs the apps' style assembly — the vocabulary is
 * synthetic on purpose: the factory must work without any app's data or types).
 */
import { describe, expect, it } from 'vitest';

import type {
    ChromeTokens,
    StyleRecipe,
    StyleSeed,
    StyleVocabulary,
    TypographyRole,
} from '../../src/index';
import {
    CHROME_BASE,
    RECIPES,
    STYLE_MENU,
    createStyleFactory,
    createStyleValidator,
    defineStyleVocabulary,
    isStyleId,
    requireStyleValidator,
    withFontUi,
} from '../../src/index';

interface Canvas {
    ground: string;
    ink: string;
}

interface Stroke {
    outline: number;
    separator: number;
}

interface Layout {
    width: number;
    padding: number;
}

interface Roles {
    title: TypographyRole;
    label: TypographyRole;
}

interface Extra {
    shapes: readonly string[];
    count: number;
}

const title: TypographyRole = { family: 'Jost', weight: 500, size: 20 };
const label: TypographyRole = { family: '', weight: 400, size: 14 };

const classicTreatment: StyleRecipe = {
    fills: {
        mode: 'pattern',
        patterns: [{ name: 'diag45', color: '#123456' }],
        patternSpacing: 8,
        patternStroke: 1,
        patternOpacity: 0.5,
    },
    jitter: { amplitude: 1, segmentLength: 20, salt: 3 },
    label: {
        mode: 'chip',
        rx: 4,
        padX: 8,
        height: 28,
        borderWidth: 1,
        shadowOffset: 0,
        haloWidth: 0,
    },
    frame: 'single',
};

const chrome: { light: ChromeTokens; dark: ChromeTokens } = withFontUi(
    CHROME_BASE.classic,
    'fake-ui'
);

const vocabulary: StyleVocabulary<Canvas, Stroke, Layout, Roles, Extra> = defineStyleVocabulary({
    baseLayout: { width: 100, padding: 10 },
    classicTreatment,
    roles: { title, label },
    stroke: { outline: 0, separator: 2 },
    fallback: 'fallback-stack',
    chrome: () => chrome,
    paletteOf: () => ['#000000'],
    textPairList: () => [['title', '#ffffff', '#ffffff']],
});

const defineStyle = createStyleFactory(vocabulary);

const baseSeed: StyleSeed<Canvas, Stroke, Layout, Roles, Extra> = {
    id: 'classic',
    name: 'Classic',
    canvas: { light: { ground: '#ffffff', ink: '#000000' }, dark: { ground: '#000', ink: '#fff' } },
    extra: { shapes: ['a', 'b'], count: 2 },
};

describe('createStyleFactory', () => {
    it('uses the vocabulary classic treatment when the seed names no recipe', () => {
        const style = defineStyle(baseSeed);
        expect(style.fills).toBe(classicTreatment.fills);
        expect(style.label).toBe(classicTreatment.label);
        expect(style.frame).toBe('single');
    });

    it('uses the named recipe when the seed has one', () => {
        const style = defineStyle(
            Object.assign(structuredClone(baseSeed), { id: 'toon', recipe: 'toon' })
        );
        expect(style.fills).toBe(RECIPES.toon.fills);
        expect(style.jitter).toBe(RECIPES.toon.jitter);
    });

    it('merges layout over baseLayout, the seed winning', () => {
        const style = defineStyle(
            Object.assign(structuredClone(baseSeed), { layout: { padding: 40 } })
        );
        expect(style.layout).toEqual({ width: 100, padding: 40 });
    });

    it('merges roles and stroke the same way', () => {
        const seedTitle: TypographyRole = Object.assign(structuredClone(title), { size: 22 });
        const style = defineStyle(
            Object.assign(structuredClone(baseSeed), {
                roles: { title: seedTitle },
                stroke: { separator: 5 },
            })
        );
        expect(style.typography.roles).toEqual({ title: seedTitle, label });
        expect(style.stroke).toEqual({ outline: 0, separator: 5 });
    });

    it('takes the vocabulary chrome verbatim', () => {
        const style = defineStyle(baseSeed);
        expect(style.chrome).toBe(chrome);
    });

    it('spreads the seed extra onto the result', () => {
        const style = defineStyle(baseSeed);
        expect(style.shapes).toEqual(['a', 'b']);
        expect(style.count).toBe(2);
        expect(style.id).toBe('classic');
        expect(style.typography.fallback).toBe('fallback-stack');
        expect(style.typography.fonts).toEqual([]);
    });

    it('keeps the seed fonts when it has some', () => {
        const style = defineStyle(
            Object.assign(structuredClone(baseSeed), { fonts: [['Jost', 500]] })
        );
        expect(style.typography.fonts).toEqual([['Jost', 500]]);
    });
});

describe('RISK-pkg-styles-12 defineStyleVocabulary', () => {
    it('returns a frozen vocabulary', () => {
        expect(Object.isFrozen(vocabulary)).toBe(true);
    });
});

const vocabularyWithoutTextPairList = () => ({
    baseLayout: vocabulary.baseLayout,
    classicTreatment: vocabulary.classicTreatment,
    roles: vocabulary.roles,
    stroke: vocabulary.stroke,
    fallback: vocabulary.fallback,
    chrome: vocabulary.chrome,
    paletteOf: vocabulary.paletteOf,
});

describe('createStyleValidator', () => {
    it('is undefined when the vocabulary supplies neither adapter', () => {
        expect(createStyleValidator(vocabularyWithoutTextPairList(), [])).toBeUndefined();
    });

    it('binds the vocabulary adapters to the shared audit', () => {
        const style = defineStyle(baseSeed);
        const validator = createStyleValidator(vocabulary, [style]);
        expect(validator).toBeDefined();
        if (validator === undefined) {
            throw new Error('validator is missing');
        }
        // White on white: the one pair fails the 7:1 strict-text rule in both themes.
        expect(validator.validateStyle(style, true)).toHaveLength(2);
        expect(validator.validateAllStyles()).toHaveLength(0);
    });
});

describe('requireStyleValidator', () => {
    it('throws when the vocabulary supplies no textPairList', () => {
        const style = defineStyle(baseSeed);
        const bare = vocabularyWithoutTextPairList();
        expect(() => requireStyleValidator(bare, [style])).toThrow(/textPairList/u);
    });

    it('names the styles in the error so the failure points at the app', () => {
        const style = defineStyle(baseSeed);
        const bare = vocabularyWithoutTextPairList();
        expect(() => requireStyleValidator(bare, [style])).toThrow(/classic/u);
    });

    it('returns the bound validator when the vocabulary supplies textPairList', () => {
        const style = defineStyle(baseSeed);
        const validator = requireStyleValidator(vocabulary, [style]);
        expect(validator.validateAllStyles()).toHaveLength(0);
        expect(validator.validateStyle(style, true)).toHaveLength(2);
    });
});

describe('STYLE_MENU', () => {
    it('is the seven ids in the documented order', () => {
        expect(STYLE_MENU).toEqual([
            'classic',
            'draftsman',
            'contrast',
            'toon',
            'de-stijl',
            'unicorn',
            'bartosz',
        ]);
    });

    it('accepts a menu id and rejects anything else', () => {
        expect(isStyleId('de-stijl')).toBe(true);
        expect(isStyleId('nope')).toBe(false);
        expect(isStyleId('')).toBe(false);
    });
});
