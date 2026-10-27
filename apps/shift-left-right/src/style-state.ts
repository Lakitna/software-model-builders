import { createBuilderStyles, createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, type GraphStyle, STYLES, getStyle, isValidStyleId } from './styles';

/**
 * Active style for the graph builder. The state machine — current id, stored preference, chrome
 * tokens and the `data-style` attribute — is shared (`@repo/ui`), as is the registry the shell reads.
 * This file only binds both to the graph's style list.
 *
 * `builderStyles` is built from this same `state`, so the editor, the renderers and the shell all
 * read one active style.
 */

const state = createStyleState<GraphStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

export const builderStyles = createBuilderStyles({
    state,
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    paletteOf: (style, isDark) => (isDark ? style.curves.palette.dark : style.curves.palette.light),
});

/**
The active style, for the renderers.
*/
export function getActiveStyle(): GraphStyle {
    return state.getActiveStyle();
}
