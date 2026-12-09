/**
 * RISK-tool-build-03 — the `serve` CLI is handed the root and port the script promises.
 *
 * The two script strings no gate run exercises: `pnpm serve` passes no argument (the site's `dist`
 * on 8080) and each app's `serve:web` passes `dist/web 8080`. The parser cases prove those
 * arguments, the site and GUI suites prove the built server serves each root, so pinning the
 * strings here closes the seam between them without spawning a second server.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const repositoryRoot = path.resolve(import.meta.dirname, '../../../..');

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

async function readScripts(relative: string): Promise<Record<string, string>> {
    const packageJson: unknown = JSON.parse(
        await readFile(path.join(repositoryRoot, relative), 'utf8')
    );
    if (!isRecord(packageJson) || !isRecord(packageJson.scripts)) {
        throw new TypeError(`${relative} declares no scripts`);
    }
    const scripts: Record<string, string> = {};
    for (const [name, command] of Object.entries(packageJson.scripts)) {
        if (typeof command !== 'string') {
            throw new TypeError(`${relative} script ${name} is not a string`);
        }
        scripts[name] = command;
    }
    return scripts;
}

describe('RISK-tool-build-03 the serve scripts pass the documented arguments', () => {
    it('runs the built server with no arguments from the repo root', async () => {
        const scripts = await readScripts('package.json');

        expect(scripts.serve).toBe('pnpm run build:tools && node tools/build/dist/serve.js');
    });

    it.each(['shift-left-right', 'test-automation-mindsets', 'test-pyramid'])(
        'serves %s dist/web on 8080',
        async (app) => {
            const scripts = await readScripts(`apps/${app}/package.json`);

            expect(scripts['serve:web']).toBe(
                'pnpm -w run build:tools && node ../../tools/build/dist/serve.js dist/web 8080'
            );
        }
    );
});
