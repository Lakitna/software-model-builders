/**
 * `@repo/svg` public surface. Domain-free primitives only: each app's `render.ts` keeps its layout
 * math, sketch geometry and label treatments, and seeds its jitter from `hashNumbers` here.
 */
export {
    patternElement,
    round2,
    serializeSvg,
    sparkleStar,
    SVG_NS,
    svgElement,
    textElement,
} from './svg';
export type { Pt, SerializeOptions } from './svg';

export {
    fontSpec,
    fontStack,
    styleFontSpec,
    styleFontStack,
    textWidth,
    titleClearance,
    wrapToWidth,
} from './text';
export type { FontRole, StyledTypography } from './text';

export { mulberry32, smoothNoise } from './noise';

export { hashNumbers } from './hash';

export { appendFrame, appendSparkles } from './sheet-chrome';
export type { FrameOptions, SheetBounds, SparkleOptions } from './sheet-chrome';

export { fillDefsElement, gradientVector } from './fills';
export type { FillDefsOptions } from './fills';

export { createHintPlaceholder, drawLabel } from './label';
export type { HintPlaceholderOptions, LabelColors, LabelOptions } from './label';
