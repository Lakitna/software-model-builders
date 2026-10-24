/**
 * `@repo/svg` public surface. Domain-free primitives only: each app's `render.ts` keeps its layout
 * math, sketch geometry, label treatments and its own `hashNumbers` seed.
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

export { fontSpec, fontStack, textWidth, wrapToWidth } from './text';
export type { FontRole } from './text';

export { mulberry32, smoothNoise } from './noise';
