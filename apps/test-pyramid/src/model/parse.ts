/**
Validation: untrusted JSON in, a pyramid model out — or `undefined`.

The bounds in `./types` are enforced field by field; a payload from another version, or one with a
width out of range, is rejected whole rather than repaired. Used for the URL payload and for history
snapshots.
*/

import type { PatternName } from '../styles/types';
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
    if (!isRecord(input) || !hasModelEnvelope(input)) {
        return undefined;
    }

    const layers = parseLayers(input.layers);
    if (layers === undefined) {
        return undefined;
    }
    const widths = parseWidths(input.widths);
    if (widths === undefined) {
        return undefined;
    }

    return {
        version: MODEL_VERSION,
        title: typeof input.title === 'string' ? input.title : '',
        descriptor: typeof input.descriptor === 'string' ? input.descriptor : '',
        layers,
        widths,
    };
}

/**
The version, the two arrays and the bounds a payload needs before any field is inspected.
*/
function hasModelEnvelope(
    object: Record<string, unknown>
): object is Record<string, unknown> & { layers: readonly unknown[]; widths: readonly unknown[] } {
    const { layers, widths } = object;
    return (
        object.version === MODEL_VERSION &&
        Array.isArray(layers) &&
        Array.isArray(widths) &&
        layers.length >= MIN_LAYERS &&
        layers.length <= MAX_LAYERS &&
        widths.length === layers.length + 1 &&
        isOptionalString(object.title) &&
        isOptionalString(object.descriptor)
    );
}

function isOptionalString(value: unknown): value is string | undefined {
    return value === undefined || typeof value === 'string';
}

/**
Every layer, or undefined as soon as one of them is malformed: the payload is rejected whole.
*/
function parseLayers(rawLayers: readonly unknown[]): GeneratorLayer[] | undefined {
    const layers: GeneratorLayer[] = [];
    for (const rawLayer of rawLayers) {
        const layer = parseLayer(rawLayer);
        if (layer === undefined) {
            return undefined;
        }
        layers.push(layer);
    }
    return layers;
}

/**
The validated fields of one layer, as `parseLayer` hands them to the builder.
*/
interface LayerFields {
    readonly label: string;
    readonly notes: string;
    readonly color: string;
    readonly colorCustom?: boolean;
    readonly fillPattern?: PatternName;
    readonly patternColor?: string;
    readonly gradientColors?: string[];
}

/**
True when every layer field has the right type; narrows so the builder needs no checks.
*/
function isWellFormedLayer(
    layer: Record<string, unknown>
): layer is Record<string, unknown> & LayerFields {
    return (
        typeof layer.label === 'string' &&
        typeof layer.notes === 'string' &&
        isHexColor(layer.color) &&
        (layer.colorCustom === undefined || typeof layer.colorCustom === 'boolean') &&
        (layer.fillPattern === undefined || isPatternName(layer.fillPattern)) &&
        (layer.patternColor === undefined || isHexColor(layer.patternColor)) &&
        (layer.gradientColors === undefined || isHexColorList(layer.gradientColors))
    );
}

function parseLayer(rawLayer: unknown): GeneratorLayer | undefined {
    return isRecord(rawLayer) && isWellFormedLayer(rawLayer) ? buildLayer(rawLayer) : undefined;
}

function buildLayer(layer: LayerFields): GeneratorLayer {
    return {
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
    };
}

function parseWidths(rawWidths: readonly unknown[]): number[] | undefined {
    const widths: number[] = [];
    for (const rawWidth of rawWidths) {
        if (typeof rawWidth !== 'number' || !Number.isFinite(rawWidth)) {
            return undefined;
        }
        widths.push(clampWidth(rawWidth));
    }
    return widths;
}
