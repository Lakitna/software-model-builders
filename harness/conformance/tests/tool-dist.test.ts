/**
Every bundling config emits its stable entry files without cleaning a shared folder. Harness CLI
members (`harness/board`, `harness/gate`, `harness/serve` and `harness/scaffold`) emit into
`harness/dist/` through `HARNESS_OUT_DIR`; the product tool CLI members (`tools/builder-scaffold`,
`tools/site-build`, `tools/css-audit` and `tools/baseline-drift`) emit into `tools/dist/`. This
harness-conformance gate reads every `tsdown.config.ts` in both tiers and pins the target folders,
`clean: false`, unique entry names within each output folder, and every
`harness/dist/<entry>.js` / `tools/dist/<entry>.js` citation in the root scripts and the owning
tests. It also pins the root `board` script to the compiled `harness/dist/cli.js` entry.

Covers `RISK-harness-conformance-08` (a config emits into its tier's output folder),
`RISK-harness-conformance-09` (no config cleans a shared folder),
`RISK-harness-conformance-10` (entry names are unique across a shared folder) and
`RISK-harness-conformance-11` (root scripts and tests name a declared entry).
*/
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { describe, expect, it } from 'vitest';

import { hasPath, harnessNames, listFiles, read, ROOT, toolNames } from '../helpers';

const HARNESS_OUT_DIR = path.join(ROOT, 'harness', 'dist');
const TOOLS_OUT_DIR = path.join(ROOT, 'tools', 'dist');
const BOARD_CONFIG = 'harness/board/tsdown.config.ts';
const GATE_CONFIG = 'harness/gate/tsdown.config.ts';
const HARNESS_ENTRY_CITATION = /harness\/dist\/(?<entry>[A-Za-z0-9_-]+)\.js/gu;
const TOOL_ENTRY_CITATION = /tools\/dist\/(?<entry>[A-Za-z0-9_-]+)\.js/gu;
const GATE_ENTRIES = [
    'check-result',
    'gate',
    'gate-tree',
    'scaffold-result',
    'verify',
    'verify-encoding',
    'verify-references',
    'verify-risks',
    'wait-for-gate',
];

/**
The seven product-layer members. Pinned so a dropped member — which shrinks the tree reading — reds
before its bundling shape is checked.
*/
const EXPECTED_TOOL_NAMES = [
    'app-test-config',
    'baseline-drift',
    'builder-scaffold',
    'css-audit',
    'e2e-support',
    'site-build',
    'web-build',
];

/**
The product tools that build Node CLI entries into `tools/dist/` through `defineNodeToolBuild`. The
rest are source-exported JIT libraries or the tests-only kit and carry no tsdown config.
*/
const BUNDLED_TOOL_NAMES = ['baseline-drift', 'builder-scaffold', 'css-audit', 'site-build'];

interface ToolBuildConfig {
    readonly outDir: unknown;
    readonly clean: unknown;
    readonly entry: unknown;
}

interface LoadedConfig {
    readonly tier: 'harness' | 'tool';
    readonly member: string;
    readonly config: ToolBuildConfig;
}

interface ConfigFile {
    readonly member: string;
    readonly file: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const isArray = (value: unknown): value is unknown[] => Array.isArray(value);

const flatten = (value: unknown): unknown[] =>
    isArray(value) ? value.flatMap((item) => flatten(item)) : [value];

function toBuildConfig(value: unknown, configPath: string): ToolBuildConfig {
    if (!isRecord(value)) {
        throw new Error(`${configPath} exports a config that is not an object`);
    }

    return { outDir: value.outDir, clean: value.clean, entry: value.entry };
}

const harnessConfigFiles = (): ConfigFile[] =>
    harnessNames()
        .map((member) => ({ member, file: `harness/${member}/tsdown.config.ts` }))
        .filter(({ file }) => hasPath(file));

/**
The product tool members that build Node CLI entries with `defineNodeToolBuild`: the CLI packages
under `tools/`. The browser harness bundles in `ui` and `svg` are their own build shape and not
part of the Node CLI entry contract.
*/
const toolConfigFiles = (): ConfigFile[] =>
    toolNames()
        .map((member) => ({ member, file: `tools/${member}/tsdown.config.ts` }))
        .filter(({ file }) => hasPath(file) && read(file).includes('defineNodeToolBuild'));

async function loadConfigsIn(
    tier: 'harness' | 'tool',
    files: readonly ConfigFile[]
): Promise<LoadedConfig[]> {
    expect(files.length, `no ${tier} tsdown.config.ts exists`).toBeGreaterThan(0);

    const loaded: LoadedConfig[] = [];
    for (const { member, file } of files) {
        const configPath = path.join(ROOT, file);
        const imported: unknown = await import(pathToFileURL(configPath).href);
        if (!isRecord(imported) || !('default' in imported)) {
            throw new Error(`${file} has no default export`);
        }
        for (const item of flatten(imported.default)) {
            loaded.push({ tier, member, config: toBuildConfig(item, file) });
        }
    }

    return loaded;
}

const loadHarnessConfigs = async (): Promise<LoadedConfig[]> => {
    const loaded = await loadConfigsIn('harness', harnessConfigFiles());
    return loaded;
};

const loadToolConfigs = async (): Promise<LoadedConfig[]> => {
    const loaded = await loadConfigsIn('tool', toolConfigFiles());
    return loaded;
};

async function loadBoardConfig(): Promise<ToolBuildConfig> {
    const imported: unknown = await import(pathToFileURL(path.join(ROOT, BOARD_CONFIG)).href);
    if (!isRecord(imported) || !('default' in imported)) {
        throw new Error(`${BOARD_CONFIG} has no default export`);
    }
    const configs = flatten(imported.default);
    expect(configs.length, `${BOARD_CONFIG} declares one build config`).toBe(1);
    const [first] = configs;
    if (first === undefined) {
        throw new Error(`${BOARD_CONFIG} declares no build config`);
    }
    return toBuildConfig(first, BOARD_CONFIG);
}

function entryNames(loaded: LoadedConfig): string[] {
    const { entry } = loaded.config;
    if (!isRecord(entry)) {
        throw new Error(`${loaded.tier}/${loaded.member}/tsdown.config.ts declares no entry table`);
    }

    return Object.keys(entry);
}

function allEntryNames(configs: readonly LoadedConfig[]): Set<string> {
    return new Set(configs.flatMap((loaded) => entryNames(loaded)));
}

function uniqueEntryDuplicates(configs: readonly LoadedConfig[]): string[] {
    const seen = new Map<string, string>();
    const duplicates: string[] = [];
    for (const loaded of configs) {
        const owner = `${loaded.tier}/${loaded.member}`;
        for (const name of entryNames(loaded)) {
            const prior = seen.get(name);
            if (prior === undefined) {
                seen.set(name, owner);
            } else {
                duplicates.push(`"${name}" in ${prior} and ${owner}`);
            }
        }
    }
    return duplicates;
}

function staleEntryCitations(
    text: string,
    pattern: RegExp,
    declared: ReadonlySet<string>,
    label: string
): { citations: string[]; stale: string[] } {
    const citations: string[] = [];
    const stale: string[] = [];
    for (const match of text.matchAll(pattern)) {
        const entry = match.groups === undefined ? undefined : match.groups.entry;
        if (entry === undefined) {
            continue;
        }
        citations.push(`${label} -> ${entry}.js`);
        if (!declared.has(entry)) {
            stale.push(`${label} -> ${entry}.js`);
        }
    }
    return { citations, stale };
}

function rootScripts(): readonly [string, string][] {
    const manifest: unknown = JSON.parse(read('package.json'));
    if (!isRecord(manifest) || !isRecord(manifest.scripts)) {
        throw new Error('package.json has no scripts object');
    }
    return Object.entries(manifest.scripts).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
    );
}

const testFilesUnder = (directory: 'harness' | 'tools'): string[] => {
    const members = directory === 'harness' ? harnessNames() : toolNames();
    return members
        .filter((member) => hasPath(`${directory}/${member}/tests`))
        .flatMap((member) =>
            listFiles(`${directory}/${member}/tests`).filter((file) => file.endsWith('.ts'))
        );
};

describe('the shared harness/dist folder', () => {
    it('every harness CLI config emits into harness/dist', async () => {
        const configs = await loadHarnessConfigs();

        for (const { member, config } of configs) {
            expect(typeof config.outDir, `harness/${member} config outDir`).toBe('string');
            if (typeof config.outDir !== 'string') {
                continue;
            }
            expect(
                path.resolve(ROOT, 'harness', member, config.outDir),
                `harness/${member}/tsdown.config.ts outDir`
            ).toBe(HARNESS_OUT_DIR);
        }
    });

    it('no harness config cleans the shared folder', async () => {
        const configs = await loadHarnessConfigs();

        for (const { member, config } of configs) {
            expect(config.clean, `harness/${member}/tsdown.config.ts clean`).toBe(false);
        }
    });

    it('entry names are unique across harness CLI members', async () => {
        const configs = await loadHarnessConfigs();
        const duplicates = uniqueEntryDuplicates(configs);

        expect(duplicates).toEqual([]);
        expect(allEntryNames(configs).size).toBeGreaterThan(0);
    });

    it('the board config emits to harness/dist without a clean', async () => {
        const config = await loadBoardConfig();

        expect(typeof config.outDir, `${BOARD_CONFIG} outDir`).toBe('string');
        if (typeof config.outDir !== 'string') {
            return;
        }
        expect(path.resolve(ROOT, 'harness', 'board', config.outDir)).toBe(HARNESS_OUT_DIR);
        expect(config.clean, `${BOARD_CONFIG} clean`).toBe(false);
    });

    it('the root board script builds @repo/harness-board and runs harness/dist/cli.js', () => {
        const manifest: unknown = JSON.parse(read('package.json'));
        if (!isRecord(manifest) || !isRecord(manifest.scripts)) {
            throw new Error('package.json has no scripts object');
        }
        const boardScript = manifest.scripts.board;

        expect(typeof boardScript).toBe('string');
        if (typeof boardScript !== 'string') {
            return;
        }
        expect(boardScript).toContain('pnpm --filter @repo/harness-board run build:cli');
        expect(boardScript).toContain('node harness/dist/cli.js');
    });

    it('the gate config declares its entry table and excludes baseline-drift', async () => {
        const configs = await loadHarnessConfigs();
        const gate = configs.filter(
            (loaded) => loaded.member === 'gate' && loaded.tier === 'harness'
        );
        expect(gate.length, `${GATE_CONFIG} declares at least one build config`).toBeGreaterThan(0);
        const entries = gate.flatMap((loaded) => entryNames(loaded));

        expect(entries.toSorted()).toEqual(GATE_ENTRIES);
    });

    it('root scripts and harness tests name a declared harness entry', async () => {
        const configs = await loadHarnessConfigs();
        const declared = allEntryNames(configs);
        const citations: string[] = [];
        const stale: string[] = [];

        for (const [name, command] of rootScripts()) {
            const found = staleEntryCitations(
                command,
                HARNESS_ENTRY_CITATION,
                declared,
                `package.json script "${name}"`
            );
            citations.push(...found.citations);
            stale.push(...found.stale);
        }

        for (const file of testFilesUnder('harness')) {
            const found = staleEntryCitations(read(file), HARNESS_ENTRY_CITATION, declared, file);
            citations.push(...found.citations);
            stale.push(...found.stale);
        }

        expect(citations.length, 'no harness/dist/<entry>.js citation found').toBeGreaterThan(0);
        expect(stale).toEqual([]);
    });
});

describe('the product tools build tier', () => {
    it('the product tools tier is the seven committed members', () => {
        expect(toolNames()).toEqual(EXPECTED_TOOL_NAMES);
    });

    it('every product tool member is either a bundled CLI config or config-free', () => {
        for (const member of EXPECTED_TOOL_NAMES) {
            const hasConfig = hasPath(`tools/${member}/tsdown.config.ts`);

            expect(
                hasConfig,
                `tools/${member}/tsdown.config.ts presence must match its bundling role`
            ).toBe(BUNDLED_TOOL_NAMES.includes(member));
        }
    });

    it('every product tool config emits into tools/dist', async () => {
        const configs = await loadToolConfigs();

        expect(new Set(configs.map((loaded) => loaded.member))).toEqual(
            new Set(BUNDLED_TOOL_NAMES)
        );
        for (const { member, config } of configs) {
            expect(typeof config.outDir, `tools/${member} config outDir`).toBe('string');
            if (typeof config.outDir !== 'string') {
                continue;
            }
            expect(
                path.resolve(ROOT, 'tools', member, config.outDir),
                `tools/${member}/tsdown.config.ts outDir`
            ).toBe(TOOLS_OUT_DIR);
        }
    });

    it('no product tool config cleans its output', async () => {
        const configs = await loadToolConfigs();

        for (const { member, config } of configs) {
            expect(config.clean, `tools/${member}/tsdown.config.ts clean`).toBe(false);
        }
    });

    it('entry names are unique across product tool configs', async () => {
        const configs = await loadToolConfigs();
        const duplicates = uniqueEntryDuplicates(configs);

        expect(duplicates).toEqual([]);
        expect(allEntryNames(configs).size).toBeGreaterThan(0);
    });

    it('root scripts and tool tests name a declared tool entry', async () => {
        const configs = await loadToolConfigs();
        const declared = allEntryNames(configs);
        const citations: string[] = [];
        const stale: string[] = [];

        for (const [name, command] of rootScripts()) {
            const found = staleEntryCitations(
                command,
                TOOL_ENTRY_CITATION,
                declared,
                `package.json script "${name}"`
            );
            citations.push(...found.citations);
            stale.push(...found.stale);
        }

        for (const file of testFilesUnder('tools')) {
            const found = staleEntryCitations(read(file), TOOL_ENTRY_CITATION, declared, file);
            citations.push(...found.citations);
            stale.push(...found.stale);
        }

        expect(citations.length, 'no tools/dist/<entry>.js citation found').toBeGreaterThan(0);
        expect(stale).toEqual([]);
    });
});
