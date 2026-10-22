import { strictConfig } from '@repo/eslint-config';

/**
 * Strict, type-aware linting via the workspace factory (PLAN.md D12): `@eslint/js` recommended +
 * `eslint-plugin-unicorn` recommended + tseslint `strictTypeChecked`/`stylisticTypeChecked`, used
 * as published — no rule from either preset is switched off; the code conforms rather than the
 * config bending.
 *
 * The old gap where this app's root `*.config.ts` were parsed but not type-checked is closed, not
 * carried over: `tsconfigNode: true` + the new `tsconfig.node.json` put them in a real project.
 * `defineWebBuild` is called inside `tsdown.config.ts`'s `defineConfig(...)` — declared a pure
 * export there instead of being mistaken for a top-level side effect.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
    sideEffectAllow: { '@repo/build-config': ['defineWebBuild'] },
});
