/**
 * Style registry. Adding a visual language = one new file + one entry here.
 * Ids are public API: they live in shared URLs (`#s=`) and localStorage — never rename.
 * The registry machinery is shared (`@repo/styles`); this file supplies the data.
 */
import { defineStyleRegistry } from '@repo/styles';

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

export const { STYLES, isValidStyleId, getStyle } = defineStyleRegistry<GraphStyle>([
    classicStyle,
    draftsmanStyle,
    contrastStyle,
    toonStyle,
    deStijlStyle,
    unicornStyle,
    bartoszStyle,
]);

export { classicStyle } from './classic';
