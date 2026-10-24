/**
Deterministic seed hash for this builder's hand-drawn jitter (multiply-XOR).

Deliberately app-local: the graph builder hashes its seeds differently (XOR-multiply), each jitter
stream is tuned to its own hash, and `tests/unit/hash.test.ts` pins the exact outputs. Merging the
two would move every jittered edge in both drawings.
*/
export function hashNumbers(nums: number[]): number {
    let h = 2_166_136_261;
    for (const n of nums) {
        h ^= Math.imul(Math.round(n), 16_777_619);
    }
    return h >>> 0;
}
