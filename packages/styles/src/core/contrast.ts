/**
 * Pure WCAG contrast maths (PLAN.md §6.4) — the block both source repos' validators shared
 * verbatim. No DOM, no style types: strings in, numbers out.
 */

export function channelLuminance(value8bit: number): number {
    const c = value8bit / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(hex);
    if (m === null) return 0;
    const n = Number.parseInt(m[1], 16);
    return (
        0.2126 * channelLuminance((n >> 16) & 0xFF) +
        0.7152 * channelLuminance((n >> 8) & 0xFF) +
        0.0722 * channelLuminance(n & 0xFF)
    );
}

/**
Contrast ratio between two #rrggbb colors (1..21). Ignores alpha suffixes.
*/
export function contrastRatio(a: string, b: string): number {
    const la = relativeLuminance(a.slice(0, 7));
    const lb = relativeLuminance(b.slice(0, 7));
    const [hi, lo] = la > lb ? [la, lb] : [lb, la];
    return (hi + 0.05) / (lo + 0.05);
}

export interface StyleIssue {
    style: string;
    theme: 'light' | 'dark';
    what: string;
    ratio: number;
    required: number;
}
