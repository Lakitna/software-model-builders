/**
 * Active style for the pyramid builder. The state machine, the registry the shell reads and the
 * renderer's accessor are shared (`@repo/ui`); this file supplies the style list and the one thing
 * that differs between builders — how a style's palette chips are derived.
 */
import { createBuilderStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, STYLES, type PyramidStyle } from './styles';

const styleState = createBuilderStyleState<PyramidStyle>({
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
    paletteOf: (style, isDark) => (isDark ? style.layers.palette.dark : style.layers.palette.light),
});

export const { builderStyles } = styleState;

/**
The active style, for the renderers.
*/
export function getActiveStyle(): PyramidStyle {
    return styleState.getActiveStyle();
}
