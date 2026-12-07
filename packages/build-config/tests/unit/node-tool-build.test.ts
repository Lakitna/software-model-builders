/**
 * RISK-pkg-buildcfg-10 — `defineNodeToolBuild()` emits a stable Node CLI bundle.
 *
 * The factory is what every `tools/*` package builds with; a wrong format, target or hashed entry
 * name means a built tool cannot be spawned by name. The bootstrap's `pnpm build:tools` only proves a
 * file appears, so this pins the returned config itself.
 */
import type { OutExtensionContext } from 'tsdown';

import { describe, expect, it } from 'vitest';

import { defineNodeToolBuild } from '../../src/tsdown';

// The factory ignores its context; a real shape keeps the call type-safe instead of casting.
const OUT_EXTENSION_CONTEXT: OutExtensionContext = { options: {}, format: 'es' };

describe('RISK-pkg-buildcfg-10 a tool build emits stable Node ESM bundles', () => {
    it('returns a plain ESM node22 config with no minify, dts or content hash', () => {
        const config = defineNodeToolBuild({ entries: { gate: 'src/gate.ts' } });

        expect(config.entry).toEqual({ gate: 'src/gate.ts' });
        expect(config.format).toBe('esm');
        expect(config.outDir).toBe('dist');
        expect(config.platform).toBe('node');
        expect(config.target).toBe('node22');
        expect(config.minify).toBe(false);
        expect(config.dts).toBe(false);
        expect(config.clean).toBe(true);
        expect(config.outExtensions?.(OUT_EXTENSION_CONTEXT)).toEqual({ js: '.js' });
    });

    it('honours outDir and keeps one entry per key', () => {
        const config = defineNodeToolBuild({
            entries: { gate: 'src/gate.ts', verify: 'src/verify.ts' },
            outDir: 'out',
        });

        expect(config.entry).toEqual({ gate: 'src/gate.ts', verify: 'src/verify.ts' });
        expect(config.outDir).toBe('out');
    });
});
