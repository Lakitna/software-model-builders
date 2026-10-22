/**
 * `@repo/svg` public surface (JIT internal package — PLAN.md §6.5). Domain-free primitives only:
 * each app's `render.ts` keeps its layout math, sketch geometry, label treatments and the
 * per-app `hashNumbers` seed (the two repos' variants diverged; both stay).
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
export type { FontRole, FontTypography } from './text';

export { mulberry32, smoothNoise } from './noise';
