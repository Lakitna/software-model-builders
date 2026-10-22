/**
 * Style registry. Adding a visual language = one new file + one entry here.
 * Ids are public API: they live in shared URLs (`#s=`) and localStorage — never rename.
 * The registry machinery is shared (`@repo/styles`, PLAN.md §6.4); this file supplies the data.
 */
import { createStyleRegistry } from '@repo/styles';

import { bartoszStyle } from './bartosz';
import { classicStyle } from './classic';
import { contrastStyle } from './contrast';
import { deStijlStyle } from './de-stijl';
import { draftsmanStyle } from './draftsman';
import { toonStyle } from './toon';
import type { PyramidStyle } from './types';
import { unicornStyle } from './unicorn';

export type { PyramidStyle } from './types';
export { DEFAULT_STYLE_ID } from '@repo/styles';

const registry = createStyleRegistry<PyramidStyle>([
    classicStyle,
    draftsmanStyle,
    contrastStyle,
    toonStyle,
    deStijlStyle,
    unicornStyle,
    bartoszStyle,
]);

export const STYLES = registry.styles;

export function isValidStyleId(id: string | null | undefined): id is string {
    return registry.isValidStyleId(id);
}

/**
Resolve a style by id, falling back to classic for unknown/absent ids (forward-compat).
*/
export function getStyle(id: string | null | undefined): PyramidStyle {
    return registry.getStyle(id);
}

export { classicStyle } from './classic';
