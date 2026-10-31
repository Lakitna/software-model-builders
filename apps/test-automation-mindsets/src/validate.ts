/**
 * WCAG contrast utilities used to keep styles honest. Run from the console with `?validate-styles`
 * in the URL (see `index.ts`) — every style is checked and the result is logged. The `contrast`
 * style, when you add one, must pass AAA text ratios; every style must keep its fills ≥ 3:1 against
 * the canvas ground (WCAG 1.4.11).
 *
 * The check machinery and contrast maths are shared (`@repo/styles`); this thin wrapper supplies
 * this builder's fill list and text pairs.
 */
import { createStyleValidator } from '@repo/styles';

import { type SkeletonStyle, STYLES } from './style';

const { validateAllStyles } = createStyleValidator<SkeletonStyle>({
    styles: STYLES,
    fills(style, theme) {
        const palette = style.canvas[theme];
        return {
            label: 'accent',
            ground: palette.background,
            colors: [palette.accent],
        };
    },
    textPairs(style, theme) {
        const palette = style.canvas[theme];
        return [['text vs ground', palette.text, palette.background]];
    },
});

export { validateAllStyles };
