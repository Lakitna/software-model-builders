/**
 * Generic style registry. Ids are public API: they live in shared URLs (`#s=`)
 * and localStorage — never rename a shipped id. The registry owns lookup, validation and the
 * forward-compatible fallback; the style *data* stays in each app.
 */

import type { StyleId } from './style-menu';

export const DEFAULT_STYLE_ID: StyleId = 'classic';

export interface StyleRegistry<TStyle extends { id: string; name: string }> {
    readonly styles: readonly TStyle[];
    /**
    True when `id` names a registered style; null/undefined-safe by design.
    */
    isValidStyleId(id: string | null | undefined): id is string;
    /**
    Resolve a style by id, falling back for unknown/absent ids (forward-compat).
    */
    getStyle(id: string | null | undefined): TStyle;
}

export function createStyleRegistry<TStyle extends { id: string; name: string }>(
    styles: readonly TStyle[],
    fallbackId: string = DEFAULT_STYLE_ID
): StyleRegistry<TStyle> {
    const fallback = styles.find((style) => style.id === fallbackId);
    if (fallback === undefined) {
        throw new Error(`Style registry has no fallback style "${fallbackId}"`);
    }
    return {
        styles,
        isValidStyleId(id): id is string {
            return typeof id === 'string' && styles.some((style) => style.id === id);
        },
        getStyle(id) {
            return styles.find((style) => style.id === id) ?? fallback;
        },
    };
}

/**
The registry seen the way an app's `styles/index.ts` wants it, under the names every builder
already exports (`STYLES`, `isValidStyleId`, `getStyle`). A builder supplies only its style list.
*/
export interface StyleModule<TStyle extends { id: string; name: string }> {
    readonly STYLES: readonly TStyle[];
    /**
    Property syntax (not method syntax) so an app can destructure it without
    `@typescript-eslint/unbound-method` warning about `this`.
    */
    readonly isValidStyleId: (id: string | null | undefined) => id is string;
    readonly getStyle: (id: string | null | undefined) => TStyle;
}

export function defineStyleRegistry<TStyle extends { id: string; name: string }>(
    styles: readonly TStyle[],
    fallbackId: string = DEFAULT_STYLE_ID
): StyleModule<TStyle> {
    const registry = createStyleRegistry(styles, fallbackId);
    return {
        STYLES: registry.styles,
        isValidStyleId: (id) => registry.isValidStyleId(id),
        getStyle: (id) => registry.getStyle(id),
    };
}
