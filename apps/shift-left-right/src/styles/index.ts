/**
 * Style registry. Adding a visual language = one new file + one entry in `BY_ID`.
 * Ids are public API: they live in shared URLs (`#s=`) and localStorage — never rename.
 * The registry machinery and the menu order are shared (`@repo/styles`); this file supplies the data.
 */
import { STYLE_MENU, defineStyleRegistry, requireStyleValidator, type StyleId } from '@repo/styles';

import { vocabulary } from '../vocabulary';
import { bartoszStyle } from './bartosz';
import { classicStyle } from './classic';
import { contrastStyle } from './contrast';
import { deStijlStyle } from './de-stijl';
import { draftsmanStyle } from './draftsman';
import { toonStyle } from './toon';
import type { GraphStyle } from './types';
import { unicornStyle } from './unicorn';

export { DEFAULT_STYLE_ID } from '@repo/styles';
export type { GraphStyle } from './types';

/**
The styles keyed by the shared menu id; the `Record` is the exhaustiveness check — a missing style
is a type error, and `STYLE_MENU` alone decides the order.
*/
const BY_ID: Record<StyleId, GraphStyle> = {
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

export const { validateStyle, validateAllStyles } = requireStyleValidator(vocabulary, STYLES);

export { classicStyle } from './classic';
