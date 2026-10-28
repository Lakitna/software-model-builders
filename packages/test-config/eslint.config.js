import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory. `tsconfigNode: false` — there is no root `*.config.ts`
 * here to type-check; the factories themselves are ordinary `src/` modules.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: false,
});
