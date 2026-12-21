/**
 * RISK-harness-oxlintcfg-02 to RISK-harness-oxlintcfg-05 / RISK-harness-oxlintcfg-06 to
 * RISK-harness-oxlintcfg-11 — the portable strict factory is the whole base ruleset and the caller owns
 * every repo-specific choice.
 *
 * Silent regressions on a correct tree:
 *  - RISK-harness-oxlintcfg-02 to -05: a category, plugin set or limit drifts from the owner's strict
 *    base (for example `nursery` turns on, a plugin leaves the confirmed set, or the `max-params`
 *    limit changes), or the factory embeds a repo path or workspace-specific rule exception in its
 *    defaults, so the shared preset weakens, strengthens or stops being portable with no failing
 *    run.
 *  - RISK-harness-oxlintcfg-06 to -10: the factory ignores a caller option, so a consumer's documented
 *    ignore, rule exception, override or linter option is silently lost.
 *  - RISK-harness-oxlintcfg-11: the base rules overwrite a caller's rule exception on a base rule, so a
 *    documented exception on `complexity` or `max-params` is silently lost.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { strictConfig } from '../../src/index';

const EXPECTED_CATEGORIES = {
    correctness: 'error',
    suspicious: 'error',
    pedantic: 'error',
    perf: 'error',
    style: 'error',
    restriction: 'error',
    nursery: 'off',
};

const EXPECTED_PLUGINS = ['eslint', 'typescript', 'unicorn', 'oxc'];

const REPO_TOKENS = ['apps/', 'harness/', 'packages/', 'tools/', 'tests/'];

describe('RISK-harness-oxlintcfg-02 the base sets the six strict categories to error and nursery to off', () => {
    it('sets the six strict categories to error and nursery to off', () => {
        const config = strictConfig();

        expect(config.categories).toStrictEqual(EXPECTED_CATEGORIES);
        expect(config.categories.nursery).toBe('off');
    });
});

describe('RISK-harness-oxlintcfg-03 the base enables the confirmed plugin set', () => {
    it('enables exactly the confirmed plugin set and never nursery', () => {
        const config = strictConfig();

        expect(config.plugins).toStrictEqual(EXPECTED_PLUGINS);
        expect(config.plugins).not.toContain('nursery');
        expect(config.plugins).not.toContain('import');
        expect(config.plugins).not.toContain('node');
        expect(config.plugins).not.toContain('vitest');
        expect(config.plugins).not.toContain('promise');
    });
});

describe('RISK-harness-oxlintcfg-04 the base caps complexity and max-params', () => {
    it('caps complexity at 20 and core max-params at 5 with no default exceptions', () => {
        const config = strictConfig();

        expect(config.rules).toStrictEqual({
            complexity: ['error', { max: 20 }],
            'max-params': ['error', { max: 5 }],
        });
    });
});

describe('RISK-harness-oxlintcfg-05 the base embeds no repo path or rule exception', () => {
    it('embeds no repo path or rule exception in the base config or factory source', () => {
        const config = strictConfig();
        const serialized = JSON.stringify(config);
        const source = readFileSync(new URL('../../src/index.ts', import.meta.url), 'utf8');

        expect(config.ignorePatterns).toStrictEqual([]);
        expect(config.overrides).toStrictEqual([]);
        expect(config.options).toStrictEqual({});
        for (const token of REPO_TOKENS) {
            expect(serialized, `serialized base config contains "${token}"`).not.toContain(token);
            expect(source, `factory source contains "${token}"`).not.toContain(token);
        }
        for (const [rule, value] of Object.entries(config.rules)) {
            expect(value, `${rule} is disabled by the base config`).not.toBe('off');
        }
    });
});

describe('RISK-harness-oxlintcfg-06 the caller owns ignores', () => {
    it('applies caller ignores as ignore patterns', () => {
        const config = strictConfig({ ignores: ['apps/**', 'tmp/**'] });

        expect(config.ignorePatterns).toStrictEqual(['apps/**', 'tmp/**']);
    });
});

describe('RISK-harness-oxlintcfg-07 / RISK-harness-oxlintcfg-08 the caller owns rules over the base limits', () => {
    it('merges caller rules over the base limits without dropping them', () => {
        const config = strictConfig({ rules: { 'oxc/no-async-await': 'off' } });

        expect(config.rules['oxc/no-async-await']).toBe('off');
        expect(config.rules.complexity).toStrictEqual(['error', { max: 20 }]);
        expect(config.rules['max-params']).toStrictEqual(['error', { max: 5 }]);
    });
});

describe('RISK-harness-oxlintcfg-11 the caller overrides a base rule', () => {
    it('a caller rule override on a base rule wins over the base limit', () => {
        const config = strictConfig({ rules: { complexity: 'off', 'max-params': 'off' } });

        expect(config.rules.complexity).toBe('off');
        expect(config.rules['max-params']).toBe('off');
    });
});

describe('RISK-harness-oxlintcfg-09 the caller owns overrides', () => {
    it('appends caller overrides and copies their arrays and rule tables', () => {
        const config = strictConfig({
            overrides: [
                {
                    files: ['scripts/**/*.ts'],
                    excludeFiles: ['scripts/none.ts'],
                    rules: { 'no-console': 'off' },
                    plugins: ['eslint'],
                    globals: { document: 'readonly' },
                    env: { browser: true },
                },
            ],
        });

        expect(config.overrides).toStrictEqual([
            {
                files: ['scripts/**/*.ts'],
                excludeFiles: ['scripts/none.ts'],
                rules: { 'no-console': 'off' },
                plugins: ['eslint'],
                globals: { document: 'readonly' },
                env: { browser: true },
            },
        ]);
    });
});

describe('RISK-harness-oxlintcfg-10 the caller owns linter options', () => {
    it('passes the type-aware linter option through to the config', () => {
        const config = strictConfig({ options: { typeAware: true } });

        expect(config.options).toStrictEqual({ typeAware: true });
    });
});
