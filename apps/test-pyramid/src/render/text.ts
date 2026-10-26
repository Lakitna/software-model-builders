/**
Font resolution for a style role: the canvas `measureText` shorthand every label measures with.
*/

import { fontSpec as sharedFontSpec } from '@repo/svg';
import { type PyramidStyle, type StyleRole } from '../styles/types';

export function fontSpec(style: PyramidStyle, role: StyleRole): string {
    return sharedFontSpec(style.typography.roles[role], style.typography.fallback);
}

/**
 * Approximate rendered width of SVG text — `textWidth`/`wrapToWidth` come from `@repo/svg`
 * (canvas metrics with a `length * 8` fallback; greedy measured wrap).
 */
