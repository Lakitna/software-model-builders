/**
This builder's style registry, in the house order every builder uses.

Style ids are public API: they travel in `#s=` and in the viewer's stored preference (the storage key
is shared with the other builders, so a viewer who picked `toon` on the pyramid opens this app in
`toon` too). Never rename a shipped id — add a new one. The list is the same seven looks the graph and
the pyramid ship, in the same order, so switching apps never loses the viewer's choice.
*/
import { STYLE_MENU, defineStyleRegistry, requireStyleValidator, type StyleId } from '@repo/styles';

import { vocabulary } from '../vocabulary';
import { bartoszStyle } from './bartosz';
import { classicStyle } from './classic';
import { contrastStyle } from './contrast';
import { deStijlStyle } from './de-stijl';
import { draftsmanStyle } from './draftsman';
import { toonStyle } from './toon';
import type { MindsetsStyle } from './types';
import { unicornStyle } from './unicorn';

export { DEFAULT_STYLE_ID } from '@repo/styles';
export type { MindsetsStyle } from './types';

/**
The styles keyed by the shared menu id; the `Record` is the exhaustiveness check — a missing style
is a type error, and `STYLE_MENU` alone decides the order.
*/
const BY_ID: Record<StyleId, MindsetsStyle> = {
    classic: classicStyle,
    draftsman: draftsmanStyle,
    contrast: contrastStyle,
    toon: toonStyle,
    'de-stijl': deStijlStyle,
    unicorn: unicornStyle,
    bartosz: bartoszStyle,
};

export const { STYLES, isValidStyleId, getStyle } = defineStyleRegistry(
    STYLE_MENU.map((id) => BY_ID[id])
);

export const { validateAllStyles } = requireStyleValidator(vocabulary, STYLES);

/**
The colour a region gets when it carries no override: the style's ramp, cycled so a model with more
mindsets than colours still looks deliberate.
*/
export function regionColor(style: MindsetsStyle, index: number, isDark: boolean): string {
    const ramp = isDark ? style.regions.dark : style.regions.light;
    return ramp[index % ramp.length];
}
