import { createBuilderStyles, createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, type PyramidStyle, STYLES, getStyle, isValidStyleId } from './styles';

/**
 * Active style for the pyramid builder. The state machine — current id, stored preference, chrome
 * tokens and the `data-style` attribute — is shared (`@repo/ui`), as is the registry the shell reads.
 * This file only binds both to the pyramid's style list.
 *
 * `builderStyles` is built from this same `state`, so the editor, the renderers and the shell all
 * read one active style.
 */

const state = createStyleState<PyramidStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

export const builderStyles = createBuilderStyles({
    state,
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    paletteOf: (style, isDark) => (isDark ? style.layers.palette.dark : style.layers.palette.light),
});

/**
The active style, for the renderers.
*/
export function getActiveStyle(): PyramidStyle {
    return state.getActiveStyle();
}
