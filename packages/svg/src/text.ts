/**
 * Text measurement and font-stack helpers (PLAN.md §6.5), shared by both renderers. The canvas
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
 * The slice of a style's typography a font helper needs: any role with family/weight/size, plus
 * the fallback stack. Both apps' `StyleTypography` satisfy it structurally.
 */
export interface FontRole {
    family: string;
    weight: number;
    size: number;
}

export interface FontTypography<R extends string> {
    fallback: string;
    roles: Record<R, FontRole>;
}

/**
The role's primary family (when set) followed by the style's fallback stack.
*/
export function fontStack<R extends string>(
    typography: FontTypography<R>,
    role: R
): string {
    const r = typography.roles[role];
    return r.family === ''
        ? typography.fallback
        : `${r.family}, ${typography.fallback}`;
}

/**
Canvas `measureText`-compatible font spec for a role.
*/
export function fontSpec<R extends string>(
    typography: FontTypography<R>,
    role: R
): string {
    const r = typography.roles[role];
    return `${String(r.weight)} ${String(r.size)}px ${fontStack(typography, role)}`;
}

/**
 * Greedy word wrap by MEASURED width (works for any typeface — script and mono fonts vary
 * far too much for char-count heuristics). `\n` are explicit breaks; blank lines are kept so they
 * reserve vertical space; overlong words are hard-broken. Returns [] for empty text.
 */
export function wrapToWidth(text: string, maxWidth: number, font: string): string[] {
    const lines: string[] = [];
    if (text === '') return lines;
    for (const paragraph of text.split('\n')) {
        if (paragraph === '') {
            lines.push('');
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
        const words = paragraph.split(/\s+/).filter((w) => w !== '');
        for (const word of words) {
            const candidate = current === '' ? word : current + ' ' + word;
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
