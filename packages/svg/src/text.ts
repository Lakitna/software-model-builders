/**
 * Text measurement and font-stack helpers, shared by every renderer. The canvas
 * 2D context is created lazily and cached (a browser without one caches `null` and `textWidth`
 * falls back to `length * 8`), which also keeps this module safe to import outside a page.
 */

/**
 * Lazily created 2D context reused for text measurement. Creating the canvas is DOM work, so it is
 * deferred until the first measurement; a browser without a 2D context caches `null` so it is only
 * asked once. The context lives in a closure because module-level state must not be reassigned from
 * inside a function.
 */
const getMeasureContext = (() => {
    let context: CanvasRenderingContext2D | null | undefined;
    return (): CanvasRenderingContext2D | null | undefined => {
        if (context === undefined) {
            context = document.createElement('canvas').getContext('2d');
        }
        return context;
    };
})();

/**
Approximate rendered width of SVG text using the given font spec (canvas metrics).
*/
export function textWidth(text: string, font: string): number {
    const context = getMeasureContext();
    if (context === null || context === undefined) {
        return text.length * 8;
    }
    context.font = font;
    return context.measureText(text).width;
}

/**
 * The slice of a style's typography a font helper needs: any role with family/weight/size.
 */
export interface FontRole {
    family: string;
    weight: number;
    size: number;
}

/**
The role's primary family (when set) followed by the style's fallback stack.
*/
export function fontStack(role: FontRole, fallback: string): string {
    return role.family === '' ? fallback : `${role.family}, ${fallback}`;
}

/**
Canvas `measureText`-compatible font spec for a role.
*/
export function fontSpec(role: FontRole, fallback: string): string {
    return `${String(role.weight)} ${String(role.size)}px ${fontStack(role, fallback)}`;
}

/**
The slice of a style's typography the helpers below resolve a role from: its fallback stack and its
role map. Each builder names its own roles, so the map is any object whose every member is a font
role — not a fixed `Record<string, FontRole>`, which an interface would not satisfy.
*/
export interface StyledTypography<TRoles extends Record<keyof TRoles, FontRole>> {
    readonly typography: {
        readonly fallback: string;
        readonly roles: TRoles;
    };
}

/**
A style role's font stack, resolved through the style's own fallback.
*/
export function styleFontStack<TRoles extends Record<keyof TRoles, FontRole>>(
    style: StyledTypography<TRoles>,
    role: keyof TRoles & string
): string {
    return fontStack(style.typography.roles[role], style.typography.fallback);
}

/**
A style role's canvas font spec, resolved through the style's own fallback.
*/
export function styleFontSpec<TRoles extends Record<keyof TRoles, FontRole>>(
    style: StyledTypography<TRoles>,
    role: keyof TRoles & string
): string {
    return fontSpec(style.typography.roles[role], style.typography.fallback);
}

/**
The distance a rotated `<text>`'s baseline sits from whatever its ink hugs on the right. Rotated
text grows left from its baseline, so that baseline must clear the neighbour by half the band plus
2 px of ink, with the band taken as `role.size + 6`. Pure arithmetic: the caller still decides what
the title hugs.
*/
export function titleClearance(role: FontRole): number {
    return (role.size + 6) / 2 + 2;
}

/**
 * Greedy word wrap by MEASURED width (works for any typeface — script and mono fonts vary
 * far too much for char-count heuristics). `\n` are explicit breaks; blank lines are kept so they
 * reserve vertical space; overlong words are hard-broken. Returns [] for empty text.
 */
export function wrapToWidth(text: string, maxWidth: number, font: string): string[] {
    const lines: string[] = [];
    if (text === '') {
        return lines;
    }
    for (const paragraph of text.split('\n')) {
        if (paragraph === '') {
            lines.push('');
            continue;
        }
        // Never wrap a collapsed column: a non-positive width returns the paragraph unwrapped
        // (agent_memory/layout-and-export.md).
        if (maxWidth <= 0) {
            lines.push(paragraph);
            continue;
        }
        let current = '';
        const flush = (): void => {
            if (current === '') {
                return;
            }

            lines.push(current);
            current = '';
        };
        const words = paragraph.split(/\s+/u).filter((w) => w !== '');
        for (const word of words) {
            const candidate = current === '' ? word : `${current} ${word}`;
            if (textWidth(candidate, font) <= maxWidth) {
                current = candidate;
                continue;
            }
            flush();
            if (textWidth(word, font) <= maxWidth) {
                current = word;
                continue;
            }
            let chunk = '';
            for (const ch of word) {
                if (chunk !== '' && textWidth(chunk + ch, font) > maxWidth) {
                    lines.push(chunk);
                    chunk = ch;
                } else {
                    chunk += ch;
                }
            }
            current = chunk;
        }
        flush();
    }
    return lines;
}
