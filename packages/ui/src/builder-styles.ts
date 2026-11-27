/**
 * The `BuilderStyles` registry every builder hands the shell, assembled from one style state.
 *
 * Both apps had the same eight-member object: entries with theme-resolved swatches, the active
 * id/label, the default and stored ids, an applier that reports the fonts the next paint must wait
 * for, and a theme hook that rewrites chrome tokens. Only the palette path differs (`layers` for the
 * pyramid, `curves` for the graph), so that is the one thing callers supply.
 *
 * It takes an existing `StyleState` rather than creating one: the app's own modules (render, editor,
 * builder, export) read the active style through it, and two instances would drift.
 */

import type { BuilderStyles, FontFaceKey } from './builder-app';
import type { StyleState, ThemedStyle } from './style-state';

/**
What the registry needs from a style beyond the themed shape.
*/
export interface RegistryStyle extends ThemedStyle {
    readonly name: string;
    readonly typography: { readonly fonts: readonly FontFaceKey[] };
}

export interface BuilderStylesSource<TStyle extends RegistryStyle> {
    readonly state: StyleState<TStyle>;
    /**
    Every registered style, in menu order.
    */
    readonly styles: readonly TStyle[];
    /**
    The style a page falls back to when neither the URL nor storage says otherwise.
    */
    readonly defaultId: string;
    /**
    The colors shown as chips before a style's name, for the current theme.
    */
    paletteOf(style: TStyle, isDark: boolean): readonly string[];
}

/**
How many palette colors a menu entry shows as chips.
*/
const SWATCH_COUNT = 4;

export function createBuilderStyles<TStyle extends RegistryStyle>(
    source: BuilderStylesSource<TStyle>
): BuilderStyles {
    const { state, styles } = source;
    return {
        entries: (isDark) =>
            styles.map((style) => ({
                id: style.id,
                name: style.name,
                swatches: source.paletteOf(style, isDark).slice(0, SWATCH_COUNT),
            })),
        activeId: () => state.getActiveStyleId(),
        activeLabel: () => `Style: ${state.getActiveStyle().name} ▾`,
        defaultId: source.defaultId,
        storedId: () => state.readStoredStyleId(),
        apply: (id, shouldPersist) => {
            const applied = state.setActiveStyle(id, shouldPersist);
            return { fonts: applied.typography.fonts };
        },
        activeFonts: () => state.getActiveStyle().typography.fonts,
        onThemeChanged: () => {
            state.applyChromeVariables();
        },
    };
}
