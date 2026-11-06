/**
WCAG contrast utilities used to keep styles honest. Run from the console with `?validate-styles` in
the URL (see `index.ts`) — every style is checked and the result is logged.
 *
 * The check machinery and the contrast maths are shared (`@repo/styles`); this thin wrapper supplies
 * this builder's fill list and text pairs. A model's own colour overrides are the author's and are
 * deliberately not checked: they are not the style's promise.
 */
import { createStyleValidator } from '@repo/styles';

import { STYLES, type MindsetsStyle } from './index';

const { validateAllStyles } = createStyleValidator<MindsetsStyle>({
    styles: STYLES,
    fills(style, theme) {
        // Region fills must reach 3:1 against the ground (WCAG 1.4.11) only when the fills
        // themselves carry the boundaries: a flat, unoutlined style. A style that draws an ink
        // outline around each region, or hatches them, expresses the boundary with a rule, so its
        // fields are decorative and exempt by design.
        const isUnoutlined = style.stroke.regionOutline === 0 && style.fills.mode === 'solid';
        if (!isUnoutlined) {
            return;
        }
        return {
            label: 'region',
            ground: style.canvas[theme].background,
            colors: [...style.regions[theme]],
        };
    },
    textPairs(style, theme) {
        const palette = style.canvas[theme];
        return [
            ['title vs ground', palette.title, palette.background],
            ['description vs ground', palette.descriptor, palette.background],
            ['tick label vs ground', palette.tickLabel, palette.background],
            ['label text vs chip', palette.chipText, palette.chip],
        ];
    },
});

export { validateAllStyles };
