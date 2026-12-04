/**
 * Contract tests for the shared text/geometry helpers (backs the apps' label-wrapping and
 * sparkle behavior; the visual result is guarded by the apps' screenshot baselines). The
 * canvas-less stub in `setup.ts` makes every width exactly `text.length * 8`.
 */
import { describe, expect, it } from 'vitest';

import {
    fontSpec,
    round2,
    sparkleStar,
    styleFontSpec,
    styleFontStack,
    textWidth,
    titleClearance,
    wrapToWidth,
} from '../../src/index';

describe('RISK-pkg-svg-02 round2', () => {
    it('keeps two decimals', () => {
        expect(round2(1.234)).toBe(1.23);
        expect(round2(2.5)).toBe(2.5);
    });
});

describe('RISK-pkg-svg-02 textWidth fallback (no canvas)', () => {
    it('measures 8px per character', () => {
        expect(textWidth('abcd', 'x')).toBe(32);
    });
});

describe('RISK-pkg-svg-02 wrapToWidth', () => {
    it('wraps by measured width', () => {
        expect(wrapToWidth('aaa bbb ccc', 24, 'x')).toEqual(['aaa', 'bbb', 'ccc']);
    });

    it('keeps blank lines as vertical space', () => {
        expect(wrapToWidth('a\n\nb', 24, 'x')).toEqual(['a', '', 'b']);
    });

    it('hard-breaks words longer than the line', () => {
        expect(wrapToWidth('xxxxxxxx', 24, 'x')).toEqual(['xxx', 'xxx', 'xx']);
    });

    it('returns no lines for empty text', () => {
        expect(wrapToWidth('', 24, 'x')).toEqual([]);
    });

    it('returns each paragraph unwrapped for a non-positive width', () => {
        expect(wrapToWidth('aaa bbb ccc', 0, 'x')).toEqual(['aaa bbb ccc']);
        expect(wrapToWidth('aaa bbb ccc', -8, 'x')).toEqual(['aaa bbb ccc']);
    });

    it('keeps one line per paragraph for a non-positive width', () => {
        expect(wrapToWidth('aaa bbb\nccc', 0, 'x')).toEqual(['aaa bbb', 'ccc']);
    });
});

describe('RISK-pkg-svg-02 fontSpec', () => {
    it('joins weight, size and the family+fallback stack', () => {
        const role = { family: 'Jost', weight: 500, size: 20 };
        expect(fontSpec(role, 'sans-serif')).toBe('500 20px Jost, sans-serif');
    });

    it('falls back to the bare stack for an empty family', () => {
        const role = { family: '', weight: 400, size: 16 };
        expect(fontSpec(role, 'sans-serif')).toBe('400 16px sans-serif');
    });
});

describe('RISK-pkg-svg-02 styleFontSpec / styleFontStack', () => {
    const style = {
        typography: {
            fallback: 'sans-serif',
            roles: {
                title: { family: 'Jost', weight: 500, size: 20 },
                notes: { family: '', weight: 400, size: 14 },
            },
        },
    };

    it('resolves a role through the style fallback', () => {
        expect(styleFontStack(style, 'title')).toBe('Jost, sans-serif');
        expect(styleFontSpec(style, 'title')).toBe('500 20px Jost, sans-serif');
    });

    it('falls back to the bare stack for an empty family', () => {
        expect(styleFontStack(style, 'notes')).toBe('sans-serif');
        expect(styleFontSpec(style, 'notes')).toBe('400 14px sans-serif');
    });
});

describe('RISK-pkg-svg-02 titleClearance', () => {
    it('turns a role’s size into a rotated title’s baseline clearance', () => {
        expect(titleClearance({ family: '', weight: 400, size: 14 })).toBe(12);
        expect(titleClearance({ family: '', weight: 400, size: 20 })).toBe(15);
    });
});

describe('RISK-pkg-svg-02 sparkleStar', () => {
    it('draws a closed four-point star', () => {
        const d = sparkleStar(10, 10, 4);
        expect(d.startsWith('M')).toBe(true);
        expect(d.endsWith('Z')).toBe(true);
        expect((d.match(/L/gu) ?? []).length).toBe(7);
    });
});
