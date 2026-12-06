/* eslint-disable unicorn/no-null -- parseModel must be tested against null input. */
/**
 * Component tests for the data model (RISK-app-pyr-01, RISK-app-pyr-06, RISK-app-pyr-05).
 *
 * These encode the contract the whole app leans on: the `widths` invariant
 * (`layers.length + 1`), what `parseModel` accepts from an untrusted URL, and the exact
 * mutation semantics of insert/remove/move — the silhouette is positional, layer contents are not.
 */
import { describe, expect, it } from 'vitest';

import {
    MAX_LAYERS,
    MAX_WIDTH,
    MIN_LAYERS,
    MIN_WIDTH,
    MODEL_VERSION,
    PRESETS,
    type PyramidModel,
    type ShapeName,
    applyShape,
    clampWidth,
    cloneModel,
    insertLayer,
    moveLayer,
    parseModel,
    removeLayer,
} from '../../src/model';

import { fourLayerModel, modelWithLayers } from './fixtures';

function expectValidModel(model: PyramidModel): void {
    expect(model.widths).toHaveLength(model.layers.length + 1);
    expect(model.layers.length).toBeGreaterThanOrEqual(MIN_LAYERS);
    expect(model.layers.length).toBeLessThanOrEqual(MAX_LAYERS);
    for (const width of model.widths) {
        expect(Number.isFinite(width)).toBe(true);
        expect(width).toBeGreaterThanOrEqual(MIN_WIDTH);
        expect(width).toBeLessThanOrEqual(MAX_WIDTH);
    }
}

function labels(model: PyramidModel): string[] {
    return model.layers.map((layer) => layer.label);
}

describe('cloneModel', () => {
    it('deep-copies layers and widths', () => {
        const source = fourLayerModel();
        const copy = cloneModel(source);

        expect(copy).toEqual(source);
        expect(copy.layers[0]).not.toBe(source.layers[0]);
        expect(copy.widths).not.toBe(source.widths);

        copy.layers[0].label = 'changed';
        copy.widths[1] = 99;

        expect(source.layers[0].label).toBe('A');
        expect(source.widths[1]).toBe(25);
    });
});

describe('parseModel', () => {
    it('lowercases colours and keeps the optional fill overrides', () => {
        const parsed = parseModel({
            version: MODEL_VERSION,
            layers: [
                {
                    label: 'A',
                    notes: '',
                    color: '#AABBCC',
                    colorCustom: true,
                    fillPattern: 'dots',
                    patternColor: '#DDEEFF',
                    gradientColors: ['#112233', '#445566'],
                },
            ],
            widths: [0, 100],
        });

        expect(parsed?.layers[0]).toEqual({
            label: 'A',
            notes: '',
            color: '#aabbcc',
            colorCustom: true,
            fillPattern: 'dots',
            patternColor: '#ddeeff',
            gradientColors: ['#112233', '#445566'],
        });
    });

    it('defaults absent text and clamps widths', () => {
        const parsed = parseModel({
            version: MODEL_VERSION,
            layers: [{ label: 'A', notes: '', color: '#123456' }],
            widths: [-5, 200],
        });

        expect(parsed?.title).toBe('');
        expect(parsed?.descriptor).toBe('');
        expect(parsed?.widths).toEqual([0, 100]);
    });

    it('rounds fractional widths', () => {
        const parsed = parseModel({
            version: MODEL_VERSION,
            layers: [{ label: 'A', notes: '', color: '#123456' }],
            widths: [33.4, 66.6],
        });

        expect(parsed?.widths).toEqual([33, 67]);
    });

    describe('rejects', () => {
        const layer = { label: 'A', notes: '', color: '#123456' };
        const oneLayer = { version: MODEL_VERSION, layers: [layer], widths: [0, 50] };

        const cases: Record<string, unknown> = {
            null: null,
            undefined,
            'a string': 'model',
            'a number': 1,
            'an array': [],
            'a missing version': { layers: [layer], widths: [0, 50] },
            'a future version': { ...oneLayer, version: MODEL_VERSION + 1 },
            'a string version': { ...oneLayer, version: String(MODEL_VERSION) },
            'non-array layers': { ...oneLayer, layers: 'nope' },
            'non-array widths': { ...oneLayer, widths: 5 },
            'zero layers': { ...oneLayer, layers: [], widths: [0] },
            'too many layers': {
                ...oneLayer,
                layers: Array.from({ length: MAX_LAYERS + 1 }, () => layer),
                widths: Array.from({ length: MAX_LAYERS + 2 }, () => 50),
            },
            'a widths length mismatch': { ...oneLayer, widths: [0] },
            'a non-object layer': { ...oneLayer, layers: ['A'] },
            'a layer without a label': {
                ...oneLayer,
                layers: [{ notes: '', color: '#123456' }],
            },
            'a layer without notes': { ...oneLayer, layers: [{ label: 'A', color: '#123456' }] },
            'a layer without a colour': { ...oneLayer, layers: [{ label: 'A', notes: '' }] },
            'a named colour': { ...oneLayer, layers: [{ ...layer, color: 'red' }] },
            'a short hex colour': { ...oneLayer, layers: [{ ...layer, color: '#fff' }] },
            'a non-boolean colorCustom': {
                ...oneLayer,
                layers: [{ ...layer, colorCustom: 'yes' }],
            },
            'an unknown fillPattern': {
                ...oneLayer,
                layers: [{ ...layer, fillPattern: 'zigzag' }],
            },
            'a bad patternColor': {
                ...oneLayer,
                layers: [{ ...layer, patternColor: 'red' }],
            },
            'a string gradientAngle': {
                ...oneLayer,
                layers: [
                    {
                        ...layer,
                        gradientColors: ['#111111', '#222222'],
                        gradientAngle: '90',
                    },
                ],
            },
            'a non-numeric patternScale': {
                ...oneLayer,
                layers: [{ ...layer, patternScale: 'big' }],
            },
            'an infinite patternScale': {
                ...oneLayer,
                layers: [{ ...layer, patternScale: Infinity }],
            },
            'a gradient with one stop': {
                ...oneLayer,
                layers: [{ ...layer, gradientColors: ['#123456'] }],
            },
            'a gradient with nine stops': {
                ...oneLayer,
                layers: [
                    {
                        ...layer,
                        gradientColors: Array.from({ length: 9 }, () => '#123456'),
                    },
                ],
            },
            'a gradient with a named stop': {
                ...oneLayer,
                layers: [{ ...layer, gradientColors: ['#123456', 'red'] }],
            },
            'a non-string title': { ...oneLayer, title: 5 },
            'a non-string descriptor': { ...oneLayer, descriptor: false },
            'a NaN width': { ...oneLayer, widths: [0, NaN] },
            'an infinite width': { ...oneLayer, widths: [0, Infinity] },
            'a string width': { ...oneLayer, widths: [0, '50'] },
        };

        for (const [name, payload] of Object.entries(cases)) {
            it(name, () => {
                expect(parseModel(payload)).toBeUndefined();
            });
        }
    });
});

describe('layer mutations keep the silhouette invariant', () => {
    it('inserts a layer and a border averaged from its neighbours', () => {
        const model = fourLayerModel();

        insertLayer(model, 0);

        expect(model.layers).toHaveLength(5);
        expect(labels(model)[0]).toBe('Layer 1');
        expect(model.widths).toEqual([0, 13, 25, 50, 75, 100]);
        expectValidModel(model);
    });

    it('inserts at the end by reusing the bottom width', () => {
        const model = fourLayerModel();

        insertLayer(model, model.layers.length);

        expect(model.layers).toHaveLength(5);
        expect(model.widths).toEqual([0, 25, 50, 75, 100, 100]);
    });

    it('clamps an out-of-range insertion index', () => {
        const model = fourLayerModel();

        insertLayer(model, 99);

        expect(model.widths).toEqual([0, 25, 50, 75, 100, 100]);
    });

    it('refuses to grow past the maximum layer count', () => {
        const model = modelWithLayers(MAX_LAYERS);

        insertLayer(model, 0);

        expect(model.layers).toHaveLength(MAX_LAYERS);
        expectValidModel(model);
    });

    it('removes the layer and the border below it', () => {
        const model = fourLayerModel();

        removeLayer(model, 1);

        expect(labels(model)).toEqual(['A', 'C', 'D']);
        expect(model.widths).toEqual([0, 25, 75, 100]);
        expectValidModel(model);
    });

    it('refuses to remove the last remaining layer', () => {
        const model = modelWithLayers(MIN_LAYERS);

        removeLayer(model, 0);

        expect(model.layers).toHaveLength(MIN_LAYERS);
    });

    it('swaps layer contents and leaves the silhouette untouched', () => {
        const model = fourLayerModel();
        const widths = [...model.widths];

        moveLayer(model, 1, 1);

        expect(labels(model)).toEqual(['A', 'C', 'B', 'D']);
        expect(model.widths).toEqual(widths);
    });
});

describe('clampWidth', () => {
    it('rounds, clamps and rejects non-finite input', () => {
        expect(clampWidth(33.4)).toBe(33);
        expect(clampWidth(33.6)).toBe(34);
        expect(clampWidth(-5)).toBe(MIN_WIDTH);
        expect(clampWidth(101)).toBe(MAX_WIDTH);
        expect(clampWidth(NaN)).toBe(MIN_WIDTH);
        expect(clampWidth(Infinity)).toBe(MIN_WIDTH);
    });
});

function shaped(shape: ShapeName): number[] {
    const model = fourLayerModel();
    applyShape(model, shape);
    return model.widths;
}

describe('applyShape', () => {
    it('samples each profile onto every edge', () => {
        expect(shaped('pyramid')).toEqual([0, 25, 50, 75, 100]);
        expect(shaped('inverted-pyramid')).toEqual([100, 75, 50, 25, 0]);
        expect(shaped('rectangle')).toEqual([100, 100, 100, 100, 100]);
        expect(shaped('honeycomb')).toEqual([0, 50, 100, 50, 0]);
        expect(shaped('trophy')).toEqual([0, 63, 75, 13, 75]);
        expect(shaped('eiffel-tower')).toEqual([0, 6, 25, 56, 100]);
        expect(shaped('inverted-eiffel-tower')).toEqual([100, 56, 25, 6, 0]);
        expect(shaped('hourglass')).toEqual([100, 60, 20, 60, 100]);
    });
});

describe('presets', () => {
    it('boots on the Better pyramid preset (RISK-app-pyr-04)', () => {
        expect(PRESETS[2].name).toBe('Better pyramid');
        expect(PRESETS[2].data.layers).toHaveLength(5);
        expect(PRESETS[2].data.title).toBe('A Better Test Pyramid');
    });

    it('every preset is a valid model of the current version', () => {
        for (const preset of PRESETS) {
            expect(preset.data.version).toBe(MODEL_VERSION);
            expectValidModel(preset.data);
            expect(parseModel(cloneModel(preset.data))).toEqual(cloneModel(preset.data));
        }
    });
});
