/**
This builder's style registry, in menu order.

Style ids are public API: they travel in `#s=` and in the viewer's stored preference (the storage key
is shared with the other builders, so a viewer who picked `toon` on the pyramid opens this app in
`toon` too). Never rename a shipped id — add a new one.
*/
import { classicStyle } from './classic';
import { draftsmanStyle } from './draftsman';
import type { MindsetsStyle } from './style-kit';
import { toonStyle } from './toon';

export type { MindsetsStyle } from './style-kit';

export const STYLES: readonly MindsetsStyle[] = [classicStyle, toonStyle, draftsmanStyle];

export const DEFAULT_STYLE_ID = 'classic';

/**
Whether an id names a registered style. Guards anything read back from storage or the URL.
*/
export function isValidStyleId(id: string | null | undefined): id is string {
    return id !== null && id !== undefined && STYLES.some((style) => style.id === id);
}

export function getStyle(id: string | undefined): MindsetsStyle {
    return STYLES.find((style) => style.id === id) ?? classicStyle;
}

/**
The colour a region gets when it carries no override: the style's ramp, cycled so a model with more
mindsets than colours still looks deliberate.
*/
export function regionColor(style: MindsetsStyle, index: number, isDark: boolean): string {
    const ramp = isDark ? style.regions.dark : style.regions.light;
    return ramp[index % ramp.length];
}
