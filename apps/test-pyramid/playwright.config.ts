import { defineConfig, devices } from '@playwright/test';

const PORT = '8081';
const BASE_URL = `http://localhost:${PORT}`;
const VIEWPORT = { width: 1280, height: 1280 };
const IS_HEADLESS = true;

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
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: process.env.CI ? 2 : undefined,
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
        deviceScaleFactor: 1,
        reuseContext: true,
    },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                viewport: VIEWPORT,
                headless: IS_HEADLESS,
                permissions: ['clipboard-read', 'clipboard-write'],
                launchOptions: { args: ['--force-device-scale-factor=1'] },
            },
        },
        {
            name: 'firefox',
            use: {
                ...devices['Desktop Firefox'],
                viewport: VIEWPORT,
                headless: IS_HEADLESS,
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
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
