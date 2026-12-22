/**
 * RISK-78, RISK-80 — the workspace members consume the shared presets and do not copy them.
 *
 * `app tsconfigs` is the de-duplication gate that keeps app #4 from copying the compilerOptions
 * block back: an app's root `tsconfig.json` must `extends` `browser-app.json` and must not
 * re-declare `compilerOptions`, and its test config extends the same preset and opts back into Node
 * globals.
 *
 * `package tsconfigs` is the same contract for the other half of the workspace: every
 * `packages/<name>/tsconfig.json` extends one of the two presets and re-declares nothing, and every
 * `packages/<name>/tests/tsconfig.json` extends the package root and declares only that Node opt-in.
 *
 * `harness tsconfigs` covers the `harness/` tier: every harness member `tsconfig.json` extends
 * `node-tooling.json` and re-declares nothing except `board`'s, `gate`'s and `workspace-state`'s
 * `allowImportingTsExtensions` (their `.ts` specifiers need it for `tsc` and `tsdown`); every
 * harness member with `tests/tsconfig.json` extends the member root and declares only
 * `types: ["node"]`.
 *
 * `tool tsconfigs` covers the `tools/` tier: the tool list is pinned to the members the tier ships,
 * so a new tool fails until this contract's pinned list and options are updated. Each
 * `tsconfig.json` extends `node-tooling.json` (except `e2e-support`, which extends `browser-app.json`
 * because it drives a browser page) and re-declares only its pinned compilerOptions, and each
 * `tests/tsconfig.json` extends the tool root and declares only `types: ["node"]`.
 *
 * Parsing goes through the tier's local JSONC reader because tsconfigs carry comments and
 * `typescript@7` no longer exposes the classic compiler API at its root export.
 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { ROOT, appNames, harnessNames, toolNames } from '../../../harness/conformance/helpers';
import { appFile, toolFile } from '../helpers';
import { readConfig } from './tsconfig-reader';

const BROWSER_PRESET = '@repo/harness-typescript-config/browser-app.json';
const NODE_PRESET = '@repo/harness-typescript-config/node-tooling.json';
const PACKAGE_TESTS_EXTENDS = '../tsconfig.json';
const PRESET = BROWSER_PRESET;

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
 * an app it may be config-only, so membership does not require a `src/`.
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
const EXPECTED_PACKAGE_NAMES = ['builder', 'fonts', 'styles', 'svg', 'theme', 'ui'];

/**
 * The packages that re-declare a compiler option, and why. No package root re-declares a compiler
 * option today.
 */
const PACKAGE_COMPILER_OPTIONS: Record<string, Record<string, unknown> | undefined> = {};

const HARNESS_NAMES = harnessNames();
const HARNESS_TESTS_NAMES = HARNESS_NAMES.filter((member) =>
    existsSync(path.join(ROOT, 'harness', member, 'tests', 'tsconfig.json'))
);

/**
 * The harness members this tier must measure, committed so a truncation that removes whole
 * directories - which shrinks the tree reading - still reds. `harnessNames()` reads the tree; the
 * pin fails until a new or renamed member updates this list.
 */
const EXPECTED_HARNESS_NAMES = [
    'board',
    'conformance',
    'gate',
    'node-tool-build',
    'oxlint-config',
    'scaffold',
    'serve',
    'test-config',
    'typescript-config',
    'workspace-state',
];

/**
 * The harness members that re-declare a compiler option, and why. `board`, `gate` and
 * `workspace-state` have `.ts` specifiers in Node-ESM-loadable entries, so `tsc` and `tsdown` need
 * `allowImportingTsExtensions`; the rest re-declare nothing.
 */
const HARNESS_COMPILER_OPTIONS: Record<string, Record<string, unknown> | undefined> = {
    board: { allowImportingTsExtensions: true },
    gate: { allowImportingTsExtensions: true },
    'workspace-state': { allowImportingTsExtensions: true },
};

/**
 * A file inside a harness member, named in the throw when it does not exist.
 */
const harnessFile = (member: string, ...segments: string[]): string => {
    const file = path.join(ROOT, 'harness', member, ...segments);
    if (!existsSync(file)) {
        throw new Error(`${member} has no ${segments.join('/')}`);
    }

    return file;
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
const EXPECTED_TOOL_NAMES: string[] = [
    'app-test-config',
    'baseline-drift',
    'builder-scaffold',
    'css-audit',
    'e2e-support',
    'site-build',
    'web-build',
];

/**
 * The tools whose root tsconfig extends the browser preset rather than the Node-tooling preset.
 * `e2e-support` drives a page and reads committed baselines from disk, so it needs DOM libs plus
 * Node types; it is never bundled into an app.
 */
const TOOL_PRESETS: Record<string, string> = {
    'e2e-support': BROWSER_PRESET,
};

/**
 * The tools that re-declare a compiler option, and why. `baseline-drift` imports
 * `@repo/harness-workspace-state` (`.ts` specifiers); `e2e-support` opts into Node types.
 */
const TOOL_COMPILER_OPTIONS: Record<string, Record<string, unknown> | undefined> = {
    'baseline-drift': { allowImportingTsExtensions: true },
    'e2e-support': { types: ['node'] },
};

const toolDirectories = (): string[] => {
    const tools = path.join(ROOT, 'tools');
    if (!existsSync(tools)) {
        return [];
    }
    return readdirSync(tools, { withFileTypes: true })
        .filter(
            (entry) =>
                entry.isDirectory() && existsSync(path.join(tools, entry.name, 'package.json'))
        )
        .map((entry) => entry.name)
        .toSorted((left, right) => left.localeCompare(right));
};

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
        '%s extends a shared preset with only its pinned compilerOptions: RISK-78',
        (pkg) => {
            const config = readConfig(packageFile(pkg, 'tsconfig.json'));

            expect([BROWSER_PRESET, NODE_PRESET]).toContain(config.extends);
            expect(config.compilerOptions).toEqual(PACKAGE_COMPILER_OPTIONS[pkg]);
        }
    );

    it.each(PACKAGE_TESTS_NAMES)(
        '%s test config extends the package root with Node globals only: RISK-78',
        (pkg) => {
            const config = readConfig(packageFile(pkg, 'tests', 'tsconfig.json'));

            expect(config.extends).toBe(PACKAGE_TESTS_EXTENDS);
            expect(config.compilerOptions).toEqual({ types: ['node'] });
        }
    );
});

describe('harness tsconfigs', () => {
    it('finds every harness member: RISK-78', () => {
        expect(HARNESS_NAMES).toEqual(EXPECTED_HARNESS_NAMES);
    });

    it.each(HARNESS_NAMES)(
        '%s extends the node preset with only its pinned compilerOptions: RISK-78',
        (member) => {
            const config = readConfig(harnessFile(member, 'tsconfig.json'));

            expect(config.extends).toBe(NODE_PRESET);
            expect(config.compilerOptions).toEqual(HARNESS_COMPILER_OPTIONS[member]);
        }
    );

    it.each(HARNESS_TESTS_NAMES)(
        '%s test config extends the harness root with Node globals only: RISK-78',
        (member) => {
            const config = readConfig(harnessFile(member, 'tests', 'tsconfig.json'));

            expect(config.extends).toBe(PACKAGE_TESTS_EXTENDS);
            expect(config.compilerOptions).toEqual({ types: ['node'] });
        }
    );
});

describe('tool tsconfigs', () => {
    it('finds every tool: RISK-78', () => {
        expect(TOOL_NAMES).toEqual(EXPECTED_TOOL_NAMES);
    });

    it('pins the expected tool list to the tools/ tree: RISK-78', () => {
        expect(toolDirectories()).toEqual(EXPECTED_TOOL_NAMES);
    });

    it.each(TOOL_NAMES)(
        '%s extends the node preset with only its pinned compilerOptions: RISK-78',
        (tool) => {
            const config = readConfig(toolFile(tool, 'tsconfig.json'));

            expect(config.extends).toBe(TOOL_PRESETS[tool] ?? NODE_PRESET);
            expect(config.compilerOptions).toEqual(TOOL_COMPILER_OPTIONS[tool]);
        }
    );

    it.each(TOOL_TESTS_NAMES)(
        '%s test config extends the tool root with Node globals only: RISK-78',
        (tool) => {
            const config = readConfig(toolFile(tool, 'tests', 'tsconfig.json'));

            expect(config.extends).toBe(PACKAGE_TESTS_EXTENDS);
            expect(config.compilerOptions).toEqual({ types: ['node'] });
        }
    );
});
