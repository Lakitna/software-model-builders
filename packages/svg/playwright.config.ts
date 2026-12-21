import type { PlaywrightTestConfig } from '@playwright/test';
import { defineComponentTestConfig } from '@repo/harness-test-config';

/**
 * The package GUI tier for the DOM primitives: a component suite, not an app suite.
 *
 * The shape of that tier - one engine, no baselines, `build:e2e` → `dist/e2e`, the shared static
 * server - comes from `@repo/harness-test-config`; this file only says which port. Chromium only, for the
 * same reason `packages/ui` is: the contract is structural (element shape, ids, attribute values, a
 * serialised string), not pixel output.
 */
const config: PlaywrightTestConfig = defineComponentTestConfig({ port: 8084 });
export default config;
