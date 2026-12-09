/**
`tmp/` is the documented home for probes and gate records (`agent_memory/build.md` "Windows tooling
traps"). It is gitignored, so it is outside `treeFingerprint()`, and a partner's live probe must not
redden another agent's `verify`. Every assertion is path-based: they need no probe file of their own
and read what each tool would do with a `tmp/` path.
*/
import { execFileSync } from 'node:child_process';
import path from 'node:path';

import { ESLint } from 'eslint';
import { getFileInfo } from 'prettier';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('the root text gates ignore tmp/', () => {
    // The flat config loads the whole `@repo/eslint-config` graph; under the parallel `verify`
    // phase that can take longer than vitest's 5 s default, so this case carries its own budget.
    it('the root ESLint config ignores a tmp/ path', { timeout: 30_000 }, async () => {
        expect(await new ESLint({ cwd: ROOT }).isPathIgnored('tmp/probe.mjs')).toBe(true);
    });

    it('the root Prettier config ignores a tmp/ path through .prettierignore', async () => {
        const info = await getFileInfo(path.join(ROOT, 'tmp/probe.mjs'), {
            ignorePath: [path.join(ROOT, '.prettierignore')],
        });

        expect(info.ignored).toBe(true);
    });

    it('the root Prettier config ignores only the root tmp/, not a nested tmp/ path', async () => {
        const info = await getFileInfo(path.join(ROOT, 'apps/test-pyramid/tmp/probe.mjs'), {
            ignorePath: [path.join(ROOT, '.prettierignore')],
        });

        expect(info.ignored).toBe(false);
    });
});

describe('the root text gates ignore hand-maintained agent scratch files', () => {
    it.each(['useful_tests.md', 'useful_risks.md'])(
        'the root Prettier config ignores %s through .prettierignore',
        async (file) => {
            const info = await getFileInfo(path.join(ROOT, file), {
                ignorePath: [path.join(ROOT, '.prettierignore')],
            });

            expect(info.ignored).toBe(true);
        }
    );

    it.each(['useful_tests.md', 'useful_risks.md'])(
        'git check-ignore treats %s as ignored, so check-result cannot list it',
        (file) => {
            expect(() =>
                execFileSync('git', ['check-ignore', '--quiet', file], { cwd: ROOT })
            ).not.toThrow();
        }
    );
});

/**
 The broad `.github/**` ignores are safe only while `.github` holds zero tracked files. The runtime
 is ignored by its own nested `.gitignore`, which ESLint, Knip and Prettier do not read, so each
 tool carries its own broad entry. These cases pin that premise: a tracked `.github/**` file reds
 the `git ls-files` case, and a dropped ESLint/Prettier entry reds its path case.
 */
describe('the root text gates ignore the external .github runtime', () => {
    const GUARD = '.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs';

    it('the root ESLint config ignores the runtime path', { timeout: 30_000 }, async () => {
        expect(await new ESLint({ cwd: ROOT }).isPathIgnored(GUARD)).toBe(true);
    });

    it('the root Prettier config ignores the runtime path through .prettierignore', async () => {
        const info = await getFileInfo(path.join(ROOT, GUARD), {
            ignorePath: [path.join(ROOT, '.prettierignore')],
        });

        expect(info.ignored).toBe(true);
    });

    it('.github holds zero tracked files, so the broad ignore hides no source', () => {
        const tracked = execFileSync('git', ['ls-files', '.github'], {
            cwd: ROOT,
            encoding: 'utf8',
        });

        expect(tracked.trim()).toBe('');
    });
});
