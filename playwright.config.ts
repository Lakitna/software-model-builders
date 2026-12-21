import { defineConfig } from '@playwright/test';
import { createServeCommand } from '@repo/harness-test-config';

/**
 * Site-level e2e: the assembled `dist/` served on one origin. Small on purpose — the per-app
 * suites stay the contract for each builder's behaviour; this suite guards the seams: landing
 * links, subpath URLs, deep links and the site-wide preference keys.
 *
 * Chromium only, unlike the app suites: this guards serving, routing and storage seams rather than
 * anything an engine renders.
 */
const PORT = 8090;
const BASE_URL = `http://localhost:${PORT}`;
const IS_CI = process.env.CI !== undefined && process.env.CI !== '';

export default defineConfig({
    testDir: './tests/site',
    // Same probe convention as the app and package tiers: a `*.probe.ts` is never collected.
    testMatch: ['**/*.spec.ts'],
    fullyParallel: true,
    forbidOnly: IS_CI,
    retries: 0,
    // Same determinism idioms as the app configs: shuffled order (`--shuffle` in `test:site`), DPR 1
    // pinned, headless unless `IS_HEADLESS=false`.
    workers: IS_CI ? 2 : undefined,
    reporter: [['list']],
    use: {
        baseURL: BASE_URL,
        headless: process.env.IS_HEADLESS !== 'false',
        deviceScaleFactor: 1,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        // One context per worker, not per test — same idiom as the app suites. Playwright still
        // clears the reused page's storage between tests, which the preference specs rely on.
        reuseContext: true,
    },
    webServer: {
        command: createServeCommand('pnpm build', 'dist', PORT),
        url: BASE_URL,
        reuseExistingServer: !IS_CI,
        // The assembly builds the whole monorepo, not one app.
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
    },
});
