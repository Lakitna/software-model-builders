/**
 * Active style for this builder. The state machine — current id, stored preference, chrome tokens and
 * the `data-style` attribute — is shared (`@repo/ui`), as is the registry the shell reads. This file
 * only binds both to this builder's style list.
 */

import { createBuilderStyles, createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, STYLES, type MindsetsStyle } from './styles';

const state = createStyleState<MindsetsStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

/**
 * The shell's view of the registry, built from the same `state` the renderer reads.
 */
export const builderStyles = createBuilderStyles({
    state,
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    paletteOf: (style, isDark) => {
        const palette = style.canvas[isDark ? 'dark' : 'light'];
        const ramp = isDark ? style.regions.dark : style.regions.light;
        return [palette.background, ...ramp.slice(0, 3)];
    },
});

/**
The active style, for the renderer and the editor.
*/
export function getActiveStyle(): MindsetsStyle {
    return state.getActiveStyle();
}
