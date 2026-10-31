/**
 * Active style for this builder. The state machine — current id, stored preference, chrome tokens
 * and the `data-style` attribute — is shared (`@repo/ui`), as is the registry the shell reads. This
 * file only binds both to this builder's style list.
 */

import { createBuilderStyles, createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, STYLES, type SkeletonStyle } from './style';

const state = createStyleState<SkeletonStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

/**
 * The shell's view of the registry, built from the same `state` the renderers read.
 */
export const builderStyles = createBuilderStyles({
    state,
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    paletteOf: (style, isDark) => {
        const palette = isDark ? style.canvas.dark : style.canvas.light;
        return [palette.background, palette.accent, palette.text, palette.border];
    },
});

/**
The active style, for the renderer.
*/
export function getActiveStyle(): SkeletonStyle {
    return state.getActiveStyle();
}
