/**
 * RISK-harness-node-tool-build-01 — `defineNodeToolBuild()` emits a stable Node CLI bundle.
 *
 * The factory is what every Node CLI build config uses; a wrong format, target or hashed entry
 * name means a built CLI cannot be spawned by name. This pins the returned configs themselves.
 */
import type { OutExtensionContext, UserConfig } from 'tsdown';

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
