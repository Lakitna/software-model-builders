/**
Font resolution for a style role: the CSS family list, and the canvas `measureText` shorthand.
*/

import { fontSpec as sharedFontSpec, fontStack as sharedFontStack } from '@repo/svg';
import { type GraphStyle, type StyleRole } from '../styles/types';

/**
The role's primary family (when set) followed by the style's fallback stack.
*/
export function fontStack(style: GraphStyle, role: StyleRole): string {
    return sharedFontStack(style.typography.roles[role], style.typography.fallback);
}

/**
Canvas `measureText`-compatible font spec for a role.
*/
export function fontSpec(style: GraphStyle, role: StyleRole): string {
    return sharedFontSpec(style.typography.roles[role], style.typography.fallback);
}
