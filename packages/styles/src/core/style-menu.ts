/**
 * The style ids every builder offers, in menu order.
 *
 * Ids are public API — they appear in shared URLs (`#s=`) and localStorage, so a viewer's stored
 * style must mean the same thing in every builder. The style *objects* stay in the apps; only the
 * ids and their order are shared.
 */

export const STYLE_MENU = [
    'classic',
    'draftsman',
    'contrast',
    'toon',
    'de-stijl',
    'unicorn',
    'bartosz',
] as const;

export type StyleId = (typeof STYLE_MENU)[number];

export function isStyleId(value: string): value is StyleId {
    return (STYLE_MENU as readonly string[]).includes(value);
}
