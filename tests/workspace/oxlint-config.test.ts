/**
 * RISK-73 to RISK-77 — the root oxlint config is the repo-local half of the portable factory: it
 * must keep the strict base, carry the documented rule exceptions and console overrides, and ignore
 * the font generator output (plus `tmp/` and the external `.github` runtime).
 */
import { strictConfig } from '@repo/harness-oxlint-config';
import { describe, expect, it } from 'vitest';

import rootConfig from '../../oxlint.config';

/**
 * The deliberate rule-offs carried forward from the retired ESLint config, plus the one confirmed
 * `oxc/no-async-await` exception. Names absent from oxlint 1.98.0 (`typescript/naming-convention`,
 * `typescript/member-ordering`, `unicorn/no-asterisk-prefix-in-documentation-comments`) are dropped.
 */
const EXPECTED_OFF_RULES = [
    'capitalized-comments',
    'func-style',
    'id-length',
    'init-declarations',
    'max-lines',
    'max-lines-per-function',
    'max-statements',
    'no-await-in-loop',
    'no-bitwise',
    'no-continue',
    'no-duplicate-imports',
    'no-inline-comments',
    'no-magic-numbers',
    'no-plusplus',
    'no-ternary',
    'no-undefined',
    'no-underscore-dangle',
    'no-use-before-define',
    'no-void',
    'one-var',
    'oxc/no-async-await',
    'sort-imports',
    'sort-keys',
    'typescript/consistent-return',
    'typescript/explicit-function-return-type',
    'typescript/explicit-member-accessibility',
    'typescript/explicit-module-boundary-types',
    'typescript/method-signature-style',
    'typescript/prefer-readonly-parameter-types',
];

const EXPECTED_IGNORES = [
    'packages/fonts/scripts/dist/**',
    'tmp/**',
    '.github/**',
    'dist/**',
    'node_modules/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'tests/e2e/__screenshots__/**',
];

const EXPECTED_OVERRIDES = [
    {
        files: [
            'scripts/**/*.ts',
            'packages/*/scripts/**/*.ts',
            'packages/build-config/src/assemble-site.ts',
            'packages/build-config/src/verify-build.ts',
            'packages/build-config/src/audit-css.ts',
            'tools/*/src/**/*.ts',
            'harness/*/src/**/*.ts',
        ],
        rules: { 'no-console': 'off' },
    },
    {
        files: ['**/src/index.ts'],
        rules: { 'no-console': 'off' },
    },
];

describe('RISK-73 / RISK-74 the root oxlint config extends the portable factory base', () => {
    it('extends the portable factory defaults with the type-aware option', () => {
        const base = strictConfig();

        expect(rootConfig.categories).toStrictEqual(base.categories);
        expect(rootConfig.plugins).toStrictEqual(base.plugins);
        expect(rootConfig.rules.complexity).toStrictEqual(['error', { max: 20 }]);
        expect(rootConfig.rules['max-params']).toStrictEqual(['error', { max: 5 }]);
        expect(rootConfig.options).toStrictEqual({
            typeAware: true,
            reportUnusedDisableDirectives: 'error',
        });
    });
});

describe('RISK-75 the root oxlint config carries the documented rule exceptions', () => {
    it('carries every documented rule exception and no other off rule', () => {
        const offRules = Object.entries(rootConfig.rules)
            .filter(([, value]) => value === 'off')
            .map(([rule]) => rule)
            .toSorted((left, right) => left.localeCompare(right));

        expect(offRules).toStrictEqual(EXPECTED_OFF_RULES);
    });
});

describe('RISK-76 the root oxlint config carries the console overrides', () => {
    it('carries the two console overrides and no e2e globals block', () => {
        expect(rootConfig.overrides).toStrictEqual(EXPECTED_OVERRIDES);
    });
});

describe('RISK-77 the root oxlint config ignores the documented paths', () => {
    it('ignores root tiers, tmp/ and the external .github runtime', () => {
        expect(rootConfig.ignorePatterns).toStrictEqual(EXPECTED_IGNORES);
    });
});
