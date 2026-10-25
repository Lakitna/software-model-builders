import { createStyleState } from '@repo/ui';

import { DEFAULT_STYLE_ID, getStyle, isValidStyleId, type GraphStyle } from './styles';

/**
 * Active style for the graph builder. The state machine — current id, stored preference, chrome
 * tokens and the `data-style` attribute — is shared (`@repo/ui`); this binds it to the graph's
 * registry. The exported names are unchanged, so no call site needs editing.
 */

const state = createStyleState<GraphStyle>({
    storageKey: 'model-builders:style',
    defaultId: DEFAULT_STYLE_ID,
    resolve: getStyle,
    isValidId: isValidStyleId,
});

export function getActiveStyleId(): string {
    return state.getActiveStyleId();
}

export function getActiveStyle(): GraphStyle {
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
export function setActiveStyle(id: string, shouldPersist = true): GraphStyle {
    return state.setActiveStyle(id, shouldPersist);
}

/**
Re-apply the active style's chrome tokens; used by the theme toggle.
*/
export function applyChromeVariables(style?: GraphStyle, isDark?: boolean): void {
    state.applyChromeVariables(style, isDark);
}
