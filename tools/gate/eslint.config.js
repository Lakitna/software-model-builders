import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 * `tsconfigNode: true` type-checks the root `*.config.ts` through `tsconfig.node.json`.
 */
export default [
    ...strictConfig({ rootDir: import.meta.dirname, tsconfigNode: true }),
    {
        // `tree-state.mjs` is the one node-native module (the board skill imports it with plain
        // Node); it reads `process.cwd()`, which ESLint does not assume by default.
        files: ['src/**/*.mjs'],
        languageOptions: { globals: { process: 'readonly' } },
    },
    {
        // These entries exist to print their report and their usage text; `console` is their
        // output channel, exactly as it is for a package's Node programs the factory configures.
        files: ['src/**/*.ts'],
        rules: { 'no-console': 'off' },
    },
];
