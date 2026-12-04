/**
Pins the one fill-wire rule both model parsers now share: what a shape may carry, and what of it is
actually stored. A loosened validator here would accept a payload the model's own writers never
produce; a loosened encoder would grow every shared URL.
*/
import { describe, expect, it } from 'vitest';

import { readShapeFillFields, shapeFillOverrides } from '../../src/index';

describe('RISK-pkg-builder-03 readShapeFillFields', () => {
    it('accepts a shape with no fill overrides', () => {
        // `toEqual`, not `toStrictEqual`: the fields are present-but-undefined, which means the same
        // thing to a parser and keeps the encoder's `!== undefined` checks readable.
        expect(readShapeFillFields({})).toEqual({});
    });

    it('accepts every field the vocabulary defines', () => {
        const fields = readShapeFillFields({
            colorCustom: true,
            fillPattern: 'diag45',
            patternColor: '#AABBCC',
            patternScale: 2,
            gradientColors: ['#000000', '#ffffff'],
            gradientAngle: 90,
        });
        expect(fields).toStrictEqual({
            colorCustom: true,
            fillPattern: 'diag45',
            patternColor: '#AABBCC',
            patternScale: 2,
            gradientColors: ['#000000', '#ffffff'],
            gradientAngle: 90,
        });
    });

    it('rejects the whole shape when one present field is malformed', () => {
        const malformed = [
            { colorCustom: 'yes' },
            { fillPattern: 'zigzag' },
            { patternColor: '#abc' },
            { patternScale: '2' },
            { gradientColors: ['#000000'] },
            { gradientColors: ['#000000', 'red'] },
            { gradientAngle: '45' },
        ];
        for (const entry of malformed) {
            expect(readShapeFillFields(entry)).toBeUndefined();
        }
    });

    it('ignores fields that belong to the builder, not the fill', () => {
        // A layer adds `label`/`opacity`, a curve adds `points`; neither is this package's business.
        expect(readShapeFillFields({ label: 'Apex', opacity: 0.5, points: [] })).toEqual({});
    });
});

describe('RISK-pkg-builder-03 shapeFillOverrides', () => {
    it('stores nothing it does not have to', () => {
        expect(shapeFillOverrides({})).toStrictEqual({});
        // `false` is the absent case, and a scale of 1 is the style's own density.
        expect(shapeFillOverrides({ colorCustom: false, patternScale: 1 })).toStrictEqual({});
    });

    it('lower-cases the colours it stores', () => {
        expect(
            shapeFillOverrides({ patternColor: '#AABBCC', gradientColors: ['#FFFFFF', '#000000'] })
        ).toStrictEqual({ patternColor: '#aabbcc', gradientColors: ['#ffffff', '#000000'] });
    });

    it('clamps the hatch density to the styled bounds', () => {
        expect(shapeFillOverrides({ patternScale: 9 }).patternScale).toBe(3);
        expect(shapeFillOverrides({ patternScale: 0.1 }).patternScale).toBe(0.5);
    });

    it('writes a direction only when stops exist', () => {
        expect(shapeFillOverrides({ gradientAngle: 90 })).toStrictEqual({});
        expect(
            shapeFillOverrides({ gradientColors: ['#000000', '#ffffff'], gradientAngle: 90 })
        ).toStrictEqual({
            gradientColors: ['#000000', '#ffffff'],
            gradientAngle: 90,
        });
    });

    it('elides the default diagonal, which is what an old model already means', () => {
        expect(
            shapeFillOverrides({ gradientColors: ['#000000', '#ffffff'], gradientAngle: 135 })
        ).toStrictEqual({ gradientColors: ['#000000', '#ffffff'] });
    });

    it('normalises an out-of-range direction instead of rejecting it', () => {
        expect(
            shapeFillOverrides({ gradientColors: ['#000000', '#ffffff'], gradientAngle: -90 })
                .gradientAngle
        ).toBe(270);
    });
});
