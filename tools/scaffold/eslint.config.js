import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 * `tsconfigNode: true` type-checks the root `*.config.ts` through `tsconfig.node.json`.
 */
export default [
    ...strictConfig({ rootDir: import.meta.dirname, tsconfigNode: true }),
    {
        // The scaffolder exists to print its progress and its usage text; `console` is its output
        // channel, exactly as it is for the other tools.
        files: ['src/**/*.ts'],
        rules: { 'no-console': 'off' },
    },
];
