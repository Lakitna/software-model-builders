/**
 * Deterministic seed hash for the hand-drawn jitter: 32-bit FNV-1a.
 *
 * There is exactly one implementation and therefore one stream — both builders seed their jitter,
 * sparkles and leader lines from this. A change here moves every wobble in both drawings, so the
 * pinned values in `tests/hash.test.ts` are the drawing's seed, not numbers to update to make a
 * refactor pass.
 */

/**
FNV-1a offset basis — the hash of an empty seed.
*/
const FNV_OFFSET_BASIS = 2_166_136_261;

/**
FNV prime.
*/
const FNV_PRIME = 16_777_619;

/**
Hash a sequence of seeds (model values, the style's salt, pixel coordinates) to a 32-bit unsigned
integer. Fractional seeds are rounded; negative ones fold through the XOR like any other value.
*/
export function hashNumbers(seeds: readonly number[]): number {
    let h = FNV_OFFSET_BASIS;
    for (const seed of seeds) {
        h = Math.imul(h ^ Math.round(seed), FNV_PRIME);
    }
    return h >>> 0;
}
