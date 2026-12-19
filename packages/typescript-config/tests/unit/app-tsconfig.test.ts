/**
 * RISK-pkg-tscfg-01, RISK-pkg-tscfg-02, RISK-pkg-tscfg-03 and RISK-pkg-tscfg-05 — the shared
 * presets and the builder apps that consume them.
 *
 * `the presets themselves` resolves each preset's `extends` chain, so `base.json`'s `types: []`,
 * DOM libs and strict flags are asserted as a consumer inherits them, not just as file-local keys.
 * `app tsconfigs` is the de-duplication gate that keeps app #4 from copying the compilerOptions
 * block back: an app's root `tsconfig.json` must `extends` `browser-app.json` and must not
 * re-declare `compilerOptions`, and its test config extends the same preset and opts back into Node
 * globals.
 *
 * `package tsconfigs` is the same contract for the other half of the workspace: every
 * `packages/<name>/tsconfig.json` extends one of the two presets and re-declares nothing except
 * `e2e-support`'s deliberate `types: ["node"]` and `workspace-state`'s `allowImportingTsExtensions`
 * (its `.ts` specifiers need it for `tsc` and `tsdown`), and every `packages/<name>/tests/tsconfig.json` extends the package
 * root and declares only that Node opt-in.
 *
 * `tool tsconfigs` covers the private `tools/` tier: every `tools/<name>/tsconfig.json` extends
 * `node-tooling.json` and re-declares nothing except `board`'s and `gate`'s
 * `allowImportingTsExtensions` (their `.ts` specifiers need it for `tsc` and `tsdown`), and every tool `tests/tsconfig.json` extends the tool
 * root and declares only `types: ["node"]`.
 *
 * Parsing goes through TypeScript's own reader because tsconfigs are JSONC (they carry comments).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { ROOT, appFile, appNames, toolFile, toolNames } from './apps';

const PACKAGE = path.join(ROOT, 'packages', 'typescript-config');
const BROWSER_PRESET = '@repo/typescript-config/browser-app.json';
const NODE_PRESET = '@repo/typescript-config/node-tooling.json';
const PACKAGE_TESTS_EXTENDS = '../tsconfig.json';
const PRESET = BROWSER_PRESET;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const readConfig = (file: string): Record<string, unknown> => {
    const result = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
    if (result.error !== undefined) {
        throw new Error(
            `${file}: ${ts.flattenDiagnosticMessageText(result.error.messageText, '\n')}`
        );
    }
    const config: unknown = result.config;
    if (!isRecord(config)) {
        throw new Error(`${file}: config is not an object`);
    }
    return config;
};

/**
 * Resolve a preset through its `extends` chain with TypeScript's own reader.
 *
 * `readConfig` sees only one file's keys; a resolved `ParsedCommandLine` is what a consumer
 * actually compiles under, so an inherited `types: []` or `strict: true` is the thing asserted.
 */
const resolveConfig = (file: string): ts.ParsedCommandLine => {
    const host: ts.ParseConfigFileHost = {
        useCaseSensitiveFileNames: ts.sys.useCaseSensitiveFileNames,
        readDirectory: (rootDir, extensions, excludes, includes, depth) =>
            ts.sys.readDirectory(rootDir, extensions, excludes, includes, depth),
        fileExists: (target) => ts.sys.fileExists(target),
        readFile: (target) => ts.sys.readFile(target),
        getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
        directoryExists: (directory) => ts.sys.directoryExists(directory),
        realpath: (target) => (ts.sys.realpath === undefined ? target : ts.sys.realpath(target)),
        getDirectories: (directory) => ts.sys.getDirectories(directory),
        onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
            throw new Error(
                `${file}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`
            );
        },
    };
    const parsed = ts.getParsedCommandLineOfConfigFile(file, {}, host);
    if (parsed === undefined) {
        throw new Error(`${file}: could not be parsed`);
    }
    if (parsed.errors.length > 0) {
        throw new Error(
            `${file}: ${parsed.errors
                .map((error) => ts.flattenDiagnosticMessageText(error.messageText, '\n'))
                .join('\n')}`
        );
    }
    return parsed;
};

const libNames = (options: ts.CompilerOptions): readonly string[] =>
    (options.lib ?? []).map((lib) => path.basename(lib));

const APP_NAMES = appNames();

/**
 * Every directory directly under `packages/`, sorted: the members `pnpm-workspace.yaml`'s
 * `packages/*` glob expands, whether or not the directory still carries `package.json`.
 */
const packageDirectories = (): string[] =>
    readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((left, right) => left.localeCompare(right));

/**
 * Every package under `packages/`, sorted. A package is a directory carrying `package.json`; unlike
 * an app it may be config-only (`packages/typescript-config` ships no `src/`), so membership does
 * not require one.
 */
const packageNames = (): string[] =>
    packageDirectories().filter((name) =>
        existsSync(path.join(ROOT, 'packages', name, 'package.json'))
    );

/**
 * A file inside a package, named in the throw when it does not exist.
 */
const packageFile = (pkg: string, ...segments: string[]): string => {
    const file = path.join(ROOT, 'packages', pkg, ...segments);
    if (!existsSync(file)) {
        throw new Error(`${pkg} has no ${segments.join('/')}`);
    }

    return file;
};

const PACKAGE_NAMES = packageNames();
const PACKAGE_TESTS_NAMES = PACKAGE_NAMES.filter((pkg) =>
    existsSync(path.join(ROOT, 'packages', pkg, 'tests', 'tsconfig.json'))
);

/**
 * The packages this tier must measure, committed so a truncation that removes whole directories —
 * which shrinks both tree readings — still reds. The `pins…` case below keeps it equal to
 * `packageDirectories()`, so a new or renamed package fails until this list is updated.
 */
const EXPECTED_PACKAGE_NAMES = [
    'build-config',
    'builder',
    'e2e-support',
    'fonts',
    'oxlint-config',
    'styles',
    'svg',
    'test-config',
    'theme',
    'typescript-config',
    'ui',
    'workspace-state',
];

/**
 * The only package root that deliberately opts back into Node types.
 *
 * `e2e-support` reads committed baselines from disk and is never bundled into an app; any other
 * package root that re-declares `compilerOptions` is drift.
 */
const PACKAGE_NODE_OPT_IN = new Set(['e2e-support']);

/**
 * The packages that re-declare a compiler option, and why. `workspace-state` exposes a
 * Node-ESM-loadable entry that re-exports a sibling with `.ts`, so its source project needs
 * `allowImportingTsExtensions`; `e2e-support`'s Node opt-in is the separate map above.
 */
const PACKAGE_COMPILER_OPTIONS: Record<string, Record<string, unknown> | undefined> = {
    'workspace-state': { allowImportingTsExtensions: true },
};

const TOOL_NAMES = toolNames();
const TOOL_TESTS_NAMES = TOOL_NAMES.filter((tool) =>
    existsSync(path.join(ROOT, 'tools', tool, 'tests', 'tsconfig.json'))
);

/**
 * The tools this tier must measure, committed so a deleted `tools/<name>/package.json` reds. The pin
 * case below keeps it equal to `toolDirectories()`, so a new or renamed tool fails until this list is
 * updated.
 */
const EXPECTED_TOOL_NAMES = ['board', 'build', 'gate', 'scaffold'];

/**
 * The tools that re-declare a compiler option, and why. `board` and `gate` compile into the shared
 * `tools/dist/` bundles and import `.ts` specifiers, so `tsc` and `tsdown` need
 * `allowImportingTsExtensions`; the other bundled tools (`build`, `scaffold`) re-declare nothing.
 */
const TOOL_COMPILER_OPTIONS: Record<string, Record<string, unknown> | undefined> = {
    board: { allowImportingTsExtensions: true },
    gate: { allowImportingTsExtensions: true },
};

const toolDirectories = (): string[] =>
    readdirSync(path.join(ROOT, 'tools'), { withFileTypes: true })
        .filter(
            (entry) =>
                entry.isDirectory() &&
                existsSync(path.join(ROOT, 'tools', entry.name, 'package.json'))
        )
        .map((entry) => entry.name)
        .toSorted((left, right) => left.localeCompare(right));

describe('app tsconfigs', () => {
    it('finds every builder app', () => {
        expect(APP_NAMES.length).toBeGreaterThanOrEqual(3);
    });

    it.each(APP_NAMES)(
        '%s extends the shared preset without re-declaring compilerOptions',
        (app) => {
            const config = readConfig(appFile(app, 'tsconfig.json'));

            expect(config.extends).toBe(PRESET);
            expect(config.compilerOptions).toBeUndefined();
        }
    );

    it.each(APP_NAMES)('%s test config extends the preset with Node globals', (app) => {
        const config = readConfig(appFile(app, 'tests', 'tsconfig.json'));

        expect(config.extends).toBe(PRESET);
        expect(config.compilerOptions).toEqual({ types: ['node'] });
    });
});

describe('package tsconfigs', () => {
    it('finds every workspace package', () => {
        expect(PACKAGE_NAMES).toEqual(EXPECTED_PACKAGE_NAMES);
    });

    it('pins the expected package list to the packages/ tree', () => {
        expect(packageDirectories()).toEqual(EXPECTED_PACKAGE_NAMES);
    });

    it.each(PACKAGE_NAMES)(
        '%s extends a shared preset with only its pinned compilerOptions: RISK-pkg-tscfg-03',
        (pkg) => {
            const config = readConfig(packageFile(pkg, 'tsconfig.json'));

            expect([BROWSER_PRESET, NODE_PRESET]).toContain(config.extends);
            expect(config.compilerOptions).toEqual(
                PACKAGE_NODE_OPT_IN.has(pkg) ? { types: ['node'] } : PACKAGE_COMPILER_OPTIONS[pkg]
            );
        }
    );

    it.each(PACKAGE_TESTS_NAMES)(
        '%s test config extends the package root with Node globals only: RISK-pkg-tscfg-03',
        (pkg) => {
            const config = readConfig(packageFile(pkg, 'tests', 'tsconfig.json'));

            expect(config.extends).toBe(PACKAGE_TESTS_EXTENDS);
            expect(config.compilerOptions).toEqual({ types: ['node'] });
        }
    );
});

describe('tool tsconfigs', () => {
    it('finds every tool: RISK-pkg-tscfg-03', () => {
        expect(TOOL_NAMES).toEqual(EXPECTED_TOOL_NAMES);
    });

    it('pins the expected tool list to the tools/ tree: RISK-pkg-tscfg-03', () => {
        expect(toolDirectories()).toEqual(EXPECTED_TOOL_NAMES);
    });

    it.each(TOOL_NAMES)(
        '%s extends the node preset with only its pinned compilerOptions: RISK-pkg-tscfg-03',
        (tool) => {
            const config = readConfig(toolFile(tool, 'tsconfig.json'));

            expect(config.extends).toBe(NODE_PRESET);
            expect(config.compilerOptions).toEqual(TOOL_COMPILER_OPTIONS[tool]);
        }
    );

    it.each(TOOL_TESTS_NAMES)(
        '%s test config extends the tool root with Node globals only: RISK-pkg-tscfg-03',
        (tool) => {
            const config = readConfig(toolFile(tool, 'tests', 'tsconfig.json'));

            expect(config.extends).toBe(PACKAGE_TESTS_EXTENDS);
            expect(config.compilerOptions).toEqual({ types: ['node'] });
        }
    );
});

describe('the presets themselves', () => {
    it('base.json is the strict default: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02', () => {
        const file = path.join(PACKAGE, 'base.json');
        const config = readConfig(file);

        expect(config.compilerOptions).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        });

        expect(resolveConfig(file).options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        });
    });

    it('browser-app.json adds the DOM libs and no Node types: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02', () => {
        const file = path.join(PACKAGE, 'browser-app.json');
        const config = readConfig(file);

        expect(config.extends).toBe('./base.json');
        // `types: []` lives in `base.json`; the browser preset must not undo it.
        const browserOptions = isRecord(config.compilerOptions)
            ? config.compilerOptions
            : undefined;
        expect(browserOptions === undefined ? undefined : browserOptions.types).toBeUndefined();

        const { options } = resolveConfig(file);
        expect(options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
        });
        expect(options.types).toEqual([]);
        expect(libNames(options)).toEqual(
            expect.arrayContaining(['lib.dom.d.ts', 'lib.dom.iterable.d.ts'])
        );
    });

    it('node-tooling.json opts into Node and drops the DOM libs: RISK-pkg-tscfg-02', () => {
        const file = path.join(PACKAGE, 'node-tooling.json');
        const config = readConfig(file);

        expect(config.extends).toBe('./base.json');
        expect(config.compilerOptions).toMatchObject({ types: ['node'], lib: ['ESNext'] });

        const { options } = resolveConfig(file);
        expect(options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
        });
        expect(options.types).toEqual(['node']);
        expect(libNames(options)).toEqual(['lib.esnext.d.ts']);
    });
});
