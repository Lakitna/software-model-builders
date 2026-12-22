/**
 * The sheet title's size per style, shared across every builder.
 *
 * One title size per style is the owner rule; a style's `roles.title.size` must read this table, so a
 * change here repaints all three builders at once. Family and weight stay the app's own.
 */
import type { StyleId } from './style-menu';

export const STYLE_TITLE_SIZES: Readonly<Record<StyleId, number>> = {
    classic: 22,
    draftsman: 24,
    contrast: 21,
    toon: 22,
    'de-stijl': 21,
    unicorn: 23,
    bartosz: 22,
};
