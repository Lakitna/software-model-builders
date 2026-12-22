/**
 * `@repo/app-test-config` — the app-shaped test config a builder app composes: the GUI-tier
 * Playwright factory, its baseline tolerance and the unit-tier canvas stub.
 *
 * The generic unit-tier and component-tier factories and the serve command live in
 * `@repo/harness-test-config`.
 *
 * One file, deliberately: `playwright.config.ts` and each app's `tests/unit/setup.ts` import its
 * entry with plain Node ESM, which cannot follow an extensionless relative import. Keeping the
 * entry self-contained is what makes it loadable.
 */

import type { PlaywrightTestConfig } from '@playwright/test';
import { devices } from '@playwright/test';

import { createServeCommand } from '@repo/harness-test-config';

// ---------------------------------------------------------------- component tier setup

/**
Pixels a baseline may differ by — web fonts, hatch patterns and gradients rasterise differently
across sessions and machines. The GUI tier compares every baseline through `toMatchSnapshot`, the
only matcher that uses it.
*/
const BASELINE_PIXEL_TOLERANCE = 150;

/**
The canvas a `node` test cannot have.

Text measurement lives in `@repo/svg` (`textWidth`), which creates a canvas 2D context on first use
and already handles a null one by returning `length * 8`. Installing exactly that keeps geometry
assertions exact and font-independent: no DOM implementation, no real metrics, no browser-specific
pixel widths.

Every other element throws, on purpose: a module that starts needing real DOM belongs in the GUI
tier, not in a bigger stub. Called from each app's `tests/unit/setup.ts` (the file has to live in the
app, because `setupFiles` resolves relative to it) and a no-op when a DOM is already present.
*/
export function installCanvasStub(): void {
    // The global is read by name rather than as `document`: this package compiles without the DOM
    // lib (it runs under Node at config time), and the browser types it stubs belong to the consumer.
    if (Reflect.get(globalThis, 'document') !== undefined) {
        return;
    }
    const stubDocument = {
        createElement(tag: string): { getContext(contextId: string): unknown } {
            if (tag !== 'canvas') {
                throw new TypeError(
                    `The unit-test DOM stub only supports <canvas>, not <${tag}>. Add a real environment if a module needs more.`
                );
            }
            // The real DOM returns null when a canvas has no 2D context; mirror it exactly.
            // oxlint-disable-next-line unicorn/no-null -- textWidth() branches on a null context
            return { getContext: () => null };
        },
    };
    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        writable: true,
        value: stubDocument,
    });
}

// ---------------------------------------------------------------- GUI tier

export interface BrowserTestConfigOptions {
    /**
    Port the shared static server listens on. Each app gets its own so suites can run side by side.
    */
    readonly port: number;
    /**
    Emulated viewport. Omitted leaves each engine's device default.
    */
    readonly viewport?: { readonly width: number; readonly height: number };
    /**
    Specs the Firefox project runs, relative to `tests/e2e`. Everything else runs on Chromium only
    (owner decision 2026-10-31): the behaviour those specs assert is engine-agnostic, and the GUI
    tier's wall-clock budget is absolute. The default keeps the visual suite, which is where a
    second engine earns its place — one baseline set per engine plus the cross-engine comparison.

    Add a spec here only when the *engine* is the subject (rasterisation, clipboard, download
    plumbing), never to double-run an ordinary interaction test.
    */
    readonly crossEngineSpecs?: readonly string[];
}

/**
 * Two things here are load-bearing and must not be "tidied" away:
 *
 * - `snapshotPathTemplate` keeps baselines next to the spec that owns them, one folder per spec
 *   *and* browser: Chromium and Firefox rasterise text and shapes differently.
 * - `deviceScaleFactor: 1` plus each engine's own scale pref pin the raster at 1x, for the emulated
 *   context *and* the browser process. A scaled monitor would otherwise rescale every screenshot
 *   instead of failing at the assertion.
 *
 * `reuseContext: true` gives one context per worker rather than one per test: the per-test teardown
 * is what reds a Firefox run on Windows. Playwright still clears the reused page's storage between
 * tests, which is what makes the suites' "seed after boot, then reload" rule safe.
 *
 * The Firefox project is scoped to `crossEngineSpecs` rather than to the whole suite: see that
 * option for the reasoning and the rule about what may be added to it.
 */
export function defineBrowserTestConfig(options: BrowserTestConfigOptions): PlaywrightTestConfig {
    const { port, viewport, crossEngineSpecs = ['**/visual.spec.ts'] } = options;
    const portText = String(port);
    const baseUrl = `http://localhost:${portText}`;

    return {
        testDir: './tests/e2e',
        // Pinned rather than left to Playwright's default: a `*.probe.ts` throwaway proof is never
        // collected, so a forgotten probe is inert instead of a red suite (probe convention in
        // `agent_memory/tests.md`).
        testMatch: ['**/*.spec.ts'],
        fullyParallel: true,
        forbidOnly: process.env.CI !== undefined,
        retries: 0,
        // `workers` is global to the run — every project shares the pool — so the local default is
        // half the logical cores. Firefox is the slow half of the suite and sets the wall clock.
        workers: process.env.CI === undefined ? undefined : 2,
        reporter: [['list']],
        snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{testFileName}/{arg}{ext}',
        expect: {
            // The settled capture (expectSettledScreenshot) compares through toMatchSnapshot.
            toMatchSnapshot: {
                maxDiffPixels: BASELINE_PIXEL_TOLERANCE,
            },
        },
        use: {
            baseURL: baseUrl,
            trace: 'retain-on-failure',
            screenshot: 'only-on-failure',
            deviceScaleFactor: 1,
            reuseContext: true,
        },
        projects: [
            {
                name: 'chromium',
                use: Object.assign(
                    structuredClone(devices['Desktop Chrome']),
                    viewport === undefined ? {} : { viewport },
                    {
                        headless: process.env.IS_HEADLESS !== 'false',
                        permissions: ['clipboard-read', 'clipboard-write'],
                        launchOptions: { args: ['--force-device-scale-factor=1'] },
                    }
                ),
            },
            {
                name: 'firefox',
                // Only the specs where a second engine is the subject; the rest of the suite is
                // engine-agnostic and runs on Chromium alone.
                testMatch: [...crossEngineSpecs],
                use: Object.assign(
                    structuredClone(devices['Desktop Firefox']),
                    viewport === undefined ? {} : { viewport },
                    {
                        headless: process.env.IS_HEADLESS !== 'false',
                        launchOptions: {
                            firefoxUserPrefs: {
                                'layout.css.devPixelsPerPx': '1',
                                // Windows occlusion tracking starves background windows of paints.
                                'widget.windows.window_occlusion_tracking.enabled': false,
                            },
                        },
                    }
                ),
            },
        ],
        webServer: {
            command: createServeCommand('npm run build', 'dist/web', port),
            url: baseUrl,
            reuseExistingServer: process.env.CI === undefined,
            timeout: 120_000,
            stdout: 'ignore',
            stderr: 'pipe',
        },
    };
}
