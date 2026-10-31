import { defineConfig, devices } from '@playwright/test';

/**
 * The package GUI tier for the DOM primitives: a component suite, not an app suite.
 *
 * Chromium only, for the same reason `packages/ui` is: the contract is structural (element shape,
 * ids, attribute values, a serialised string), not pixel output. Cross-engine pixels stay in each
 * app's visual suite.
 *
 * The page is `tests/e2e/index.html` plus the bundle `build:e2e` produces; `scripts/serve.mjs`
 * serves it the way it serves an app's `dist/web`.
 */
const PORT = 8084;
const BASE_URL = `http://localhost:${String(PORT)}`;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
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
                headless: true,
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
