/**
Per-case throwaway repositories for the `tree-state` specs.

Every case gets its own copy of the committed fixture repository under the OS temp directory, so a
mutation in one case cannot reach another and each case removes its own root on finish. The
per-worker template is built once and copied per case; independent cases pass their repository
root explicitly to every reader, and only the dedicated serial default-root spec's cases call
`enter()` to prove the omitted-root contract, with cleanup restoring the previous cwd before
removing their repository. A second repository with different committed content is built on demand
by the root-parameterised cases.
*/
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { TestContext } from 'vitest';

const gitAt = (root: string, arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: root, encoding: 'utf8' });

/**
The committed file shape every case starts from, matching the original shared fixture:
tracked `tracked.txt` already dirty, `.gitignore`, `nested/café.txt`, `agent_memory/note.md`, and
the `tmp/` exclude rule.
*/
const buildTemplate = async (): Promise<string> => {
    const directory = await mkdtemp(path.join(tmpdir(), 'tree-state-template-'));
    gitAt(directory, ['init', '--quiet']);
    // Deterministic on every machine: no line-ending rewriting, and non-ASCII paths are quoted, so
    // the `café.txt` case really exercises git's display escaping.
    gitAt(directory, ['config', 'core.autocrlf', 'false']);
    gitAt(directory, ['config', 'core.quotePath', 'true']);
    await writeFile(path.join(directory, 'tracked.txt'), 'one\n');
    // A committed ignore rule, so the ignored-file case pins `--exclude-standard` rather than
    // the absence of any ignore file.
    await writeFile(path.join(directory, '.gitignore'), 'ignored.txt\n');
    // A tracked nested non-ASCII path: git prints it POSIX-separated and raw, so a key normalised to a
    // backslash or read as git's quoted display text names no file on disk. Clean, so the status and
    // untracked parts of the coarse tree do not move. `write()` creates no parent, so `mkdir` first.
    await mkdir(path.join(directory, 'nested'));
    await writeFile(path.join(directory, 'nested', 'café.txt'), 'a');
    // A committed memory file: clean tracked content under `agent_memory/`, so the exclusion cases
    // exercise tracked, staged and untracked memory writes without moving the clean fixture's value.
    await mkdir(path.join(directory, 'agent_memory'));
    await writeFile(path.join(directory, 'agent_memory', 'note.md'), 'memory\n');
    // The real checkout ignores `tmp/`; the tracked `.gitignore` stays as it is so the `treeFingerprint`
    // literal case keeps its value, and `--exclude-standard` reads this exclude rule the same way.
    await writeFile(path.join(directory, '.git', 'info', 'exclude'), 'tmp/\n');
    gitAt(directory, [
        'add',
        'tracked.txt',
        '.gitignore',
        'nested/café.txt',
        'agent_memory/note.md',
    ]);
    gitAt(directory, [
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
    // Already dirty before the readings, which is the case the old field could not see.
    await writeFile(path.join(directory, 'tracked.txt'), 'one changed\n');
    return directory;
};

let template: Promise<string> | undefined;

const repositoryTemplate = async (): Promise<string> => {
    template ??= buildTemplate();
    const resolved = await template;
    return resolved;
};

/** Build the spec file's template once, before its first case. */
export const prepareRepositoryTemplate = async (): Promise<void> => {
    await repositoryTemplate();
};

/** Remove the spec file's template after its last case. */
export const releaseRepositoryTemplate = async (): Promise<void> => {
    const pending = template;
    template = undefined;
    if (pending !== undefined) {
        await rm(await pending, { recursive: true, force: true });
    }
};

export interface Repository {
    readonly root: string;
    git(arguments_: string[]): string;
    write(relativePath: string, content: string): Promise<void>;
    remove(relativePath: string): Promise<void>;
    /** Point the process cwd at this case's repository for the serial default-root spec only. */
    enter(): void;
}

/**
A fresh throwaway repository for one case, copied from the committed template. The parent directory
and root are unique per case, and the case's `context.onTestFinished` restores the cwd (if `enter()`
was called) before removing the parent, so a failing case still cleans up after itself and a
concurrent sibling's teardown cannot remove this case's root. The hook is registered before the
copy so a failed copy removes the parent too.
*/
export const createRepository = async (context: TestContext): Promise<Repository> => {
    const source = await repositoryTemplate();
    const parent = await mkdtemp(path.join(tmpdir(), 'tree-state-'));
    let previous: string | undefined;
    context.onTestFinished(async () => {
        if (previous !== undefined) {
            process.chdir(previous);
        }
        await rm(parent, { recursive: true, force: true });
    });
    const root = path.join(parent, 'repo');
    await cp(source, root, { recursive: true });
    return {
        root,
        git: (arguments_) => gitAt(root, arguments_),
        write: async (relativePath, content) => {
            await writeFile(path.join(root, relativePath), content);
        },
        remove: async (relativePath) => {
            await rm(path.join(root, relativePath), { force: true });
        },
        enter: () => {
            previous = process.cwd();
            process.chdir(root);
        },
    };
};

/**
A second throwaway repository, built outside the fixture with its own content, so a
root-parameterised case can pass a `root` whose answer differs from the fixture `cwd`: a reader that
ignored `root` would return the fixture's paths and red there instead of passing on two equal maps.
`tracked` paths are committed; the rest stay untracked for the `changedFiles` case.
*/
export const createSecondRepository = async (
    files: Record<string, string>,
    tracked: string[] = []
): Promise<string> => {
    const directory = await mkdtemp(path.join(tmpdir(), 'tree-state-second-'));
    gitAt(directory, ['init', '--quiet']);
    // No line-ending rewriting, so the committed content is byte-identical on every machine.
    gitAt(directory, ['config', 'core.autocrlf', 'false']);
    for (const [file, content] of Object.entries(files)) {
        await writeFile(path.join(directory, file), content);
    }
    if (tracked.length > 0) {
        gitAt(directory, ['add', ...tracked]);
    }
    gitAt(directory, [
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '--allow-empty',
        '-m',
        'init',
    ]);
    return directory;
};
