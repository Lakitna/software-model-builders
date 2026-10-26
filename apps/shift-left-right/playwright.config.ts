import { defineConfig, devices } from '@playwright/test';

const PORT = '8082';
const BASE_URL = `http://localhost:${PORT}`;

/**
 * GUI tests. The app is build-then-serve (not a dev server), so Playwright starts a web
 * server that builds `dist/web` and serves it with the repo's own zero-dependency static
 * server.
 *
 * Chromium and Firefox are both covered, and test order is randomised (`--shuffle` in the
 * `test:e2e` script) so a hidden dependency between tests cannot survive behind a fixed order.
 */
export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: process.env.CI !== undefined,
    retries: 0,
    // `workers` is global to the whole run — every project shares the same pool — so the local
    // default here is half the logical cores. Firefox is the slow half of the suite (about 3x the
    // Chromium body time), so it sets the wall clock.
    workers: process.env.CI === undefined ? undefined : 2,
    reporter: [['list']],
    // Baselines live next to the spec that owns them, one folder per spec *and browser*:
    // Chromium and Firefox rasterise text and shapes differently and must not share a baseline.
    snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{testFileName}/{arg}{ext}',
    expect: {
        toHaveScreenshot: {
            // Web fonts + pattern/gradient fills make pixel-exact comparison unrealistic;
            // a small tolerance keeps the check meaningful without being flaky.
            maxDiffPixels: 150,
            animations: 'disabled',
        },
    },
    use: {
        baseURL: BASE_URL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        // Baselines are 1x, so pin the scale factor for the emulated context *and* for the browser
        // process (each project's launch options) — a scaled monitor would otherwise rescale every
        // screenshot instead of failing at the assertion.
        deviceScaleFactor: 1,
        // One context per worker, not per test: the per-test teardown is what reds a Firefox run on
        // Windows. Playwright still clears the reused page's storage between tests — see
        // `agent_memory/tests.md`.
        reuseContext: true,
    },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                headless: process.env.IS_HEADLESS !== 'false',
                permissions: ['clipboard-read', 'clipboard-write'],
                launchOptions: { args: ['--force-device-scale-factor=1'] },
            },
        },
        {
            name: 'firefox',
            use: {
                ...devices['Desktop Firefox'],
                headless: process.env.IS_HEADLESS !== 'false',
                launchOptions: {
                    firefoxUserPrefs: {
                        'layout.css.devPixelsPerPx': '1',
                        // Windows occlusion tracking starves background windows of paints.
                        'widget.windows.window_occlusion_tracking.enabled': false,
                    },
                },
            },
        },
    ],
    webServer: {
        command: `npm run build && node ../../scripts/serve.mjs dist/web ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: process.env.CI === undefined,
        timeout: 120_000,
        stdout: 'ignore',
        stderr: 'pipe',
    },
});
