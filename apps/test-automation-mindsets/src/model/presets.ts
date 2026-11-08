/**
The two presets, both taken from the original model.

A preset is a whole model, so choosing one replaces the title, the description, the mindset
parameters and the markers in one undo step — the same contract the pyramid's presets have. They
differ only in their parameter block (`./geometry`), which is what keeps the Simplified one to data
instead of a second drawing path.
*/
import { FULL, SIMPLIFIED, type RegionParameters } from './geometry';
import { MODEL_VERSION, type MindsetsModel } from './types';

export interface Preset {
    readonly name: string;
    readonly title: string;
    readonly descriptor: string;
    readonly params: RegionParameters;
}

const FULL_PRESET: Preset = {
    name: 'Full',
    title: 'Test automation mindsets',
    descriptor:
        'Test scope runs left to right, organisation scope grows upward. Every band has a shape that fits it, and the space between bands is just as deliberate.',
    params: FULL,
};

const SIMPLIFIED_PRESET: Preset = {
    name: 'Simplified',
    title: 'Test automation mindsets',
    descriptor:
        'The same five mindsets as blocks, as a sketch. The full model is the one with the curves.',
    params: SIMPLIFIED,
};

export const PRESETS: readonly Preset[] = [FULL_PRESET, SIMPLIFIED_PRESET];

/**
A fresh model from a preset: its parameters, its words, and nothing of the author's yet.
*/
export function createPresetModel(index: number): MindsetsModel {
    const preset = PRESETS[index] ?? FULL_PRESET;
    return {
        version: MODEL_VERSION,
        title: preset.title,
        descriptor: preset.descriptor,
        regions: structuredClone([...preset.params.regions]),
        avoid: structuredClone([...preset.params.avoid]),
        markers: [],
    };
}
