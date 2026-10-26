/**
The graph model: its shapes and bounds, validation, and the operations the editor performs.

Consumers import `./model` and see one surface; the implementation is split by concern — shapes in
`./types`, validation in `./parse`, and one module per thing the editor mutates.
 */

export {
    MAX_CURVES,
    MAX_EVENTS,
    MAX_PHASES,
    MAX_POINTS,
    MIN_CURVES,
    MIN_OPACITY,
    MIN_PHASES,
    MIN_POINTS,
    MODEL_VERSION,
    MAX_OPACITY,
    DEFAULT_OPACITY,
    PALETTE,
    clampCoord,
    clampOpacity,
} from './types';
export type { Curve, CurvePoint, GraphEvent, GraphModel, Phase } from './types';

export { cloneModel, parseModel } from './parse';

export {
    canAddCurve,
    canRemoveCurve,
    didAddCurve,
    didMoveCurve,
    didRemoveCurve,
    didReorderCurve,
    newCurve,
} from './curves';

export { canAddPoint, canRemovePoint, didInsertPoint, didRemovePoint, didSetPoint } from './points';

export {
    canAddPhase,
    canRemovePhase,
    didAddPhase,
    didRemovePhase,
    didReorderPhase,
    nearestBoundaryX,
    nearestPhaseX,
    phaseBoundaries,
    phasePositions,
} from './phases';

export { addEvent, canAddEvent, canRemoveEvent, didRemoveEvent, didSetEventX } from './events';
