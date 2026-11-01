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
        const palette = style.canvas[theme];
        return {
            label: 'region',
            ground: palette.background,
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
