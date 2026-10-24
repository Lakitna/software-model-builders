import { defineConfig } from '@playwright/test';

/**
 * Site-level e2e (PLAN.md Phase 4): the assembled `dist/` served on one origin. Small on purpose —
 * the per-app suites stay the contract for each builder's behaviour; this suite only guards the
 * seams the merge created: landing links, subpath URLs, deep links, and the site-wide preference
 * keys (D8). The `webServer` assembles the site first, so the tests always see a fresh build.
 */
const PORT = 8090;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
    testDir: './tests/site',
    fullyParallel: true,
    // Same determinism idioms as the app configs: shuffled order, DPR 1, headless in CI.
    workers: process.env.CI ? 2 : undefined,
    reporter: 'list',
    use: {
        baseURL: BASE_URL,
        headless: process.env.IS_HEADLESS !== 'false',
        deviceScaleFactor: 1,
    },
    webServer: {
        command: `pnpm build && node scripts/serve.mjs ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
    },
});
