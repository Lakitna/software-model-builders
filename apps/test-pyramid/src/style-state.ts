import { createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, type PyramidStyle } from './styles';

/**
 * Active style for the pyramid builder. The state machine — current id, stored preference, chrome
 * tokens and the `data-style` attribute — is shared (`@repo/ui`); this binds it to the pyramid's
 * registry. The exported names are unchanged, so no call site needs editing.
 */

const state = createStyleState<PyramidStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

export function getActiveStyleId(): string {
    return state.getActiveStyleId();
}

export function getActiveStyle(): PyramidStyle {
    return state.getActiveStyle();
}

/**
The stored style id, or undefined when absent/unknown.
*/
export function readStoredStyleId(): string | undefined {
    return state.readStoredStyleId();
}

/**
 * Make `id` the active style (unknown ids fall back to classic), apply its chrome CSS variables,
 * set `data-style` and persist the choice. Returns the resolved style.
 */
export function setActiveStyle(id: string, shouldPersist = true): PyramidStyle {
    return state.setActiveStyle(id, shouldPersist);
}

/**
Re-apply the active style's chrome tokens; used by the theme toggle.
*/
export function applyChromeVariables(style?: PyramidStyle, isDark?: boolean): void {
    state.applyChromeVariables(style, isDark);
}
