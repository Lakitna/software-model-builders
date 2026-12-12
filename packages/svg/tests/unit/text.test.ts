/**
 * Contract tests for `wrapToWidth` (backs the apps' label wrapping; the visual result is
 * guarded by the apps' screenshot baselines). The five cases pin word wrap by measured
 * width, blank lines kept as vertical space, overlong-word hard breaks and the
 * non-positive-width no-wrap branch. The canvas-less stub in `setup.ts` makes every width
 * exactly `text.length * 8`.
 */
import { describe, expect, it } from 'vitest';

import { wrapToWidth } from '../../src/index';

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

    it('returns each paragraph unwrapped for a non-positive width', () => {
        expect(wrapToWidth('aaa bbb ccc', 0, 'x')).toEqual(['aaa bbb ccc']);
        expect(wrapToWidth('aaa bbb ccc', -8, 'x')).toEqual(['aaa bbb ccc']);
    });

    it('keeps one line per paragraph for a non-positive width', () => {
        expect(wrapToWidth('aaa bbb\nccc', 0, 'x')).toEqual(['aaa bbb', 'ccc']);
    });
});
