/**
Layer operations — insert, remove, move, reorder — and the width clamp they rely on.

Layers are indexed from the top: index 0 is the apex, and `widths[]` holds one entry per horizontal
edge, so it is always one longer than the layer list.
*/

import { MAX_LAYERS, MIN_LAYERS, PALETTE } from './types';
import type { GeneratorLayer, PyramidModel } from './types';

function newLayer(model: PyramidModel, index: number): GeneratorLayer {
    const aboveLayer = index > 0 ? model.layers.at(index - 1) : undefined;
    const belowLayer = index >= 0 ? model.layers.at(index) : undefined;
    const above = aboveLayer === undefined ? undefined : aboveLayer.color;
    const below = belowLayer === undefined ? undefined : belowLayer.color;
    let color = PALETTE[index % PALETTE.length];
    for (let offset = 0; offset < PALETTE.length; offset++) {
        const candidate = PALETTE[(index + offset) % PALETTE.length];
        if (candidate !== above && candidate !== below) {
            color = candidate;
            break;
        }
    }
    return {
        label: `Layer ${String(index + 1)}`,
        notes: '',
        color,
    };
}

/**
 * Insert a new layer at position `at` (0 = above the current top layer, layers.length = below
 * the current bottom layer). The new border gets the average width of its neighbors.
 */
export function insertLayer(model: PyramidModel, at: number): void {
    if (model.layers.length >= MAX_LAYERS) {
        return;
    }

    const position = Math.max(0, Math.min(model.layers.length, at));
    model.layers.splice(position, 0, newLayer(model, position));

    const top = model.widths[position];
    const bottom = model.widths[position + 1] ?? top;
    model.widths.splice(position + 1, 0, Math.round((top + bottom) / 2));
}

/**
Remove the layer at `index`, collapsing the border below it.
*/
export function removeLayer(model: PyramidModel, index: number): void {
    if (model.layers.length <= MIN_LAYERS || index < 0 || index >= model.layers.length) {
        return;
    }

    model.layers.splice(index, 1);
    model.widths.splice(index + 1, 1);
}

/**
 * Swap a layer with its neighbor. The silhouette (widths) is positional and stays untouched;
 * only the layer contents move.
 */
export function moveLayer(model: PyramidModel, index: number, offset: -1 | 1): void {
    const target = index + offset;
    if (target < 0 || target >= model.layers.length) {
        return;
    }

    const swapped = model.layers[target];
    model.layers[target] = model.layers[index];
    model.layers[index] = swapped;
}

/**
 * Move the layer at `from` so it ends up at index `to` (indices in the array after removal).
 * The silhouette (widths) is positional and stays untouched.
 */
export function reorderLayer(model: PyramidModel, from: number, to: number): void {
    if (from < 0 || from >= model.layers.length) {
        return;
    }
    const target = Math.max(0, Math.min(model.layers.length - 1, to));
    if (target === from) {
        return;
    }

    const [layer] = model.layers.splice(from, 1);
    model.layers.splice(target, 0, layer);
}

export function canAddLayer(model: PyramidModel): boolean {
    return model.layers.length < MAX_LAYERS;
}

/**
 * Deep copy with normalized optional fields. Presets hold static models — the editor mutates
 * models in place, so every application of a preset (or initial load) must clone first.
 */
export function cloneModel(source: PyramidModel): PyramidModel {
    return {
        version: source.version,
        title: source.title ?? '',
        descriptor: source.descriptor ?? '',
        layers: source.layers.map((layer) => {
            const cloned: GeneratorLayer = {
                label: layer.label,
                notes: layer.notes,
                color: layer.color,
            };
            if (layer.colorCustom !== undefined) {
                cloned.colorCustom = layer.colorCustom;
            }
            if (layer.fillPattern !== undefined) {
                cloned.fillPattern = layer.fillPattern;
            }
            if (layer.gradientColors !== undefined) {
                cloned.gradientColors = [...layer.gradientColors];
            }
            if (layer.gradientAngle !== undefined) {
                cloned.gradientAngle = layer.gradientAngle;
            }
            if (layer.patternColor !== undefined) {
                cloned.patternColor = layer.patternColor;
            }
            if (layer.patternScale !== undefined) {
                cloned.patternScale = layer.patternScale;
            }
            if (layer.opacity !== undefined) {
                cloned.opacity = layer.opacity;
            }
            return cloned;
        }),
        widths: [...source.widths],
    };
}

/**
Whether another layer can be removed (one must always remain).
*/
export function canRemoveLayer(model: PyramidModel): boolean {
    return model.layers.length > MIN_LAYERS;
}
