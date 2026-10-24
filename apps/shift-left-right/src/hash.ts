/**
Deterministic seed hash for this builder's hand-drawn jitter (XOR-multiply).

Deliberately app-local: the pyramid builder hashes its seeds differently (multiply-XOR), each
jitter stream is tuned to its own hash, and `tests/unit/hash.test.ts` pins the exact outputs.
Merging the two would move every jittered edge in both drawings.
*/
export function hashNumbers(nums: number[]): number {
    let h = 2_166_136_261;
    for (const n of nums) {
        h = Math.imul(h ^ Math.round(n), 16_777_619);
    }
    return h >>> 0;
}
