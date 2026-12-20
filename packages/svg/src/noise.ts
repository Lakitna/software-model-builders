/**
 * Deterministic noise core: the hand-drawn jitter and sparkle placement both
 * builders use. `mulberry32` is the seeded PRNG, `smoothNoise` the band-limited 1D noise built
 * on it. Seed *hashing* lives next door in `./hash` — one FNV-1a implementation shared by both
 * builders.
 */

export function mulberry32(seed: number): () => number {
    let state = seed;
    return () => {
        // `state` is only ever read through 32-bit bitwise operators below, so truncating here
        // (instead of wrapping to int32) produces exactly the same stream.
        state = Math.trunc(state);
        // oxfmt lowercases hex digits while `unicorn/number-literal-case` wants them upper-case; the
        // `mulberry32` increment below keeps its exact value in lower-case hex.
        // oxlint-disable-next-line unicorn/number-literal-case -- the increment literal must stay lower-case for oxfmt.
        state = Math.trunc(state + 0x6d_2b_79_f5);
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
    };
}

/**
 * Smooth 1D noise: a few sine harmonics with random frequency and phase, normalized to
 * [-1, 1]. Independent per-point randomness reads as sawtooth; a band-limited sum flows
 * like an actual hand stroke even at large amplitudes.
 */
export function smoothNoise(seed: number): (t: number) => number {
    const rand = mulberry32(seed);
    const waves = [
        { a: 1, f: 0.7 + rand() * 0.6 },
        { a: 0.5, f: 1.9 + rand() * 1.1 },
        { a: 0.22, f: 3.4 + rand() * 1.6 },
    ];
    const phases = waves.map(() => rand() * Math.PI * 2);
    const norm = waves.reduce((sum, w) => sum + w.a, 0);
    return (t) =>
        waves.reduce(
            (sum, w, index) => sum + w.a * Math.sin(2 * Math.PI * w.f * t + phases[index]),
            0
        ) / norm;
}
