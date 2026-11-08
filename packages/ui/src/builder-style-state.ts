/**
 * The active-style triple every builder used to wire by hand: the state machine, the shell's
 * `BuilderStyles` view, and the renderer's `getActiveStyle()`.
 *
 * The three apps wrote the same lines with exactly one difference — how a style's palette chips are
 * derived (`layers` for the pyramid, `curves` for the graph, the region ramp for the mindsets). That
 * `paletteOf` is the only thing a builder supplies.
 */

import type { BuilderStyles } from './builder-app';
import { type RegistryStyle, createBuilderStyles } from './builder-styles';
import { type StyleState, STYLE_STORAGE_KEY, createStyleState } from './style-state';

export interface BuilderStyleStateOptions<TStyle extends RegistryStyle> {
    /**
    Every registered style, in menu order.
    */
    readonly styles: readonly TStyle[];
    /**
    The style used when neither the URL nor storage says otherwise.
    */
    readonly defaultId: string;
    /**
    Look a style up by id; unknown ids fall back to the default.
    */
    readonly resolve: (id: string | null | undefined) => TStyle;
    readonly isValidId: (id: string | null | undefined) => id is string;
    /**
    The colors shown as chips before a style's name, for the current theme.
    */
    readonly paletteOf: (style: TStyle, isDark: boolean) => readonly string[];
}

export interface BuilderStyleState<TStyle extends RegistryStyle> {
    /**
    The registry the shell reads.
    */
    readonly builderStyles: BuilderStyles;
    /**
    The active style, for the renderers and the editor.
    */
    getActiveStyle(): TStyle;
}

export function createBuilderStyleState<TStyle extends RegistryStyle>(
    options: BuilderStyleStateOptions<TStyle>
): BuilderStyleState<TStyle> {
    const state: StyleState<TStyle> = createStyleState<TStyle>({
        storageKey: STYLE_STORAGE_KEY,
        defaultId: options.defaultId,
        resolve: options.resolve,
        isValidId: options.isValidId,
    });
    return {
        builderStyles: createBuilderStyles({
            state,
            styles: options.styles,
            defaultId: options.defaultId,
            paletteOf: options.paletteOf,
        }),
        getActiveStyle: () => state.getActiveStyle(),
    };
}
