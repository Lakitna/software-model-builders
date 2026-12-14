/**
`pnpm gate:wait`'s launch: the root script runs the compiled `tools/gate/dist/wait-for-gate.js` that
the gate's own `build:tools` produces. It starts no build, so a wait started beside a live gate never
cleans or rewrites `tools/gate/dist/` and cannot delete the entry the gate is about to load.

Both cases read the manifests and the tool's single tsdown config; there is no wait-only build output.
No `RISK-*` citation: no ledger row exists for this failure (the gap is recorded in the Result).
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
    it('runs the compiled waiter, not a .ts source', async () => {
        const manifest: unknown = JSON.parse(await readFile(PACKAGE, 'utf8'));
        const command = readScripts(manifest)['gate:wait'] ?? '';

        expect(command).toBe('node tools/gate/dist/wait-for-gate.js');
        expect(command).not.toMatch(/\.ts\b/u);
        expect(command).not.toContain('build:tools');
    });

    it('starts no build that could clean the gate dist', async () => {
        const manifest: unknown = JSON.parse(await readFile(TOOL_PACKAGE, 'utf8'));
        const config = await readFile(TSDOWN_CONFIG, 'utf8');

        expect(readScripts(manifest)['build:wait']).toBeUndefined();
        expect(config).toContain("'wait-for-gate': 'src/wait-for-gate.ts'");
        expect(config).not.toContain('dist-wait');
        expect(config).not.toContain('outDir');
    });
});
