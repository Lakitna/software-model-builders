/**
 * The visual recipe of a style: how fills, hand-drawn jitter, labels and the
 * frame behave. Measured across the two builders, six of the seven public styles carry a
 * byte-identical recipe — only the palette, typography, layout and stroke vocabulary differ — so
 * the recipe lives here once and each builder's style file spreads it.
 *
 * `classic` is deliberately absent: its label treatment genuinely diverged (a boxed `chip` in the
 * pyramid vs a haloed plain text in the graph), so each builder keeps its own.
 */
import { STYLE_COLORS } from './colors';
import { PATTERN_STROKE, PATTERN_TILE } from './fills';
import type { FrameMode, StyleFills, StyleJitter, StyleLabelTreatment } from './types';

export interface StyleRecipe {
    fills: StyleFills;
    jitter: StyleJitter;
    label: StyleLabelTreatment;
    frame: FrameMode;
}

export type RecipeId = 'bartosz' | 'contrast' | 'de-stijl' | 'draftsman' | 'toon' | 'unicorn';

export const RECIPES: Record<RecipeId, StyleRecipe> = {
    draftsman: {
        fills: {
            mode: 'pattern',
            // Colored-pencil hatching over engineering ink: muted, slightly chalky hues like a
            // classic pencil tin. Every position hatches — there is no bare-paper entry in the
            // cycle, because "no fill" is the alpha row's job now — and users can re-tint any hatch
            // with the picker (it colors the pattern, never flattens it).
            patterns: [
                { name: 'diag45', color: STYLE_COLORS.draftsman.pencils.red },
                { name: 'diag-45', color: STYLE_COLORS.draftsman.pencils.blue },
                { name: 'cross', color: STYLE_COLORS.draftsman.pencils.violet },
                { name: 'horizontal', color: STYLE_COLORS.draftsman.pencils.ochre },
                { name: 'dots', color: STYLE_COLORS.draftsman.pencils.green },
            ],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 0.75,
        },
        jitter: { amplitude: 1, segmentLength: 26, salt: 11 },
        label: {
            mode: 'plain-halo',
            rx: 0,
            padX: 0,
            height: 0,
            borderWidth: 0,
            shadowOffset: 0,
            haloWidth: 10,
        },
        frame: 'double',
    },
    contrast: {
        fills: {
            mode: 'solid',
            patterns: [{ name: 'none' }],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 1,
        },
        jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
        label: {
            mode: 'chip',
            rx: 4,
            padX: 9,
            height: 30,
            borderWidth: 2,
            shadowOffset: 0,
            haloWidth: 0,
        },
        frame: 'none',
    },
    toon: {
        fills: {
            mode: 'solid',
            patterns: [{ name: 'none' }],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 1,
        },
        jitter: { amplitude: 5, segmentLength: 22, salt: 7 },
        label: {
            mode: 'bubble',
            rx: 12,
            padX: 10,
            height: 32,
            borderWidth: 2.5,
            shadowOffset: 3,
            haloWidth: 0,
        },
        frame: 'single',
    },
    'de-stijl': {
        fills: {
            mode: 'solid',
            patterns: [{ name: 'none' }],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 1,
        },
        jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
        label: {
            mode: 'plate',
            rx: 0,
            padX: 8,
            height: 28,
            borderWidth: 2,
            shadowOffset: 0,
            haloWidth: 0,
        },
        frame: 'single',
    },
    unicorn: {
        fills: {
            mode: 'gradient',
            patterns: [{ name: 'none' }],
            gradients: [
                { stops: ['#ff9a9e', '#fad0c4', '#fbc2eb'] },
                { stops: ['#a18cd1', '#fbc2eb', '#f6d5f7'] },
                { stops: ['#8ec5fc', '#e0c3fc', '#fbc2eb'] },
                { stops: ['#84fab0', '#8fd3f4', '#a1c4fd'] },
                { stops: ['#fbc2eb', '#a6c1ee', '#c3aed6'] },
                { stops: ['#ffecd2', '#fcb69f', '#ff9a9e'] },
            ],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 1,
        },
        jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
        label: {
            mode: 'bubble',
            rx: 16,
            padX: 10,
            height: 32,
            borderWidth: 2.5,
            shadowOffset: 5,
            haloWidth: 0,
        },
        frame: 'single',
    },
    bartosz: {
        fills: {
            mode: 'solid',
            patterns: [{ name: 'none' }],
            patternSpacing: PATTERN_TILE,
            patternStroke: PATTERN_STROKE,
            patternOpacity: 1,
        },
        jitter: { amplitude: 0, segmentLength: 24, salt: 21 },
        label: {
            // The site's buttons: fully rounded pills, white with a purple outline.
            mode: 'chip',
            rx: 16,
            padX: 14,
            height: 32,
            borderWidth: 2,
            shadowOffset: 0,
            haloWidth: 0,
        },
        frame: 'none',
    },
};
