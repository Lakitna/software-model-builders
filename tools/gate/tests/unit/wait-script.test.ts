/**
`pnpm gate:wait`'s launch: the root script runs the compiled `tools/dist/wait-for-gate.js` that
the gate's own `build:tools` produces in the shared, non-destructive folder. It starts no build, so a
wait started beside a live gate never cleans or rewrites `tools/dist/` and cannot delete the entry
the gate is about to load.

Both cases read the manifests and the tool's single tsdown config; there is no wait-only build output.

Covers `RISK-tool-gate-25` (root `gate:wait` runs the compiled waiter from the shared folder) and
`RISK-tool-gate-26` (the waiter starts no build and has no separate output).
*/
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const PACKAGE = fileURLToPath(new URL('../../../../package.json', import.meta.url));
const TOOL_PACKAGE = fileURLToPath(new URL('../../package.json', import.meta.url));
const TSDOWN_CONFIG = fileURLToPath(new URL('../../tsdown.config.ts', import.meta.url));

/**
A `package.json`'s scripts, dropping any value that is not a string so no assertion is needed.
*/
function readScripts(manifest: unknown): Record<string, string> {
    const scripts: Record<string, string> = {};
    if (typeof manifest !== 'object' || manifest === null || !('scripts' in manifest)) {
        return scripts;
    }
    const candidate: unknown = manifest.scripts;
    if (typeof candidate !== 'object' || candidate === null) {
        return scripts;
    }
    for (const [name, command] of Object.entries(candidate)) {
        if (typeof command === 'string') {
            scripts[name] = command;
        }
    }
    return scripts;
}

describe('gate:wait launch', () => {
    it('runs the compiled waiter from the shared folder', async () => {
        const manifest: unknown = JSON.parse(await readFile(PACKAGE, 'utf8'));
        const command = readScripts(manifest)['gate:wait'] ?? '';

        expect(command).toBe('node tools/dist/wait-for-gate.js');
        expect(command).not.toMatch(/\.ts\b/u);
        expect(command).not.toContain('build:tools');
    });

    it('starts no build and has no separate output', async () => {
        const manifest: unknown = JSON.parse(await readFile(TOOL_PACKAGE, 'utf8'));
        const config = await readFile(TSDOWN_CONFIG, 'utf8');

        expect(readScripts(manifest)['build:wait']).toBeUndefined();
        expect(config).toContain("'wait-for-gate': 'src/wait-for-gate.ts'");
        expect(config).toContain("outDir: '../../tools/dist'");
        expect(config).not.toContain('dist-wait');
    });
});
