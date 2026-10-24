/**
 * Pins the pyramid builder's seed hash. `hashNumbers` is deliberately *not* shared with the graph
 * builder — the two hash differently (multiply-XOR here, XOR-multiply there) and each builder's
 * hand-drawn jitter is tuned to its own stream. These exact values are the drawing's seed: if one
 * of them changes, every jittered edge on the canvas and in every baseline moves.
 *
 * Do not update these numbers to make a "deduplicated" hash pass. Restore the implementation.
 */
import { describe, expect, it } from 'vitest';

import { hashNumbers } from '../../src/hash';

describe('hashNumbers (test-pyramid stream)', () => {
    it('hashes the empty seed to the FNV offset basis', () => {
        expect(hashNumbers([])).toBe(2_166_136_261);
    });

    it('pins the seeded values the jitter is tuned to', () => {
        expect(hashNumbers([0])).toBe(2_166_136_261);
        expect(hashNumbers([1])).toBe(2_149_358_678);
        expect(hashNumbers([1, 2, 3])).toBe(2_166_135_753);
        expect(hashNumbers([7, 91, 3, 480])).toBe(1_042_214_552);
    });

    it('rounds fractional seeds and folds negative ones without losing determinism', () => {
        expect(hashNumbers([-4, 12.6, 99])).toBe(350_481_375);
        expect(hashNumbers([-4, 13, 99])).toBe(hashNumbers([-4, 12.6, 99]));
    });

    it('stays an unsigned 32-bit integer', () => {
        for (const seed of [[], [1], [7, 91, 3, 480], [-4, 12.6, 99]]) {
            const value = hashNumbers(seed);
            expect(Number.isSafeInteger(value), String(seed)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThanOrEqual(4_294_967_295);
        }
    });
});
