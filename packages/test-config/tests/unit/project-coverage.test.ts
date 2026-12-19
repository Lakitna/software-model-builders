/**
 * RISK-pkg-testcfg-01 / RISK-pkg-testcfg-05 — the GUI factory's projects collect every spec the tree
 * ships.
 *
 * Two silent losses are possible: the Chromium project stops collecting a `*.spec.ts` under an
 * app's `tests/e2e` (a `testMatch` change), or an engine-sensitive spec is missing from that app's
 * Firefox list. A third is a spec placed outside `tests/e2e`, where neither project can see it.
 * All three are read from the tree instead of trusted: the package test may not import an app's
 * config (`no-package-to-app` in `.dependency-cruiser.mjs`), so each
 * `apps/<app>/playwright.config.ts` is scanned as text.
 *
 * The engine reason for the `shift-left-right` export spec: it reads the exported bytes through
 * `captureDownloads`, so it never waits on Playwright's `download` event — the event Firefox drops.
 * Its behaviour is exactly what the second engine is for, like `test-pyramid`'s `downloads.spec.ts`.
 * `test-automation-mindsets`'s `export-details.spec.ts` still waits on the event, so it stays
 * Chromium-only.
 *
 * RISK-pkg-testcfg-02 is cited here because the last describe asserts the unit factory's own
 * defaults so the citation is proof, not a comment.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { defineBrowserTestConfig, defineUnitTestConfig } from '../../src/index';

/**
Repository root, resolved from this file so the test runs from any working directory.
*/
const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
Every app: a workspace member is an `apps/` directory carrying a `package.json`.
*/
function appNames(): string[] {
    const apps = path.join(ROOT, 'apps');

    return readdirSync(apps, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(apps, name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
The specs under an app's GUI suite.
*/
function specFiles(app: string): string[] {
    return readdirSync(path.join(ROOT, 'apps', app, 'tests', 'e2e'))
        .filter((name) => name.endsWith('.spec.ts'))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
Every `*.spec.ts` under an app's `tests/`, relative to `tests/` with forward slashes.

The Chromium project only ever looks inside `tests/e2e`, so a spec moved to another `tests/`
directory is invisible to both projects. This read is what names it.
*/
function allSpecFiles(app: string): string[] {
    return readdirSync(path.join(ROOT, 'apps', app, 'tests'), {
        recursive: true,
        encoding: 'utf8',
    })
        .filter((name) => name.endsWith('.spec.ts'))
        .map((name) => name.split(path.sep).join('/'))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
Every file under an app's `tests/e2e` whose text declares a Playwright `test(`, relative to
`tests/e2e` with forward slashes.

The file name is not trusted: a spec renamed off `*.spec.ts` still declares tests, and a name-only
read would not see that the matcher now drops it. Every `.ts` file is read instead, so the suffix
scan rests on the content and the matcher together.
*/
function testDeclaringFiles(app: string): string[] {
    const directory = path.join(ROOT, 'apps', app, 'tests', 'e2e');

    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
            path
                .relative(directory, path.join(entry.parentPath, entry.name))
                .split(path.sep)
                .join('/')
        )
        .filter((name) => name.endsWith('.ts'))
        .filter((name) => /\btest\s*\(/u.test(readFileSync(path.join(directory, name), 'utf8')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
A config's `testMatch` (or another list-valued option) as plain glob strings.
*/
function globs(value: string | RegExp | (string | RegExp)[] | undefined): string[] {
    const list = Array.isArray(value) ? value : [value];

    return list.filter((entry): entry is string => typeof entry === 'string');
}

/**
The `crossEngineSpecs` an app's config declares, scanned out of its source text.

The file is read, never imported: a package test reaching into `apps/` would red `pnpm boundaries`.
An app that omits the option inherits the factory default and declares nothing here. A present
option must be a literal list: a spread or any other expression is unreadable as text, so it throws
instead of returning an empty list that would make the exclusion cases pass vacuously.
*/
function crossEngineSpecs(app: string): string[] {
    const source = readFileSync(path.join(ROOT, 'apps', app, 'playwright.config.ts'), 'utf8');
    if (!/crossEngineSpecs\s*:/u.test(source)) {
        return [];
    }

    const declaration = /crossEngineSpecs\s*:\s*\[(?<body>[^\]]*)\]/u.exec(source);
    const groups = declaration === null ? undefined : declaration.groups;
    const rawBody = groups === undefined ? '' : groups.body;
    const body = rawBody.trim();
    const specs = body
        .matchAll(/['"](?<spec>[^'"]+)['"]/gu)
        .map((match) => {
            const matchGroups = match.groups;
            return matchGroups === undefined ? undefined : matchGroups.spec;
        })
        .filter((spec): spec is string => spec !== undefined)
        .toArray();

    if (declaration === null || body.includes('...') || (body !== '' && specs.length === 0)) {
        throw new Error(
            `${app}'s crossEngineSpecs must be a literal list the scanner can read, got: ${body === '' ? '(no array literal)' : body}`
        );
    }

    return specs;
}

/**
Whether a project list would collect `spec` (a bare file name under `tests/e2e`).
*/
function doesCollect(patterns: readonly string[], spec: string): boolean {
    return patterns.some((pattern) => path.matchesGlob(spec, pattern));
}

const APP_NAMES = appNames();
const config = defineBrowserTestConfig({ port: 1 });

function projectTestMatch(
    projects: typeof config.projects,
    name: string
): string | RegExp | (string | RegExp)[] | undefined {
    const project =
        projects === undefined ? undefined : projects.find((entry) => entry.name === name);
    return project === undefined ? undefined : project.testMatch;
}

const chromiumMatch = globs(projectTestMatch(config.projects, 'chromium') ?? config.testMatch);
const firefoxMatch = globs(projectTestMatch(config.projects, 'firefox'));

describe('RISK-pkg-testcfg-01 / RISK-pkg-testcfg-05 the GUI projects collect the specs the tree ships', () => {
    it('finds every app with a GUI suite', () => {
        expect(APP_NAMES.length).toBeGreaterThanOrEqual(3);
    });

    it('keeps the visual suite as the Firefox default', () => {
        expect(firefoxMatch).toContain('**/visual.spec.ts');
    });

    it.each(APP_NAMES)('%s has no dead spec: Chromium collects every file', (app) => {
        const specs = specFiles(app);
        expect(specs.length, `${app} has no tests/e2e/*.spec.ts`).toBeGreaterThan(0);

        for (const spec of specs) {
            expect(
                doesCollect(chromiumMatch, spec),
                `${app}/tests/e2e/${spec} is not collected by the Chromium project`
            ).toBe(true);
        }
    });

    it.each(APP_NAMES)('%s keeps every spec under tests/e2e', (app) => {
        const outside = allSpecFiles(app).filter((spec) => !spec.startsWith('e2e/'));

        expect(
            outside,
            `${app} has spec(s) outside tests/e2e, where neither project collects them: ${outside.join(', ')}`
        ).toEqual([]);
    });

    it.each(APP_NAMES)('%s collects every e2e file that declares a test', (app) => {
        const files = testDeclaringFiles(app);
        expect(files.length, `${app} has no tests/e2e file declaring a test(`).toBeGreaterThan(0);

        for (const file of files) {
            expect(
                doesCollect(chromiumMatch, file),
                `${app}/tests/e2e/${file} declares a Playwright test but is not collected by the Chromium project`
            ).toBe(true);
        }
    });

    it.each(APP_NAMES)('%s crossEngineSpecs names only specs that exist', (app) => {
        const specs = specFiles(app);
        const patterns = crossEngineSpecs(app);

        for (const pattern of patterns) {
            expect(
                specs.some((spec) => path.matchesGlob(spec, pattern)),
                `${app}'s crossEngineSpecs names ${pattern}, which resolves to no spec under tests/e2e`
            ).toBe(true);
        }

        // An override replaces the factory default (`src/index.ts:160`), so a declared list that
        // forgets **/visual.spec.ts silently drops the visual suite from that app's Firefox project.
        // An app that omits the option inherits the default and is RISK-pkg-testcfg-07's, not this
        // case's, so only a non-empty list is held to the visual guard.
        if (patterns.length > 0) {
            expect(
                doesCollect(patterns, 'visual.spec.ts'),
                `${app}'s crossEngineSpecs must keep **/visual.spec.ts: an override replaces the factory default, so omitting it drops the visual suite from the Firefox project`
            ).toBe(true);
        }
    });

    it('runs shift-left-right export on both engines', () => {
        expect(
            doesCollect(crossEngineSpecs('shift-left-right'), 'export.spec.ts'),
            "shift-left-right's crossEngineSpecs must name export.spec.ts: it reads the exported bytes through captureDownloads, so it never waits on Firefox's dropped download event"
        ).toBe(true);
    });

    it('RISK-pkg-testcfg-06 the Firefox project follows crossEngineSpecs', () => {
        const custom = defineBrowserTestConfig({
            port: 1,
            crossEngineSpecs: ['**/export.spec.ts'],
        });
        const match = globs(projectTestMatch(custom.projects, 'firefox'));

        expect(
            doesCollect(match, 'export.spec.ts'),
            'the Firefox project must collect a spec the app named in crossEngineSpecs'
        ).toBe(true);
        expect(
            doesCollect(match, 'visual.spec.ts'),
            'the Firefox project must not fall back to the default visual matcher when crossEngineSpecs is set'
        ).toBe(false);
    });

    it('keeps test-pyramid downloads on both engines', () => {
        // The visual half is now proven generically for every overriding app by the generated case
        // above; this keeps the downloads half `RISK-pkg-testcfg-09` cites.
        expect(
            doesCollect(crossEngineSpecs('test-pyramid'), 'downloads.spec.ts'),
            "test-pyramid's crossEngineSpecs must name downloads.spec.ts"
        ).toBe(true);
    });
});

describe('RISK-pkg-testcfg-02 the unit factory keeps its one shape', () => {
    it('runs node with explicit imports, restored mocks and shuffled order', () => {
        const unit = defineUnitTestConfig();
        const testOptions = unit.test;
        if (testOptions === undefined) {
            throw new Error('unit.test is missing');
        }
        const { sequence } = testOptions;

        expect(testOptions.environment).toBe('node');
        expect(globs(testOptions.include)).toEqual(['tests/unit/**/*.test.ts']);
        expect(testOptions.globals).toBe(false);
        expect(testOptions.restoreMocks).toBe(true);
        expect(sequence === undefined ? undefined : sequence.shuffle).toEqual({
            files: true,
            tests: true,
        });
    });
});
