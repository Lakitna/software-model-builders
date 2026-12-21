/**
 * `@repo/harness-test-config` — the generic test-config factories every workspace member composes:
 * the unit-tier Vitest factory, the component-tier Playwright factory and the one owner of the
 * serve command.
 *
 * One file, deliberately: `vitest.config.ts` and `playwright.config.ts` are loaded by those tools'
 * own config loaders, which resolve the package entry with plain Node ESM and cannot follow an
 * extensionless relative import. Keeping the entry self-contained is what makes it loadable.
 *
 * Also separate from `@repo/harness-node-tool-build`: that package is loaded by tsdown during a
 * build, and pulling `vitest/config` into that graph breaks the loader.
 */

import { fileURLToPath } from 'node:url';

import type { PlaywrightTestConfig } from '@playwright/test';
import { devices } from '@playwright/test';
import { defineConfig } from 'vitest/config';

// ---------------------------------------------------------------- the serve path

/**
 * The built `serve` entry, resolved once from this module in the shared `harness/dist/` folder three
 * levels up from `harness/test-config/src/`. Forward slashes make the string identical on Windows
 * and POSIX; `JSON.stringify` quotes it for the shell because a checkout path may contain spaces.
 * No package imports `harness/serve`: this is a command string, not an import edge.
 */
const SERVE_ENTRY = fileURLToPath(
    new URL('../../../harness/dist/serve.js', import.meta.url)
).replaceAll('\\', '/');

/**
 * The one owner of the serve command: run the caller's build command, then run the shared static
 * server from the built bundle. `root` stays relative to `process.cwd()` (Playwright runs the
 * command from the config's directory), so a nested app directory and a top-level site directory
 * both work.
 */
export function createServeCommand(build: string, root: string, port: number): string {
    return `${build} && node ${JSON.stringify(SERVE_ENTRY)} ${root} ${String(port)}`;
}

// ---------------------------------------------------------------- unit tier

export interface UnitTestConfigOptions {
    /**
    Setup files relative to the caller's root. Defaults to `tests/unit/setup.ts`.
    */
    readonly setupFiles?: readonly string[];
}

const DEFAULT_SETUP_FILES = ['tests/unit/setup.ts'];

/**
 * The unit tier: the plain `node` environment over the caller's `tests/unit` files
 * (`*.test.ts`), with explicit imports (`globals: false`), restored mocks and shuffled file and
 * test order.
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

// ---------------------------------------------------------------- component (package) GUI tier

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
The *component* GUI tier — a package suite, a different shape from an app suite and not expressed
by loosening the app factory:

- **one engine.** The contract asserted here (structure, ARIA, computed geometry, commit/dismiss
  rules) is engine-agnostic; cross-engine pixel agreement stays in the app tier.
- **no baselines.** There is nothing to screenshot — no snapshot template, no `maxDiffPixels`.
- **`build:e2e` → `dist/e2e`.** A package's harness build plus one bundle entry, served the way an
  app-tier suite is.
- **no clipboard permissions and no context reuse.** There is one browser, so Playwright's default
  per-test context is right.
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
        // Same probe convention as the app tier: a `*.probe.ts` is never collected.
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
