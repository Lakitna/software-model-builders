import type { PlaywrightTestConfig } from '@playwright/test';
import { defineComponentTestConfig } from '@repo/harness-test-config';

/**
 * The package GUI tier: a component suite, not an app suite.
 *
 * The shape of that tier - one engine, no baselines, no clipboard permissions, `build:e2e` →
 * `dist/e2e` on the shared static server - comes from `@repo/harness-test-config`; this file only says
 * which port. The contract asserted here (structure, ARIA, computed geometry, commit/dismiss rules)
 * is engine-agnostic, so a second engine would double the wall clock for nothing.
 */
const config: PlaywrightTestConfig = defineComponentTestConfig({ port: 8083 });
export default config;
