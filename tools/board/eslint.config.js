import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 * `tsconfigNode: true` type-checks the root `*.config.ts` through `tsconfig.node.json`.
 */
export default [
    ...strictConfig({ rootDir: import.meta.dirname, tsconfigNode: true }),
    {
        // The CLI exists to print its report and its usage text; `console` is its output channel.
        files: ['src/**/*.ts'],
        rules: { 'no-console': 'off' },
    },
];
