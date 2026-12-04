/**
 * RISK-pkg-styles-11 — one canvas vocabulary, with role accessors so shared code never assumes a
 * painter's token name.
 *
 * `CanvasTokens` is the part every painter shares; each app extends it in its own `styles/types.ts`
 * with the tokens its geometry needs. The object below is minimal but complete so a missing shared
 * token fails to compile here before it fails in an app.
 */
import { describe, expect, it } from 'vitest';

import { groundOf, inkOf, type CanvasTokens } from '../../src/index';

const canvas: CanvasTokens = {
    background: '#ffffff',
    title: '#000000',
    ink: '#111111',
    chip: '#eeeeee',
    chipStroke: '#cccccc',
    chipText: '#222222',
    hint: '#999999',
};

describe('RISK-pkg-styles-11 canvas roles', () => {
    it('reads the ground and ink every painter shares', () => {
        expect(groundOf(canvas)).toBe('#ffffff');
        expect(inkOf(canvas)).toBe('#111111');
    });
});
