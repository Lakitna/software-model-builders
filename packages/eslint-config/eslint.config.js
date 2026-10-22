import { strictConfig } from '@repo/eslint-config';

/**
 * This package lints itself with its own factory — the dogfood case. No `tsconfigNode` block: the
 * package has no root `*.config.ts` of its own beyond this `.js` wrapper, which needs no type info.
 */
export default strictConfig({ rootDir: import.meta.dirname });
