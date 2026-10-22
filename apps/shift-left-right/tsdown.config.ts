import { defineWebBuild } from '@repo/build-config';
import { defineConfig } from 'tsdown';

/**
 * Web app bundle: src/index.ts -> dist/web/model-shift-left-right.js (ES module, minified).
 * Static assets are copied to dist/web (and watched in watch mode); the copied
 * HTML/CSS are minified afterwards via the `build:done` hook. The pipeline itself is the shared
 * `@repo/build-config` factory (PLAN.md §6.7, Phase 1 pass-through) — this file only names the
 * output entry; `src/index.html` loads the bundle by exactly this name (owner rename, 2026-10-22).
 */
export default defineConfig(defineWebBuild({ outName: 'model-shift-left-right' }));
