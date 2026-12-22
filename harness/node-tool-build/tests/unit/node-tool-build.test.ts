/**
 * RISK-harness-node-tool-build-01 — `defineNodeToolBuild()` emits a stable Node CLI bundle.
 *
 * The factory is what every Node CLI build config uses; a wrong format, target or hashed entry
 * name means a built CLI cannot be spawned by name. This pins the returned configs themselves.
 */
import type { OutExtensionContext, UserConfig } from 'tsdown';

import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'tsdown';
import { describe, expect, it } from 'vitest';

import { defineNodeToolBuild, HARNESS_OUT_DIR } from '../../src/index';

// The factory ignores its context; a real shape keeps the call type-safe instead of casting.
const OUT_EXTENSION_CONTEXT: OutExtensionContext = { options: {}, format: 'es' };

const expectSelfContainedConfig = (config: UserConfig): void => {
    expect(config.format).toBe('esm');
    expect(config.platform).toBe('node');
    expect(config.target).toBe('node22');
    expect(config.minify).toBe(false);
    expect(config.dts).toBe(false);
    expect(config.outputOptions).toEqual({ codeSplitting: false });
    const { deps } = config;
    if (deps === undefined) {
        throw new TypeError('deps is missing');
    }
    expect(typeof deps.alwaysBundle).toBe('function');
    expect(deps.onlyBundle).toBe(false);
    const extensions = config.outExtensions;
    if (extensions === undefined) {
        throw new Error('outExtensions is missing');
    }
    expect(extensions(OUT_EXTENSION_CONTEXT)).toEqual({ js: '.js' });
};

describe('RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles', () => {
    it('returns one self-contained ESM node22 config in the array with no minify, dts or content hash', () => {
        const configs = defineNodeToolBuild({ entries: { gate: 'src/gate.ts' } });

        expect(configs).toHaveLength(1);
        const [config] = configs;
        expect(config.entry).toEqual({ gate: 'src/gate.ts' });
        expect(config.outDir).toBe('dist');
        expect(config.clean).toBe(false);
        expectSelfContainedConfig(config);
    });

    it('passes the shared harness/dist output folder to every config', () => {
        const configs = defineNodeToolBuild({
            entries: { gate: 'src/gate.ts', verify: 'src/verify.ts' },
            outDir: HARNESS_OUT_DIR,
        });

        expect(HARNESS_OUT_DIR).toBe('../../harness/dist');
        for (const config of configs) {
            expect(config.outDir).toBe(HARNESS_OUT_DIR);
            expectSelfContainedConfig(config);
        }
    });

    it('never cleans a shared output', () => {
        const configs = defineNodeToolBuild({
            entries: { gate: 'src/gate.ts', verify: 'src/verify.ts' },
            outDir: 'out',
        });

        expect(configs).toHaveLength(2);
        expect(configs.map((config) => config.entry)).toEqual([
            { gate: 'src/gate.ts' },
            { verify: 'src/verify.ts' },
        ]);
        expect(configs.map((config) => config.clean)).toEqual([false, false]);

        for (const config of configs) {
            expect(config.outDir).toBe('out');
            expectSelfContainedConfig(config);
        }
    });
});

const PROBE_DEPENDENCY = 'probe-runtime-dep';
const IMPORTER = '/repo/member/src/entry.ts';

const alwaysBundlePredicate = (config: UserConfig) => {
    const { alwaysBundle } = config.deps ?? {};
    if (typeof alwaysBundle !== 'function') {
        throw new TypeError('deps.alwaysBundle is not a predicate');
    }
    return alwaysBundle;
};

const writeRuntimeDependencyFixture = async (root: string): Promise<void> => {
    const files: readonly (readonly [string, string])[] = [
        ['package.json', JSON.stringify({ type: 'module' })],
        [
            'member/package.json',
            JSON.stringify({
                name: 'probe-member',
                private: true,
                type: 'module',
                dependencies: { [PROBE_DEPENDENCY]: '1.0.0' },
            }),
        ],
        [
            'member/src/entry.ts',
            `import { message } from '${PROBE_DEPENDENCY}';\n\nexport const result = message;\n`,
        ],
        [
            `member/node_modules/${PROBE_DEPENDENCY}/package.json`,
            JSON.stringify({
                name: PROBE_DEPENDENCY,
                version: '1.0.0',
                type: 'module',
                main: 'index.js',
            }),
        ],
        [
            `member/node_modules/${PROBE_DEPENDENCY}/index.js`,
            "export const message = 'from-probe-runtime-dep';\n",
        ],
    ];

    for (const [relative, content] of files) {
        const target = path.join(root, relative);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content, 'utf8');
    }
};

describe('RISK-harness-node-tool-build-08 runtime dependencies are bundled into the shared output', () => {
    it('returns configs whose deps.alwaysBundle bundles bare packages and excludes builtins, paths and virtual ids', () => {
        const configs = defineNodeToolBuild({
            entries: { gate: 'src/gate.ts', verify: 'src/verify.ts' },
            outDir: HARNESS_OUT_DIR,
        });

        expect(configs.length).toBeGreaterThan(0);
        for (const config of configs) {
            const alwaysBundle = alwaysBundlePredicate(config);
            for (const id of [
                'purgecss',
                '@scope/pkg',
                'purgecss/lib/index.js',
                '@scope/pkg/subpath',
            ]) {
                expect(alwaysBundle(id, IMPORTER), id).toBe(true);
            }
            for (const id of [
                'node:fs',
                'fs',
                'node:test',
                'path',
                './local',
                '../parent',
                '/absolute/path',
                path.resolve('absolute.ts'),
                '\0virtual:module',
                '#internal',
                'data:text/javascript,export const x = 1;',
            ]) {
                expect(alwaysBundle(id, IMPORTER), id).toBe(false);
            }
        }
    });

    it('loads a built entry with a runtime dependency from a shared output folder with no member node_modules beside it', async () => {
        const root = await mkdtemp(path.join(tmpdir(), 'node-tool-build-'));
        try {
            await writeRuntimeDependencyFixture(root);
            const memberDir = path.join(root, 'member');
            const [config] = defineNodeToolBuild({
                entries: { probe: 'src/entry.ts' },
                outDir: '../shared',
            });
            if (config === undefined) {
                throw new Error('defineNodeToolBuild returned no config');
            }

            await build(
                Object.assign(config, {
                    cwd: memberDir,
                    config: false,
                    logLevel: 'silent' as const,
                })
            );

            const sharedDir = path.join(root, 'shared');
            const entryPath = path.join(sharedDir, 'probe.js');
            expect(existsSync(entryPath), 'built entry exists').toBe(true);
            expect(
                existsSync(path.join(sharedDir, 'node_modules')),
                'shared has no node_modules'
            ).toBe(false);
            const resolveFromShared = createRequire(path.join(sharedDir, 'package.json')).resolve;
            expect(() => resolveFromShared(PROBE_DEPENDENCY)).toThrow(
                `Cannot find module '${PROBE_DEPENDENCY}'`
            );

            const loaded: unknown = await import(pathToFileURL(entryPath).href);
            expect(loaded).toMatchObject({ result: 'from-probe-runtime-dep' });

            await build(
                Object.assign(config, {
                    deps: {},
                    outDir: '../externalised',
                    cwd: memberDir,
                    config: false,
                    logLevel: 'silent' as const,
                })
            );
            const externalisedEntry = path.join(root, 'externalised', 'probe.js');
            await expect(import(pathToFileURL(externalisedEntry).href)).rejects.toMatchObject({
                code: 'ERR_MODULE_NOT_FOUND',
            });
        } finally {
            await rm(root, { recursive: true, force: true });
        }
    });
});
