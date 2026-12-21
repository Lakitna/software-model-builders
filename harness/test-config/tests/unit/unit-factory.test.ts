/**
 * RISK-harness-test-config-01 / RISK-harness-test-config-02 / RISK-harness-test-config-03 /
 * RISK-harness-test-config-04 / RISK-harness-test-config-05 — the unit factory keeps its one shape:
 * `node` environment, unit-test collection, explicit imports, restored mocks and shuffled file and
 * test order.
 */
import { describe, expect, it } from 'vitest';

import { defineUnitTestConfig } from '../../src/index';

describe('RISK-harness-test-config-01 the unit factory keeps its one shape', () => {
    it('runs node with explicit imports, restored mocks and shuffled order', () => {
        const unit = defineUnitTestConfig();
        const testOptions = unit.test;
        if (testOptions === undefined) {
            throw new Error('unit.test is missing');
        }
        const { sequence } = testOptions;

        expect(testOptions.environment).toBe('node');
        expect(testOptions.include).toEqual(['tests/unit/**/*.test.ts']);
        expect(testOptions.globals).toBe(false);
        expect(testOptions.restoreMocks).toBe(true);
        expect(sequence === undefined ? undefined : sequence.shuffle).toEqual({
            files: true,
            tests: true,
        });
    });
});
