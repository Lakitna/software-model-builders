import { type GeneratorLayer, MODEL_VERSION, PALETTE, type PyramidModel } from '../../src/model';

export function patched<T extends object>(base: T, patch: object): T {
    return Object.assign(structuredClone(base), patch);
}

/**
A four-layer model with a straight silhouette (`widths` 0/25/50/75/100).
Colours are lowercase so expectations can compare strings directly (`parseModel` lowercases).
*/
export function fourLayerModel(overrides: Partial<PyramidModel> = {}): PyramidModel {
    return Object.assign(
        structuredClone({
            version: MODEL_VERSION,
            title: 'Four layers',
            descriptor: 'Fixture',
            layers: [
                { label: 'A', notes: '', color: '#e63946' },
                { label: 'B', notes: 'note b', color: '#f4a261' },
                { label: 'C', notes: '', color: '#e9c46a' },
                { label: 'D', notes: '', color: '#2a9d8f' },
            ],
            widths: [0, 25, 50, 75, 100],
        }),
        overrides
    );
}

/**
A model with `layerCount` layers and evenly spaced edges (0 at the top, 100 at the base).
*/
export function modelWithLayers(layerCount: number): PyramidModel {
    const layers: GeneratorLayer[] = Array.from({ length: layerCount }, (_, index) => ({
        label: `Layer ${String(index + 1)}`,
        notes: '',
        color: PALETTE[index % PALETTE.length],
    }));
    const widths = Array.from({ length: layerCount + 1 }, (_, edge) =>
        Math.round((edge / layerCount) * 100)
    );
    return { version: MODEL_VERSION, layers, widths };
}
