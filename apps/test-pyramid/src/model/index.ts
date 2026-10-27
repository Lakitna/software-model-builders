/**
The pyramid model: its shapes and bounds, the shipped presets, validation, and the layer and shape
operations the editor performs.

Consumers import `./model` and see one surface; the implementation is split by concern.
 */

export {
    MAX_LAYERS,
    MAX_WIDTH,
    MIN_LAYERS,
    MIN_WIDTH,
    MODEL_VERSION,
    PALETTE,
    clampWidth,
} from './types';
export type { GeneratorLayer, PyramidModel } from './types';
export { isPatternName } from './types';

export { PRESETS } from './presets';

export {
    canAddLayer,
    canRemoveLayer,
    cloneModel,
    insertLayer,
    moveLayer,
    removeLayer,
    reorderLayer,
} from './layers';

export { SHAPES, SHAPE_LABELS, applyShape } from './shapes';
export type { ShapeName } from './shapes';

export { parseModel } from './parse';
