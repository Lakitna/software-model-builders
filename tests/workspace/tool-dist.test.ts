/**
Every bundling tool under `tools/` emits its stable entry files into one shared `tools/dist/`
folder and never cleans it. `harness/board` and `harness/serve` emit to `harness/dist/`;
`packages/build-config` emits to its own `dist/`; those tiers have their own contracts. A
destructive clean would delete another tool's entry — or one a live process is about to load — so
the workspace tier reads every `tools/<tool>/tsdown.config.ts` and pins the shared target, the
non-destructive `clean: false`, unique entry names and every `tools/dist/<entry>.js` citation. It
also pins `harness/board/tsdown.config.ts` to `harness/dist` with no clean and the root `board`
script to the compiled `harness/dist/cli.js` entry.

Covers `RISK-harness-node-tool-build-08` (every tool emits into `tools/dist`),
`RISK-harness-node-tool-build-09` (no config cleans the shared folder),
`RISK-harness-node-tool-build-10` (entry names are unique across tools) and
`RISK-harness-node-tool-build-11` (root scripts and tool tests name a declared entry).
*/
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { describe, expect, it } from 'vitest';

import { hasPath, listFiles, read, toolNames } from './helpers';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SHARED_OUT_DIR = path.join(ROOT, 'tools', 'dist');
const HARNESS_OUT_DIR = path.join(ROOT, 'harness', 'dist');
const BOARD_CONFIG = 'harness/board/tsdown.config.ts';
const ENTRY_CITATION = /tools\/dist\/(?<entry>[A-Za-z0-9_-]+)\.js/gu;

interface ToolBuildConfig {
    readonly outDir: unknown;
    readonly clean: unknown;
    readonly entry: unknown;
}

interface LoadedConfig {
    readonly tool: string;
    readonly config: ToolBuildConfig;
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

const configFiles = (): { tool: string; file: string }[] =>
    toolNames()
        .map((tool) => ({ tool, file: `tools/${tool}/tsdown.config.ts` }))
        .filter(({ file }) => hasPath(file));

async function loadConfigs(): Promise<LoadedConfig[]> {
    const files = configFiles();
    expect(files.length, 'no tools/*/tsdown.config.ts exists').toBeGreaterThan(0);

    const loaded: LoadedConfig[] = [];
    for (const { tool, file } of files) {
        const configPath = path.join(ROOT, file);
        const imported: unknown = await import(pathToFileURL(configPath).href);
        if (!isRecord(imported) || !('default' in imported)) {
            throw new Error(`${file} has no default export`);
        }
        for (const item of flatten(imported.default)) {
            loaded.push({ tool, config: toBuildConfig(item, file) });
        }
    }

    return loaded;
}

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
        throw new Error(`tools/${loaded.tool}/tsdown.config.ts declares no entry table`);
    }

    return Object.keys(entry);
}

function allEntryNames(configs: readonly LoadedConfig[]): Set<string> {
    return new Set(configs.flatMap((loaded) => entryNames(loaded)));
}

describe('the shared tools/dist folder', () => {
    it('every tool emits into tools/dist', async () => {
        const configs = await loadConfigs();

        for (const { tool, config } of configs) {
            expect(typeof config.outDir, `tools/${tool} config outDir`).toBe('string');
            if (typeof config.outDir !== 'string') {
                continue;
            }
            expect(
                path.resolve(ROOT, 'tools', tool, config.outDir),
                `tools/${tool}/tsdown.config.ts outDir`
            ).toBe(SHARED_OUT_DIR);
        }
    });

    it('no tool config cleans the shared folder', async () => {
        const configs = await loadConfigs();

        for (const { tool, config } of configs) {
            expect(config.clean, `tools/${tool}/tsdown.config.ts clean`).toBe(false);
        }
    });

    it('entry names are unique across tools', async () => {
        const configs = await loadConfigs();
        const seen = new Map<string, string>();
        const duplicates: string[] = [];

        for (const { tool, config } of configs) {
            const names = entryNames({ tool, config });
            for (const name of names) {
                const prior = seen.get(name);
                if (prior === undefined) {
                    seen.set(name, `tools/${tool}`);
                } else {
                    duplicates.push(`"${name}" in ${prior} and tools/${tool}`);
                }
            }
        }

        expect(duplicates).toEqual([]);
        expect(seen.size).toBeGreaterThan(0);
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
        expect(boardScript).not.toMatch(/tools\/dist\/cli\.js/u);
    });

    it('root scripts and tool tests name a declared entry', async () => {
        const configs = await loadConfigs();
        const declared = allEntryNames(configs);
        const citations: string[] = [];
        const stale: string[] = [];

        const manifest: unknown = JSON.parse(read('package.json'));
        if (!isRecord(manifest) || !isRecord(manifest.scripts)) {
            throw new Error('package.json has no scripts object');
        }
        for (const [name, command] of Object.entries(manifest.scripts)) {
            if (typeof command !== 'string') {
                continue;
            }
            for (const match of command.matchAll(ENTRY_CITATION)) {
                const entry = match.groups === undefined ? undefined : match.groups.entry;
                if (entry === undefined) {
                    continue;
                }
                citations.push(`package.json script "${name}" -> ${entry}.js`);
                if (!declared.has(entry)) {
                    stale.push(`package.json script "${name}" -> tools/dist/${entry}.js`);
                }
            }
        }

        const testFiles = toolNames()
            .filter((tool) => hasPath(`tools/${tool}/tests`))
            .flatMap((tool) => listFiles(`tools/${tool}/tests`));
        for (const file of testFiles) {
            for (const match of read(file).matchAll(ENTRY_CITATION)) {
                const entry = match.groups === undefined ? undefined : match.groups.entry;
                if (entry === undefined) {
                    continue;
                }
                citations.push(`${file} -> ${entry}.js`);
                if (!declared.has(entry)) {
                    stale.push(`${file} -> tools/dist/${entry}.js`);
                }
            }
        }

        expect(citations.length, 'no tools/dist/<entry>.js citation found').toBeGreaterThan(0);
        expect(stale).toEqual([]);
    });
});
