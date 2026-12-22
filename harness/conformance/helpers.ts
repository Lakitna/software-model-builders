/**
Helpers for the harness-conformance gates. The gates take no fixture: they read the real checkout,
the way `harness/conformance/tests/tool-dist.test.ts` does, because a manifest cannot be imported
under Node. Product-shape scanners live product-side in `tests/workspace/helpers.ts`.
*/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
Repository root, resolved from this file so the gates run from any working directory.
*/
export const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

/**
Read a repo-relative file as UTF-8 text.
*/
export function read(relativePath: string): string {
    return readFileSync(path.join(ROOT, relativePath), 'utf8');
}

/**
Whether a repo-relative file or directory exists.
*/
export function hasPath(relativePath: string): boolean {
    return existsSync(path.join(ROOT, relativePath));
}

/**
Every file under a repo-relative directory, recursively, as root-relative forward-slash paths.
*/
export function listFiles(relativeDirectory: string): string[] {
    return readdirSync(path.join(ROOT, relativeDirectory), { withFileTypes: true })
        .flatMap((entry) => {
            const child = `${relativeDirectory}/${entry.name}`;

            return entry.isDirectory() ? listFiles(child) : child;
        })
        .toSorted((left, right) => left.localeCompare(right));
}

/**
Every app under `apps/`, sorted.

An app is a workspace member, so its directory carries a `package.json`; a stray directory (an empty
leftover from a deleted scaffold, invisible to `git status`) is not an app. A member that has lost
its `src/` is named here instead of being left to `listFiles`' `ENOENT`, so every gate that iterates
the app list reddens with the app and the tier in the message. `root` is injectable so a test can
build its own `apps/` instead of mutating the real tree; `tier` labels the error for a gate that
calls the helper under another tier name.
*/
export function appNames(root: string = ROOT, tier = 'workspace'): string[] {
    const apps = path.join(root, 'apps');
    const names = readdirSync(apps, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(apps, name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));

    const broken = names.filter((name) => !existsSync(path.join(apps, name, 'src')));
    if (broken.length > 0) {
        throw new Error(`the ${tier} tier found apps with no src/: ${broken.join(', ')}`);
    }

    return names;
}

/**
Every package under `packages/`, sorted: a directory carrying `package.json`, so a stray directory
is not mistaken for a package. The mirror of `appNames()` without the `src/` requirement — a package
may be config-only, so a caller that walks sources guards on `hasPath('packages/<name>/src')`.
*/
export function packageNames(root: string = ROOT): string[] {
    const packages = path.join(root, 'packages');
    return readdirSync(packages, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(packages, name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
Every harness member under `harness/`, sorted: a directory carrying `package.json`, so the shared
`harness/dist/` output folder is not mistaken for a member. A harness member may be config-only, so a
caller that walks sources guards on `hasPath('harness/<name>/src')`.
*/
export function harnessNames(): string[] {
    return readdirSync(path.join(ROOT, 'harness'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(ROOT, 'harness', name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
Every tool under `tools/`, sorted. A tool is a workspace member, so its directory carries a
`package.json`; the manifest guard keeps a stray non-member directory under `tools/` from counting
as a tool. The mirror of `packageNames()`.
*/
export function toolNames(): string[] {
    const tools = path.join(ROOT, 'tools');
    if (!existsSync(tools)) {
        return [];
    }
    return readdirSync(tools, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(tools, name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
A gate's subject list, asserted non-empty at the point it is iterated. The list is discovered from
the tree, so an empty one means the gate would iterate nothing and pass vacuously; the throw names
the collection, which is what a reviewer needs to act on.
*/
export function nonEmpty<T>(items: readonly T[], what: string): T[] {
    if (items.length === 0) {
        throw new Error(`the workspace tier found no ${what}`);
    }

    return [...items];
}

/**
The quote characters a scan tracks, so a separator inside a string literal cannot be read as the
source's own.
*/
const QUOTES = new Set(['"', "'", '`']);

/**
Skip the string literal whose opening quote is at `start`, returning the index after its closing
quote (or the end of the source when it never closes). With `isBlankStrings` the contents are
blanked in `characters` — escapes included — while the quote delimiters survive, so a call quoted in
a literal is not read as a call. A template literal is treated as one string, which is all these
gates need.
*/
function skipString(
    characters: string[],
    source: string,
    start: number,
    isBlankStrings: boolean
): number {
    const quote = source[start];
    let index = start + 1;

    while (index < source.length) {
        const character = source[index];

        if (character === '\\') {
            if (isBlankStrings) {
                characters[index] = ' ';
                if (index + 1 < source.length && source[index + 1] !== '\n') {
                    characters[index + 1] = ' ';
                }
            }
            index += 2;
            continue;
        }

        if (character === quote) {
            return index + 1;
        }

        if (isBlankStrings && character !== '\n') {
            characters[index] = ' ';
        }

        index += 1;
    }

    return index;
}

/**
The text with every comment blanked out, character for character, so an index in the result is the
same index in the source and a `styles:` that only appears in a comment is not text at all. Quotes
are tracked, so a `//` inside a string literal (a URL, a glob) survives; with `isBlankStrings` the
string contents are blanked too, so a call quoted in a literal is not read as a call.
*/
export function withoutComments(source: string, isBlankStrings = false): string {
    const characters = source.split('');
    let index = 0;

    while (index < source.length) {
        const character = source[index];

        if (QUOTES.has(character)) {
            index = skipString(characters, source, index, isBlankStrings);
            continue;
        }

        if (character === '/' && source[index + 1] === '/') {
            while (index < source.length && source[index] !== '\n') {
                characters[index] = ' ';
                index += 1;
            }
            continue;
        }

        if (character === '/' && source[index + 1] === '*') {
            characters[index] = ' ';
            characters[index + 1] = ' ';
            index += 2;

            while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
                if (source[index] !== '\n') {
                    characters[index] = ' ';
                }
                index += 1;
            }

            if (index < source.length) {
                characters[index] = ' ';
                characters[index + 1] = ' ';
                index += 2;
            }
            continue;
        }

        index += 1;
    }

    return characters.join('');
}
