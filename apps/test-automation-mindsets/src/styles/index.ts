/**
This builder's style registry, in the house order every builder uses.

Style ids are public API: they travel in `#s=` and in the viewer's stored preference (the storage key
is shared with the other builders, so a viewer who picked `toon` on the pyramid opens this app in
`toon` too). Never rename a shipped id — add a new one. The list is the same seven looks the graph and
the pyramid ship, in the same order, so switching apps never loses the viewer's choice.
*/
import { defineStyleRegistry } from '@repo/styles';

import { bartoszStyle } from './bartosz';
import { classicStyle } from './classic';
import { contrastStyle } from './contrast';
import { deStijlStyle } from './de-stijl';
import { draftsmanStyle } from './draftsman';
import type { MindsetsStyle } from './style-kit';
import { toonStyle } from './toon';
import { unicornStyle } from './unicorn';

export { DEFAULT_STYLE_ID } from '@repo/styles';
export type { MindsetsStyle } from './style-kit';

export const { STYLES, isValidStyleId, getStyle } = defineStyleRegistry<MindsetsStyle>([
    classicStyle,
    draftsmanStyle,
    contrastStyle,
    toonStyle,
    deStijlStyle,
    unicornStyle,
    bartoszStyle,
]);

/**
The colour a region gets when it carries no override: the style's ramp, cycled so a model with more
mindsets than colours still looks deliberate.
*/
export function regionColor(style: MindsetsStyle, index: number, isDark: boolean): string {
    const ramp = isDark ? style.regions.dark : style.regions.light;
    return ramp[index % ramp.length];
}
