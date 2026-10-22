/**
 * Generic style registry (PLAN.md §6.4). Ids are public API: they live in shared URLs (`#s=`)
 * and localStorage — never rename a shipped id. The registry owns lookup, validation and the
 * forward-compatible fallback; the style *data* stays in each app.
 */

export const DEFAULT_STYLE_ID = 'classic';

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
