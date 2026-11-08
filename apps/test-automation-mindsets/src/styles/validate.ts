/**
WCAG contrast utilities used to keep styles honest. Run from the console with `?validate-styles` in
the URL (see `index.ts`) — every style is checked and the result is logged.
 *
 * The check machinery, the contrast maths and the standard text-pair wording are shared
 * (`@repo/styles`); this wrapper supplies only this builder's palette key names. A model's own
 * colour overrides are the author's and are deliberately not checked: they are not the style's
 * promise.
 */
import { defineStyleValidator, hasUnoutlinedSolidFills, standardTextPairs } from '@repo/styles';

import { STYLES, type MindsetsStyle } from './index';

const { validateAllStyles } = defineStyleValidator<MindsetsStyle>({
    styles: STYLES,
    fillList(style, theme) {
        // Region fills must reach 3:1 against the ground (WCAG 1.4.11) only when the fills
        // themselves carry the boundaries: a flat, unoutlined style. A style that draws an ink
        // outline around each region, or hatches them, expresses the boundary with a rule, so its
        // fields are decorative and exempt by design.
        if (!hasUnoutlinedSolidFills(style.stroke.regionOutline, style.fills.mode)) {
            return;
        }
        return {
            label: 'region',
            ground: style.canvas[theme].background,
            colors: [...style.regions[theme]],
        };
    },
    textPairList(style, theme) {
        return standardTextPairs(style.canvas[theme], {
            secondary: 'descriptor',
            others: ['tickLabel'],
        });
    },
});

export { validateAllStyles };
