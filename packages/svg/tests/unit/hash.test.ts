/**
 * Pins the seed hash. These values are the *drawing's* seed: both builders' jitter, sparkle and
 * leader positions derive from them, so a change here moves every wobble on the canvas and in
 * every visual baseline.
 *
 * Do not update these numbers to make a refactor pass. Restore the implementation.
 */
import { describe, expect, it } from 'vitest';

import { hashNumbers } from '../../src/hash';

describe('RISK-pkg-svg-01 hashNumbers', () => {
    it('pins the seeded values both builders draw with', () => {
        expect(hashNumbers([0])).toBe(84_696_351);
        expect(hashNumbers([1])).toBe(67_918_732);
        expect(hashNumbers([1, 2, 3])).toBe(1_456_420_779);
        expect(hashNumbers([7, 91, 3, 480])).toBe(907_623_364);
    });

    it('rounds fractional seeds and folds negative ones without losing determinism', () => {
        expect(hashNumbers([-4, 12.6, 99])).toBe(3_631_600_435);
        expect(hashNumbers([-4, 13, 99])).toBe(hashNumbers([-4, 12.6, 99]));
    });
});
