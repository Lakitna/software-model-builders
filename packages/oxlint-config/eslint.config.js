import { strictConfig } from '@repo/eslint-config';

/**
 * Temporary ESLint wrapper over the old factory while the member tiers keep their ESLint scripts;
 * the final removal ticket deletes it. `tsconfigNode: true` puts `vitest.config.ts` in
 * `./tsconfig.node.json`, so the factory's typed block covers it.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
});
