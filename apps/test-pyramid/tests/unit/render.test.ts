/**
 * Component tests for geometry, the canvas sheet width and fill resolution (REQ-app-pyr-03,
 * REQ-app-pyr-05, REQ-app-pyr-06, REQ-app-pyr-08).
 *
 * Text measurement (`@repo/svg`'s `text.ts`) creates a canvas 2D context on the first call;
 * `tests/unit/setup.ts` makes that resolve to `null`, which the module already handles by falling
 * back to `length * 8`. That is why every number below is exact rather than font-dependent.
 */
import { describe, expect, it } from 'vitest';

import type { GeneratorLayer } from '../../src/model';
import {
    edgeGeometry,
    effectiveLayerFill,
    effectiveLayerGradient,
    effectiveLayerPattern,
    layerHeightFor,
    layerPolygonPoints,
    layerShapePath,
    layerShapePaths,
    unitFor,
} from '../../src/render';
import { layoutSheet } from '../../src/render/layout';
import { getStyle } from '../../src/styles';
import { SHEET_WIDTH } from '../../src/vocabulary';

import { fourLayerModel, modelWithLayers } from './fixtures';

const classic = getStyle('classic');
const draftsman = getStyle('draftsman');
const contrast = getStyle('contrast');
const deStijl = getStyle('de-stijl');
const unicorn = getStyle('unicorn');
const toon = getStyle('toon');
const bartosz = getStyle('bartosz');

function layer(overrides: Partial<GeneratorLayer> = {}): GeneratorLayer {
    return { label: 'L', notes: '', color: '#123456', ...overrides };
}

function parsePoints(value: string): number[][] {
    return value.split(' ').map((pair) => pair.split(',').map(Number));
}

/**
The drawing plus the legend column and padding: what an export's sheet measures.
*/
function contentWidth(model: ReturnType<typeof fourLayerModel>): number {
    const pyramidWidth = edgeGeometry(model, 0, classic).centerX * 2;
    return (
        pyramidWidth +
        classic.layout.legendGap +
        classic.layout.legendWidth +
        classic.layout.padding
    );
}

describe('geometry', () => {
    it('clamps the layer height to the style bounds', () => {
        expect(layerHeightFor(modelWithLayers(1), classic)).toBe(classic.layout.maxLayerHeight);
        expect(layerHeightFor(modelWithLayers(3), classic)).toBe(143);
        expect(layerHeightFor(modelWithLayers(9), classic)).toBe(classic.layout.minLayerHeight);
        expect(layerHeightFor(modelWithLayers(20), classic)).toBe(classic.layout.minLayerHeight);
    });

    it('caps the width unit at the style base and shrinks it for few layers', () => {
        expect(unitFor(modelWithLayers(1), classic)).toBeCloseTo(4.2, 6);
        for (const count of [1, 2, 3, 5, 10, 20]) {
            expect(unitFor(modelWithLayers(count), classic)).toBeLessThanOrEqual(
                classic.layout.baseUnit
            );
        }
    });

    it('centres every edge and spaces them by the layer height', () => {
        const model = modelWithLayers(5);
        const height = layerHeightFor(model, classic);
        const centre = edgeGeometry(model, 0, classic).centerX;

        for (let edge = 0; edge <= model.layers.length; edge++) {
            const geometry = edgeGeometry(model, edge, classic);

            expect(geometry.centerX).toBe(centre);
            expect(geometry.leftX + geometry.rightX).toBeCloseTo(centre * 2, 6);
            expect(geometry.y).toBe(
                classic.layout.padding + classic.layout.titleSpace + edge * height
            );
        }
    });

    it('honours an explicit bandsTop (the content-aware export offset)', () => {
        const model = fourLayerModel();

        expect(edgeGeometry(model, 2, classic, 0).y).toBe(2 * layerHeightFor(model, classic));
        expect(edgeGeometry(model, 0, classic).y).toBe(
            classic.layout.padding + classic.layout.titleSpace
        );
    });

    it('collapses the top edge of a pyramid to a point', () => {
        const geometry = edgeGeometry(fourLayerModel(), 0, classic);

        expect(geometry.leftX).toBe(geometry.rightX);
        expect(geometry.leftX).toBe(geometry.centerX);
    });

    it('builds the four-point polygon for a layer from its two edges', () => {
        const model = fourLayerModel();
        const top = edgeGeometry(model, 1, classic);
        const bottom = edgeGeometry(model, 2, classic);

        expect(parsePoints(layerPolygonPoints(model, 1, classic))).toEqual([
            [top.leftX, top.y],
            [top.rightX, top.y],
            [bottom.rightX, bottom.y],
            [bottom.leftX, bottom.y],
        ]);
    });

    it('keeps the title ink top at a fixed share of its band when the title size changes', () => {
        const model = fourLayerModel();
        const largeTitle = {
            ...classic,
            typography: {
                ...classic.typography,
                roles: {
                    ...classic.typography.roles,
                    title: { ...classic.typography.roles.title, size: 34 },
                },
            },
        };
        const base = layoutSheet(model, { isEditing: true, style: classic });
        const larger = layoutSheet(model, { isEditing: true, style: largeTitle });

        expect(base.titleY).toBe(42);
        // The 12 px size increase lifts the baseline by 0.7 × 12, within rounding.
        expect(larger.titleY).toBe(50);
        // Only the type moves: the band and the sheet's height stay put.
        expect(larger.bandsTop).toBe(base.bandsTop);
        expect(larger.totalHeight).toBe(base.totalHeight);

        const baselines = [classic, draftsman, contrast, deStijl, toon, unicorn, bartosz].map(
            (style) => layoutSheet(model, { isEditing: true, style }).titleY
        );
        expect(baselines).toEqual([42, 51, 50, 64, 56, 48, 50]);
    });
});

describe('layer paths', () => {
    it('returns one closed path per layer and shares the single-path helper', () => {
        const model = fourLayerModel();
        const paths = layerShapePaths(model, classic);

        expect(paths).toHaveLength(model.layers.length);
        for (const [index, path] of paths.entries()) {
            expect(path).toBe(layerShapePath(model, index, classic));
            expect(path.startsWith('M')).toBe(true);
            expect(path.endsWith('Z')).toBe(true);
            expect(path).not.toContain('NaN');
            expect(path).not.toContain('Infinity');
        }
    });

    it('is deterministic, including the jittered styles', () => {
        const model = fourLayerModel();

        expect(layerShapePaths(model, toon)).toEqual(layerShapePaths(model, toon));
        for (const path of layerShapePaths(model, toon)) {
            expect(path).not.toContain('NaN');
        }
    });

    it('moves when bandsTop moves', () => {
        const model = fourLayerModel();

        expect(layerShapePaths(model, classic, classic.layout.padding)).not.toEqual(
            layerShapePaths(model, classic)
        );
    });
});

describe('REQ-app-pyr-08 the canvas sheet width', () => {
    it('pins a small model to SHEET_WIDTH on the canvas', () => {
        expect(layoutSheet(fourLayerModel(), { isEditing: true }).totalWidth).toBe(SHEET_WIDTH);
    });

    it('keeps the same model at its content width when exported', () => {
        const model = fourLayerModel();
        const exported = layoutSheet(model, {});

        expect(exported.totalWidth).toBe(contentWidth(model));
        expect(exported.totalWidth).toBeLessThan(SHEET_WIDTH);
    });

    it('keeps a model wider than the column at its own width (the card scrolls)', () => {
        // Widths above the 0..100 UI range stand in for a legacy/out-of-range model: only the
        // `Math.max` arm can prove a drawing wider than the column is not clipped.
        const model = fourLayerModel({ widths: [0, 40, 80, 120, 160] });
        const width = contentWidth(model);

        expect(width).toBeGreaterThan(SHEET_WIDTH);
        expect(layoutSheet(model, { isEditing: true }).totalWidth).toBe(width);
    });
});

describe('fill resolution', () => {
    it('uses the stored colour for data-coloured styles', () => {
        expect(effectiveLayerFill(classic, layer(), 0, false)).toBe('#123456');
    });

    it('uses the positional palette for palette styles', () => {
        expect(effectiveLayerFill(bartosz, layer(), 0, false)).toBe(
            bartosz.layers.palette.light[0]
        );
        expect(effectiveLayerFill(bartosz, layer(), 1, true)).toBe(bartosz.layers.palette.dark[1]);
    });

    it('lets a custom colour beat the palette and every override', () => {
        const custom = layer({ color: '#abcdef', colorCustom: true, fillPattern: 'dots' });

        expect(effectiveLayerFill(bartosz, custom, 0, false)).toBe('#abcdef');
    });

    it('resolves patterns to a per-layer paint server', () => {
        expect(effectiveLayerFill(draftsman, layer(), 2, false)).toBe('url(#pyr-pat-2)');
        // The cycle wraps over the five hatches: a sixth layer hatches again rather than going blank.
        expect(effectiveLayerFill(draftsman, layer(), 5, false)).toBe('url(#pyr-pat-5)');
        expect(effectiveLayerFill(draftsman, layer({ fillPattern: 'none' }), 2, false)).toBe(
            'none'
        );
    });

    it('resolves gradients to a per-layer paint server', () => {
        expect(effectiveLayerFill(unicorn, layer(), 3, false)).toBe('url(#pyr-grad-3)');
        expect(
            effectiveLayerFill(unicorn, layer({ gradientColors: ['#111111', '#222222'] }), 3, false)
        ).toBe('url(#pyr-grad-3)');
    });

    it('prefers a custom gradient to the style cycle', () => {
        const stops = ['#111111', '#222222'];

        expect(effectiveLayerGradient(unicorn, layer({ gradientColors: stops }), 0)?.stops).toEqual(
            stops
        );
        expect(effectiveLayerGradient(unicorn, layer(), 0)?.stops).toEqual(
            (unicorn.fills.gradients ?? [])[0].stops
        );
    });

    it('has no gradient or pattern in styles that do not use them', () => {
        expect(effectiveLayerGradient(classic, layer(), 0)).toBeUndefined();
        expect(effectiveLayerPattern(classic, layer(), 0, '#000000')).toBeUndefined();
    });

    it('describes a pattern with its effective colour', () => {
        const pattern = effectiveLayerPattern(draftsman, layer(), 0, '#000000');

        expect(pattern?.name).toBe('diag45');
        expect(pattern?.color).toBe(draftsman.fills.patterns[0].color);
    });

    it('keeps a per-layer pattern choice and its tint', () => {
        const tinted = layer({ fillPattern: 'dots', patternColor: '#abcdef' });
        const pattern = effectiveLayerPattern(draftsman, tinted, 0, '#000000');

        expect(pattern?.name).toBe('dots');
        expect(pattern?.color).toBe('#abcdef');
    });

    it('drops the pattern when the layer has a custom solid colour', () => {
        expect(
            effectiveLayerPattern(draftsman, layer({ colorCustom: true }), 0, '#000000')
        ).toBeUndefined();
    });
});
