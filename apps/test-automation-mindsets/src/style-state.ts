/**
 * Active style for this builder. The state machine, the registry the shell reads and the renderer's
 * accessor are shared (`@repo/ui`); this file supplies the style list and the one thing that differs
 * between builders — how a style's palette chips are derived.
 */
import { createBuilderStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, STYLES, type MindsetsStyle } from './styles';

const styleState = createBuilderStyleState<MindsetsStyle>({
    styles: STYLES,
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
    paletteOf: (style, isDark) => {
        const palette = style.canvas[isDark ? 'dark' : 'light'];
        const ramp = isDark ? style.regions.dark : style.regions.light;
        return [palette.background, ...ramp.slice(0, 3)];
    },
});

export const { builderStyles } = styleState;

/**
The active style, for the renderer and the editor.
*/
export function getActiveStyle(): MindsetsStyle {
    return styleState.getActiveStyle();
}
