/**
`tmp/` is the documented home for probes and gate records (`agent_memory/build.md` "Windows tooling
traps"). It is gitignored, so it is outside `treeFingerprint()`, and a partner's live probe must not
redden another agent's `verify`. Every oxfmt assertion copies the root `.oxfmtrc.json` into a
throwaway root holding the probe path and runs the real CLI there, so the config's ignore patterns
are exercised without a probe file in the checkout.
*/
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { ESLint } from 'eslint';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OXFMT_BIN = path.join(
    path.dirname(createRequire(import.meta.url).resolve('oxfmt/package.json')),
    'bin/oxfmt'
);
// oxfmt's `--check` exit for a path all its ignore rules exclude, and for one with format issues.
const CHECK_IGNORED = 2;
const CHECK_ISSUES = 1;

const fixtureRoots: string[] = [];

afterEach(() => {
    for (const root of fixtureRoots.splice(0)) {
        rmSync(root, { recursive: true, force: true });
    }
});

function makeOxfmtRoot(files: readonly string[]): string {
    const root = mkdtempSync(path.join(tmpdir(), 'root-ignores-'));
    fixtureRoots.push(root);
    copyFileSync(path.join(ROOT, '.oxfmtrc.json'), path.join(root, '.oxfmtrc.json'));
    for (const file of files) {
        const target = path.join(root, file);
        mkdirSync(path.dirname(target), { recursive: true });
        writeFileSync(target, 'const probe = {a:1};\n');
    }
    return root;
}

function checkOxfmt(root: string, file: string): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [OXFMT_BIN, '--check', file], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: `${result.stdout}${result.stderr}` };
}

describe('the root text gates ignore tmp/', () => {
    // The flat config loads the whole `@repo/eslint-config` graph; under the parallel `verify`
    // phase that can take longer than vitest's 5 s default, so this case carries its own budget.
    it('the root ESLint config ignores a tmp/ path', { timeout: 30_000 }, async () => {
        expect(await new ESLint({ cwd: ROOT }).isPathIgnored('tmp/probe.mjs')).toBe(true);
    });

    it('the root oxfmt config ignores a tmp/ path', () => {
        const root = makeOxfmtRoot(['tmp/probe.mjs']);

        const { exit, output } = checkOxfmt(root, 'tmp/probe.mjs');

        expect(exit).toBe(CHECK_IGNORED);
        expect(output).toContain('excluded by ignore rules');
    });

    it('the root oxfmt config ignores only the root tmp/, not a nested tmp/ path', () => {
        const root = makeOxfmtRoot(['apps/test-pyramid/tmp/probe.mjs']);

        const { exit } = checkOxfmt(root, 'apps/test-pyramid/tmp/probe.mjs');

        expect(exit).toBe(CHECK_ISSUES);
    });
});

/**
 The broad `.github/**` ignores are safe only while `.github` holds zero tracked files. The runtime
 is ignored by its own nested `.gitignore`, which ESLint, Knip and oxfmt do not read, so each tool
 carries its own broad entry. These cases pin that premise: a tracked `.github/**` file reds the
 `git ls-files` case, and a dropped ESLint/oxfmt entry reds its path case.
 */
describe('the root text gates ignore the external .github runtime', () => {
    const GUARD = '.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs';

    it('the root ESLint config ignores the runtime path', { timeout: 30_000 }, async () => {
        expect(await new ESLint({ cwd: ROOT }).isPathIgnored(GUARD)).toBe(true);
    });

    it('the root oxfmt config ignores the runtime path', () => {
        const root = makeOxfmtRoot([GUARD]);

        const { exit, output } = checkOxfmt(root, GUARD);

        expect(exit).toBe(CHECK_IGNORED);
        expect(output).toContain('excluded by ignore rules');
    });

    it('.github holds zero tracked files, so the broad ignore hides no source', () => {
        const tracked = execFileSync('git', ['ls-files', '.github'], {
            cwd: ROOT,
            encoding: 'utf8',
        });

        expect(tracked.trim()).toBe('');
    });
});
