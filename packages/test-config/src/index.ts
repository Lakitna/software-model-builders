/**
 * `@repo/test-config` — the test-config factories every builder app composes.
 *
 * One file, deliberately: `vitest.config.ts` and `playwright.config.ts` are loaded by those tools'
 * own config loaders, which resolve the package entry with plain Node ESM and cannot follow an
 * extensionless relative import. Keeping the entry self-contained is what makes it loadable.
 *
 * Also separate from `@repo/build-config`: that package is loaded by tsdown during a build, and
 * pulling `vitest/config` into that graph breaks the loader.
 */

import { fileURLToPath } from 'node:url';

import type { PlaywrightTestConfig } from '@playwright/test';
import { devices } from '@playwright/test';
import { defineConfig } from 'vitest/config';

// ---------------------------------------------------------------- the serve path

/**
 * The built `serve` entry, resolved once from this module in the shared `tools/dist/` folder three
 * levels up from `packages/test-config/src/`. Forward slashes make the string identical on Windows
 * and POSIX; `JSON.stringify` quotes it for the shell because a checkout path may contain spaces.
 * No package imports `tools/`: this is a command string, not an import edge.
 */
const SERVE_ENTRY = fileURLToPath(
    new URL('../../../tools/dist/serve.js', import.meta.url)
).replaceAll('\\', '/');

/**
 * The one owner of the serve command: build the app, then run the shared static server from the
 * built tool bundle. `root` stays relative to `process.cwd()` (Playwright runs the command from the
 * config's directory), so an app's `dist/web` and the site's `dist` both work.
 */
export function createServeCommand(build: string, root: string, port: number): string {
    return `${build} && node ${JSON.stringify(SERVE_ENTRY)} ${root} ${String(port)}`;
}

// ---------------------------------------------------------------- component tier

/**
Pixels a baseline may differ by — web fonts, hatch patterns and gradients rasterise differently
across sessions and machines. The GUI tier compares every baseline through `toMatchSnapshot`, the
only matcher that uses it.
*/
const BASELINE_PIXEL_TOLERANCE = 150;

export interface UnitTestConfigOptions {
    /**
    Setup files relative to the app root. Defaults to the repo's canvas stub.
    */
    readonly setupFiles?: readonly string[];
}

const DEFAULT_SETUP_FILES = ['tests/unit/setup.ts'];

/**
 * Pure logic only: model, URL codecs, style registry and its contrast maths, renderer geometry.
 * The plain `node` environment is deliberate — DOM-driven behaviour is the GUI suite's job — and the
 * setup file installs `installCanvasStub`, the one DOM call the renderer makes.
 */
export function defineUnitTestConfig(options: UnitTestConfigOptions = {}) {
    return defineConfig({
        test: {
            environment: 'node',
            include: ['tests/unit/**/*.test.ts'],
            // Each spec imports explicitly from 'vitest', matching the repo's `"types": []`
            // philosophy for `src/`.
            globals: false,
            restoreMocks: true,
            reporters: ['default'],
            setupFiles: [...(options.setupFiles ?? DEFAULT_SETUP_FILES)],
            // Shuffle file *and* test order on every run: a test that only passes because another
            // ran first is coupled, not isolated. Set `sequence.seed` to reproduce a run.
            sequence: { shuffle: { files: true, tests: true } },
        },
    });
}

// ---------------------------------------------------------------- component tier setup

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

// ---------------------------------------------------------------- package (component) GUI tier

export interface ComponentTestConfigOptions {
    /**
    Port the shared static server listens on. Each package gets its own so suites can run side by
    side. Ignored in page-only mode.
    */
    readonly port: number;
    /**
    Serve a `build:e2e` bundle on `port`. Defaults to `true`, the component tier the build-serving
    package suites use. Set to `false` for a page-only suite: one Chromium page at `about:blank`, with
    no build, no server and no `baseURL`.
    */
    readonly webServer?: boolean;
}

/**
The *component* GUI tier — the colour picker, the inline editor, the SVG primitives — which is a
different shape from an app suite and must not be expressed by loosening `defineBrowserTestConfig`:

- **one engine.** The contract asserted here (structure, ARIA, computed geometry, commit/dismiss
  rules) is engine-agnostic; cross-engine pixel agreement stays in each app's visual suite.
- **no baselines.** There is nothing to screenshot — no snapshot template, no `maxDiffPixels`.
- **`build:e2e` → `dist/e2e`.** A package's harness page plus one bundle entry, served the way an
  app's `dist/web` is.
- **no clipboard permissions and no context reuse.** There is one browser and no Firefox teardown to
  dodge, so Playwright's default per-test context is right.
- **page-only is opt-in.** With `webServer: false` the config omits both the build/serve `webServer`
  and `use.baseURL`, leaving the one Chromium page at `about:blank` — no build, no server, no
  `baseURL` — for a suite whose helpers need a page but no app. The default is `true`, so every
  component suite that passes only `{ port }` is unchanged.
*/
export function defineComponentTestConfig(
    options: ComponentTestConfigOptions
): PlaywrightTestConfig {
    const { port, webServer = true } = options;
    const portText = String(port);
    const baseUrl = `http://localhost:${portText}`;

    const use: PlaywrightTestConfig['use'] = {
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    };
    if (webServer) {
        use.baseURL = baseUrl;
    }

    const config: PlaywrightTestConfig = {
        testDir: './tests/e2e',
        // Same probe convention as `defineBrowserTestConfig`: a `*.probe.ts` is never collected.
        testMatch: ['**/*.spec.ts'],
        fullyParallel: false,
        retries: 0,
        forbidOnly: process.env.CI !== undefined,
        reporter: [['list']],
        use,
        projects: [
            {
                name: 'chromium',
                use: Object.assign(structuredClone(devices['Desktop Chrome']), {
                    headless: true,
                }),
            },
        ],
    };
    if (webServer) {
        return Object.assign(config, {
            webServer: {
                command: createServeCommand('npm run build:e2e', 'dist/e2e', port),
                url: baseUrl,
                reuseExistingServer: process.env.CI === undefined,
                timeout: 120_000,
                stdout: 'ignore',
                stderr: 'pipe',
            },
        });
    }
    return config;
}
