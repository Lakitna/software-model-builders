import { strictConfig } from '@repo/eslint-config';

/**
 * Strict, type-aware linting via the workspace factory: `@eslint/js` all + `eslint-plugin-unicorn`
 * recommended + tseslint `all`, used as published — no rule from either preset is switched off and
 * none is configured anywhere; the code conforms rather than the config bending.
 *
 * `tsconfigNode: true` type-checks this app's root `*.config.ts` through `tsconfig.node.json`
 * (`projectService` does not discover sibling tsconfig files).
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
});
