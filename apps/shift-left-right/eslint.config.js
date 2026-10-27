import { strictConfig } from '@repo/eslint-config';

/**
 * Strict, type-aware linting via the workspace factory: `@eslint/js` all + `eslint-plugin-unicorn`
 * recommended + tseslint `all`, used as published — no rule from either preset is switched off and
 * none is configured anywhere; the code conforms rather than the config bending.
 *
 * The old gap where this app's root `*.config.ts` were parsed but not type-checked is closed, not
 * carried over: `tsconfigNode: true` + the new `tsconfig.node.json` put them in a real project.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
});
