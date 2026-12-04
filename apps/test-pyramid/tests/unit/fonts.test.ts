/**
 * Component tests for the style↔font agreement (RISK-app-pyr-18).
 *
 * The manifest-vs-disk contract moved to `@repo/fonts` (packages/fonts/tests/unit/fonts.test.ts)
 * when the pipeline was extracted; this file keeps the app-side half, which needs the style
 * registry: every face a style declares must be bundled, Classic must stay on the system
 * stack, and every other style must bring at least one face.
 */
import { describe, expect, it } from 'vitest';

import { FONT_FACES } from '@repo/fonts';

import { STYLES, getStyle } from '../../src/styles';

describe('style fonts vs the bundled manifest', () => {
    it('resolves every face a style declares', () => {
        for (const style of STYLES) {
            for (const [family, weight] of style.typography.fonts) {
                const isBundled = FONT_FACES.some(
                    (face) => face.family === family && face.weight === weight
                );
                expect(isBundled, `${style.id}: ${family} ${String(weight)}`).toBe(true);
            }
        }
    });

    it('keeps Classic on the system font stack', () => {
        expect(getStyle('classic').typography.fonts).toEqual([]);
    });

    it('gives every non-classic style at least one bundled face', () => {
        for (const style of STYLES) {
            if (style.id === 'classic') {
                continue;
            }
            expect(style.typography.fonts.length, style.id).toBeGreaterThan(0);
        }
    });
});
