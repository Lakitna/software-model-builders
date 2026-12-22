/**
 * RISK-tool-scaffold-03 — the scaffolder refuses what it must not write.
 *
 * `tools/builder-scaffold/src/builder-scaffold.ts` parses `process.argv` and scaffolds on
 * import, so this spec spawns its compiled entry instead of importing it; `pnpm test` builds the
 * product tool first. Each case runs against a throwaway fixture root holding `apps/` and
 * `site/index.html`, because the script reads and writes those relative to `cwd`; the template
 * directory resolves from the compiled entry in `tools/dist/` to the package's `template-builder/`,
 * so the real template is read. The
 * assertion is on the guard's own stderr, not only the exit code, so a module-resolution or type
 * crash cannot masquerade as a refusal.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../dist/builder-scaffold.js', import.meta.url));

/**
 * Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
 */
const fixture = { roots: [] as string[] };

async function makeRoot(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'builder-scaffold-'));
    fixture.roots.push(root);
    // The script reads `apps/` before it renders, so every fixture carries one even when it stays
    // empty; a case that needs an existing app declares its files below.
    await mkdir(path.join(root, 'apps'), { recursive: true });
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

function run(
    root: string,
    argument: string,
    ...flags: string[]
): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, 'builder', argument, ...flags], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: `${result.stdout}${result.stderr}` };
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('RISK-tool-scaffold-03 the scaffolder refuses a bad input', () => {
    it('refuses a name outside the lowercase-dash pattern', async () => {
        const root = await makeRoot({});

        const { exit, output } = run(root, 'Bad_Name');

        expect(exit).toBe(1);
        expect(output).toContain('lowercase letters, digits and dashes');
        expect(existsSync(path.join(root, 'apps', 'Bad_Name'))).toBe(false);
    });

    it('refuses an existing app directory', async () => {
        const root = await makeRoot({ 'apps/alpha/keep.txt': 'sentinel' });

        const { exit, output } = run(root, 'alpha');

        expect(exit).toBe(1);
        expect(output).toContain('already exists');
        expect(readFileSync(path.join(root, 'apps', 'alpha', 'keep.txt'), 'utf8')).toBe('sentinel');
    });

    it('writes nothing when a template does not render', async () => {
        // A malformed config at the fixture root makes the oxfmt CLI exit non-zero while the
        // template is rendered in memory, before any file is written. The real template is read,
        // so the problem is injected through the fixture, not by editing a tracked template.
        const root = await makeRoot({ '.oxfmtrc.json': '{' });

        const { exit, output } = run(root, 'alpha');

        expect(exit).toBe(1);
        expect(output).toContain('does not render cleanly');
        expect(existsSync(path.join(root, 'apps', 'alpha'))).toBe(false);
    });

    it('throws instead of splicing when the marker is missing', async () => {
        const index = '<!doctype html>\n<html><body></body></html>\n';
        const root = await makeRoot({ 'site/index.html': index });

        const { exit, output } = run(root, 'alpha');

        expect(exit).not.toBe(0);
        expect(output).toContain('insertion marker');
        expect(readFileSync(path.join(root, 'site', 'index.html'), 'utf8')).toBe(index);
        // The landing-card guard runs before any template write, so a missing marker leaves no
        // half-written app the retry would then refuse as "already exists".
        expect(existsSync(path.join(root, 'apps', 'alpha'))).toBe(false);
    });
});

describe('RISK-tool-scaffold-17 a dry run previews without writing', () => {
    it('previews every file and writes nothing', async () => {
        // A valid, marked landing page: the guard-intact run returns before reading it, and only the
        // mutation's fall-through needs it so the write can be caught. `agent_memory/` exists so the
        // fall-through reaches every write surface and exits 0 instead of throwing on a missing dir.
        const index = '<!doctype html>\n<html><body>\n    <!-- builders:end -->\n</body></html>\n';
        const root = await makeRoot({
            'site/index.html': index,
            'agent_memory/.keep': '',
        });

        const { exit, output } = run(root, 'alpha', '--dry-run');

        expect(exit).toBe(0);
        expect(output).toContain('Dry run: would scaffold apps/alpha');
        expect(output).toContain(`= ${path.join('apps', 'alpha', 'package.json')}`);
        expect(output).toContain('= agent_memory/alpha.md');
        expect(existsSync(path.join(root, 'apps', 'alpha'))).toBe(false);
        expect(existsSync(path.join(root, 'agent_memory', 'alpha.md'))).toBe(false);
        expect(readFileSync(path.join(root, 'site', 'index.html'), 'utf8')).toBe(index);
    });
});
