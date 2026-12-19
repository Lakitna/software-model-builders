/**
 * Component tests for geometry, the canvas sheet width and fill resolution (RISK-app-pyr-29,
 * RISK-app-pyr-30, RISK-app-pyr-51, RISK-app-pyr-42).
 *
 * Text measurement (`@repo/svg`'s `text.ts`) creates a canvas 2D context on the first call;
 * `tests/unit/setup.ts` makes that resolve to `null`, which the module already handles by falling
 * back to `length * 8`. That is why every number below is exact rather than font-dependent.
 */
import { describe, expect, it } from 'vitest';

import { patched } from '@repo/e2e-support';

import type { GeneratorLayer } from '../../src/model';
import {
    edgeGeometry,
    effectiveLayerFill,
    effectiveLayerGradient,
    effectiveLayerPattern,
    layerHeightFor,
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
    return patched({ label: 'L', notes: '', color: '#123456' }, overrides);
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

    it('keeps the title ink top at a fixed share of its band when the title size changes', () => {
        const model = fourLayerModel();
        const titleRole = patched(classic.typography.roles.title, { size: 34 });
        const roles = patched(classic.typography.roles, { title: titleRole });
        const typography = patched(classic.typography, { roles });
        const largeTitle = patched(classic, { typography });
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
    it('moves when bandsTop moves', () => {
        const model = fourLayerModel();

        expect(layerShapePaths(model, classic, classic.layout.padding)).not.toEqual(
            layerShapePaths(model, classic)
        );
    });
});

describe('RISK-app-pyr-42 the canvas sheet width', () => {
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

    it('prefers a custom gradient to the style cycle', () => {
        const stops = ['#111111', '#222222'];

        const customGradient = effectiveLayerGradient(unicorn, layer({ gradientColors: stops }), 0);
        expect(customGradient ? customGradient.stops : undefined).toEqual(stops);
        const defaultGradient = effectiveLayerGradient(unicorn, layer(), 0);
        expect(defaultGradient ? defaultGradient.stops : undefined).toEqual(
            (unicorn.fills.gradients ?? [])[0].stops
        );
    });

    it('keeps a per-layer pattern choice and its tint', () => {
        const tinted = layer({ fillPattern: 'dots', patternColor: '#abcdef' });
        const pattern = effectiveLayerPattern(draftsman, tinted, 0, '#000000');

        expect(pattern ? pattern.name : undefined).toBe('dots');
        expect(pattern ? pattern.color : undefined).toBe('#abcdef');
    });
});
