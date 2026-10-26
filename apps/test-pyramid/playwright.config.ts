import { defineConfig, devices } from '@playwright/test';

const PORT = '8081';
const BASE_URL = `http://localhost:${PORT}`;
const VIEWPORT = { width: 1280, height: 1280 };

/**
 * GUI tier. The app is build-then-serve (there is no dev server), so Playwright builds
 * `dist/web` and serves it with the repo's own zero-dependency static server.
 *
 * Both Chromium and Firefox run: the app leans on SVG filters/patterns, canvas text metrics
 * and `<dialog>`, all of which differ between engines.
 */
export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: process.env.CI !== undefined,
    retries: 0,
    workers: process.env.CI === undefined ? undefined : 2,
    reporter: [['list']],
    snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{testFileName}/{arg}{ext}',
    expect: {
        toHaveScreenshot: {
            // Web fonts, hatch patterns and gradients make pixel-exact comparison unrealistic.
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
                viewport: VIEWPORT,
                headless: process.env.IS_HEADLESS !== 'false',
                permissions: ['clipboard-read', 'clipboard-write'],
                launchOptions: { args: ['--force-device-scale-factor=1'] },
            },
        },
        {
            name: 'firefox',
            use: {
                ...devices['Desktop Firefox'],
                viewport: VIEWPORT,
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
