/**
`RISK-harness-conformance-13` - the verify gate runs a secret scan.

The root `verify:secrets` script invokes the installed `secretlint` CLI over the whole non-gitignored
tree through `.secretlintrc.json`, and the `checks` phase of `verify.ts` runs it beside the other
read-only tasks. The effectiveness case spawns the same installed CLI so a wiring-only change cannot
pass with a scanner that misses a secret or rejects a clean file.
*/
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { read, ROOT } from '../helpers';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
The installed CLI entry, resolved from the root manifest instead of a `pnpm` spawn, so the test
runs the same binary the root `verify:secrets` script does.
*/
const requireFromRoot = createRequire(path.join(ROOT, 'package.json'));
const secretlintManifest = requireFromRoot.resolve('secretlint/package.json');
const SECRETLINT_BIN = path.join(path.dirname(secretlintManifest), 'bin', 'secretlint.js');

/**
A non-dummy token shape (`npm_` plus 36 mixed characters) so secretlint's dummy-value filter does
not drop the fixture before the rule sees it. The prefix and body stay separate in this source so
the repository's own scan does not flag the fixture literal.
*/
const TOKEN_BODY = '9fK2mQ7xR4tV8zL1pW6yB3nH5jD0sG2aE7uC';
const SECRET_FIXTURE = `token = ${['npm', TOKEN_BODY].join('_')}\n`;
const CLEAN_FIXTURE = 'hello world\n';

function runSecretlint(file: string): { status: number | null; output: string } {
    const result = spawnSync(process.execPath, [SECRETLINT_BIN, file], {
        cwd: ROOT,
        encoding: 'utf8',
    });
    return {
        status: result.status,
        output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
    };
}

describe('RISK-harness-conformance-13 the verify gate runs a secret scan', () => {
    it('root script, verify plan and secretlint config wire the secret scan', () => {
        const manifest: unknown = JSON.parse(read('package.json'));
        if (!isRecord(manifest) || !isRecord(manifest.scripts)) {
            throw new Error('package.json has no scripts object');
        }
        const script = manifest.scripts['verify:secrets'];

        expect(typeof script, 'root package.json has no verify:secrets script').toBe('string');
        if (typeof script === 'string') {
            expect(script).toMatch(/\bsecretlint\b/u);
        }

        const verifySource = read('harness/gate/src/verify.ts');
        const checksStart = verifySource.indexOf("name: 'checks'");
        const productChecksStart = verifySource.indexOf("name: 'product-checks'");
        expect(checksStart, 'verify.ts has no checks phase').toBeGreaterThan(-1);
        expect(productChecksStart, 'verify.ts has no product-checks phase').toBeGreaterThan(
            checksStart
        );
        const checksPhase = verifySource.slice(checksStart, productChecksStart);
        expect(checksPhase).toMatch(
            /\{\s*name:\s*'verify:secrets',\s*command:\s*'pnpm verify:secrets'\s*\}/u
        );

        const config: unknown = JSON.parse(read('.secretlintrc.json'));
        if (!isRecord(config) || !Array.isArray(config.rules)) {
            throw new Error('.secretlintrc.json has no rules array');
        }
        const ids = config.rules
            .filter(isRecord)
            .map((rule) => rule.id)
            .filter((id): id is string => typeof id === 'string');
        expect(ids).toContain('@secretlint/secretlint-rule-preset-recommend');
    });

    it('the installed secretlint CLI rejects a secret fixture and passes a clean file', () => {
        const directory = mkdtempSync(path.join(tmpdir(), 'secretlint-scan-'));
        try {
            const secretFile = path.join(directory, 'secret.txt');
            const cleanFile = path.join(directory, 'clean.txt');
            writeFileSync(secretFile, SECRET_FIXTURE, 'utf8');
            writeFileSync(cleanFile, CLEAN_FIXTURE, 'utf8');

            const secret = runSecretlint(secretFile);
            expect(secret.status, `secret fixture should fail:\n${secret.output}`).not.toBe(0);
            expect(secret.output).toContain('secret.txt');

            const clean = runSecretlint(cleanFile);
            expect(clean.status, `clean fixture should pass:\n${clean.output}`).toBe(0);
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });
});
