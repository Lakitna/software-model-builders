/**
Validation: untrusted JSON in, a pyramid model out — or `undefined`.

The bounds in `./types` are enforced field by field; a payload from another version, or one with a
width out of range, is rejected whole rather than repaired. Used for the URL payload and for history
snapshots.
*/

import type { PatternName } from '../styles/types';
import type { GeneratorLayer, PyramidModel } from './types';
import { MAX_LAYERS, MIN_LAYERS, MODEL_VERSION, clampWidth } from './types';

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/u;
const PATTERN_NAMES: ReadonlySet<string> = new Set([
    'none',
    'diag45',
    'diag-45',
    'cross',
    'dots',
    'horizontal',
]);

/**
 * Validate and sanitize unknown data (e.g. JSON decoded from the URL) into a PyramidModel.
 * Returns undefined when the data cannot be interpreted as a model of the current version.
 */
export function parseModel(input: unknown): PyramidModel | undefined {
    if (typeof input !== 'object' || input === null) {
        return undefined;
    }

    const object = input as Record<string, unknown>;
    if (
        object.version !== MODEL_VERSION ||
        !Array.isArray(object.layers) ||
        !Array.isArray(object.widths) ||
        object.layers.length < MIN_LAYERS ||
        object.layers.length > MAX_LAYERS ||
        object.widths.length !== object.layers.length + 1
    ) {
        return undefined;
    }
    if (object.title !== undefined && typeof object.title !== 'string') {
        return undefined;
    }
    if (object.descriptor !== undefined && typeof object.descriptor !== 'string') {
        return undefined;
    }

    const layers: GeneratorLayer[] = [];
    for (const rawLayer of object.layers) {
        if (typeof rawLayer !== 'object' || rawLayer === null) {
            return undefined;
        }
        const layer = rawLayer as Record<string, unknown>;
        if (
            typeof layer.label !== 'string' ||
            typeof layer.notes !== 'string' ||
            typeof layer.color !== 'string' ||
            !COLOR_PATTERN.test(layer.color)
        ) {
            return undefined;
        }
        if (layer.colorCustom !== undefined && typeof layer.colorCustom !== 'boolean') {
            return undefined;
        }
        if (layer.fillPattern !== undefined && !PATTERN_NAMES.has(layer.fillPattern as string)) {
            return undefined;
        }
        if (
            layer.patternColor !== undefined &&
            (typeof layer.patternColor !== 'string' || !COLOR_PATTERN.test(layer.patternColor))
        ) {
            return undefined;
        }
        if (
            layer.gradientColors !== undefined &&
            (!Array.isArray(layer.gradientColors) ||
                layer.gradientColors.length < 2 ||
                layer.gradientColors.length > 6 ||
                layer.gradientColors.some((c) => !(typeof c === 'string' && COLOR_PATTERN.test(c))))
        ) {
            return undefined;
        }
        layers.push({
            label: layer.label,
            notes: layer.notes,
            color: layer.color.toLowerCase(),
            // Only serialize the flag when set, to keep URL payloads small.
            ...(layer.colorCustom === true && { colorCustom: true }),
            ...(typeof layer.fillPattern === 'string' && {
                fillPattern: layer.fillPattern as PatternName,
            }),
            ...(typeof layer.patternColor === 'string' && {
                patternColor: layer.patternColor.toLowerCase(),
            }),
            ...(Array.isArray(layer.gradientColors) && {
                gradientColors: (layer.gradientColors as string[]).map((c) => c.toLowerCase()),
            }),
        });
    }

    const widths: number[] = [];
    for (const rawWidth of object.widths) {
        if (typeof rawWidth !== 'number' || !Number.isFinite(rawWidth)) {
            return undefined;
        }
        widths.push(clampWidth(rawWidth));
    }

    return {
        version: MODEL_VERSION,
        title: typeof object.title === 'string' ? object.title : '',
        descriptor: typeof object.descriptor === 'string' ? object.descriptor : '',
        layers,
        widths,
    };
}
