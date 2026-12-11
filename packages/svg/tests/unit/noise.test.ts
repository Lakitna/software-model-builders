/**
 * Contract tests for the deterministic noise core (backs the apps' hand-drawn-jitter behavior;
 * the visual result is guarded by the apps' screenshot baselines).
 */
import { describe, expect, it } from 'vitest';

import { mulberry32, smoothNoise } from '../../src/index';

describe('mulberry32', () => {
    it('is deterministic for the same seed', () => {
        const a = mulberry32(42);
        const b = mulberry32(42);
        for (let index = 0; index < 10; index++) {
            expect(a()).toBe(b());
        }
    });

    it('differs across seeds', () => {
        const a = mulberry32(1);
        const b = mulberry32(2);
        expect([a(), a()]).not.toEqual([b(), b()]);
    });

    it('stays in [0, 1)', () => {
        const rand = mulberry32(7);
        for (let index = 0; index < 200; index++) {
            const value = rand();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
    });

    it('pins the first sample for seed 1', () => {
        expect(mulberry32(1)()).toBe(0.6270739405881613);
    });
});

describe('RISK-pkg-svg-07 smoothNoise', () => {
    it('is deterministic and bounded to [-1, 1]', () => {
        const a = smoothNoise(99);
        const b = smoothNoise(99);
        for (let t = 0; t < 50; t++) {
            const value = a(t / 7);
            expect(value).toBeCloseTo(b(t / 7), 10);
            expect(value).toBeGreaterThanOrEqual(-1.000001);
            expect(value).toBeLessThanOrEqual(1.000001);
        }
    });

    it('actually moves', () => {
        const noise = smoothNoise(5);
        const seen = new Set<number>();
        for (let t = 0; t < 20; t++) {
            seen.add(noise(t));
        }
        expect(seen.size).toBeGreaterThan(1);
    });

    it('pins the value at t = 1 for seed 99', () => {
        expect(smoothNoise(99)(1)).toBeCloseTo(-0.3869709494884674, 12);
    });
});
