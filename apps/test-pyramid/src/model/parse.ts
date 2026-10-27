/**
Validation: untrusted JSON in, a pyramid model out — or `undefined`.

The bounds in `./types` are enforced field by field; a payload from another version, or one with a
width out of range, is rejected whole rather than repaired. Used for the URL payload and for history
snapshots.
*/

import type { GeneratorLayer, PyramidModel } from './types';
import { MAX_LAYERS, MIN_LAYERS, MODEL_VERSION, clampWidth, isPatternName } from './types';

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/u;

/**
Narrow `unknown` to a plain object: arrays and `null` are not records.
*/
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHexColor(value: unknown): value is string {
    return typeof value === 'string' && COLOR_PATTERN.test(value);
}

function isHexColorList(value: unknown): value is string[] {
    return (
        Array.isArray(value) &&
        value.length >= 2 &&
        value.length <= 6 &&
        value.every((entry) => isHexColor(entry))
    );
}

/**
 * Validate and sanitize unknown data (e.g. JSON decoded from the URL) into a PyramidModel.
 * Returns undefined when the data cannot be interpreted as a model of the current version.
 */
export function parseModel(input: unknown): PyramidModel | undefined {
    if (!isRecord(input)) {
        return undefined;
    }

    const object = input;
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
        if (!isRecord(rawLayer)) {
            return undefined;
        }
        const layer = rawLayer;
        if (
            typeof layer.label !== 'string' ||
            typeof layer.notes !== 'string' ||
            !isHexColor(layer.color)
        ) {
            return undefined;
        }
        if (layer.colorCustom !== undefined && typeof layer.colorCustom !== 'boolean') {
            return undefined;
        }
        if (layer.fillPattern !== undefined && !isPatternName(layer.fillPattern)) {
            return undefined;
        }
        if (layer.patternColor !== undefined && !isHexColor(layer.patternColor)) {
            return undefined;
        }
        if (layer.gradientColors !== undefined && !isHexColorList(layer.gradientColors)) {
            return undefined;
        }
        layers.push({
            label: layer.label,
            notes: layer.notes,
            color: layer.color.toLowerCase(),
            // Only serialize the flag when set, to keep URL payloads small.
            ...(layer.colorCustom === true && { colorCustom: true }),
            ...(layer.fillPattern !== undefined && { fillPattern: layer.fillPattern }),
            ...(layer.patternColor !== undefined && {
                patternColor: layer.patternColor.toLowerCase(),
            }),
            ...(layer.gradientColors !== undefined && {
                gradientColors: layer.gradientColors.map((c) => c.toLowerCase()),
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
