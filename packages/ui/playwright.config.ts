import { defineConfig, devices } from '@playwright/test';

/**
 * The package GUI tier: a component suite, not an app suite.
 *
 * Chromium only, on purpose. The contract asserted here (structure, ARIA, computed geometry,
 * commit/dismiss rules) is engine-agnostic; cross-engine *pixel* agreement stays where it belongs, in
 * each app's visual suite. One engine also keeps the whole suite inside its 30-second budget.
 *
 * The page is `tests/e2e/index.html` plus the bundle `build:e2e` produces; `scripts/serve.mjs` serves
 * it, exactly as it serves an app's `dist/web`. `reuseContext` is unnecessary here — there is one
 * browser and no Firefox teardown to dodge — so the default per-test context is fine.
 */
const PORT = 8083;
const BASE_URL = `http://localhost:${String(PORT)}`;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    retries: 0,
    forbidOnly: process.env.CI !== undefined,
    reporter: [['list']],
    use: {
        baseURL: BASE_URL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                headless: false,
            },
        },
    ],
    webServer: {
        command: `npm run build:e2e && node ../../scripts/serve.mjs dist/e2e ${String(PORT)}`,
        url: BASE_URL,
        reuseExistingServer: process.env.CI === undefined,
        timeout: 120_000,
        stdout: 'ignore',
        stderr: 'pipe',
    },
});
