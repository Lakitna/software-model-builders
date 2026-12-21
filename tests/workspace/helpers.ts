/**
Helpers for the workspace conformance gates. The gates take no fixture: they read the real apps, the
way `tests/workspace/contract/app-meta.test.ts` does, because a manifest cannot be
imported under Node (it reaches browser code). The one remaining fixture under
`tests/workspace/fixtures/`, `styles-spread.txt`, is the scanner's contract in `helpers.test.ts`, not
a gate's.
*/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STYLE_MENU } from '@repo/styles';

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
A file inside an app, named in the throw when it does not exist. The files a gate reads beyond
`appNames()` (`tsconfig.json`, `tests/tsconfig.json`, `tsdown.config.ts`, `src/builder.ts`,
`src/styles.css`) need their own named throw, because `src/` may exist while one of them is gone.
*/
export function appFile(app: string, ...segments: string[]): string {
    const file = path.join(ROOT, 'apps', app, ...segments);
    if (!existsSync(file)) {
        throw new Error(`${app} has no ${segments.join('/')}`);
    }

    return file;
}

/**
Every directory under `packages/`, sorted. The mirror of `appNames()` for the product runtime
tier; a caller that walks sources guards on `hasPath('<package>/src')`.
*/
export function packageNames(): string[] {
    return readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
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
Every tool under `tools/`, sorted. A tool is a CLI workspace member, so its directory carries a
`package.json`; the manifest guard keeps a stray non-member directory under `tools/` from counting
as a tool. The mirror of `packageNames()`.
*/
export function toolNames(): string[] {
    return readdirSync(path.join(ROOT, 'tools'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(ROOT, 'tools', name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));
}

/**
A file inside a tool, named in the throw when it does not exist.
*/
export function toolFile(tool: string, ...segments: string[]): string {
    const file = path.join(ROOT, 'tools', tool, ...segments);
    if (!existsSync(file)) {
        throw new Error(`${tool} has no ${segments.join('/')}`);
    }

    return file;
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
The seven style ids, in the order every registry lists them.

Read from the shared `STYLE_MENU`: the gates measure the apps against the same constant the apps
themselves read, so a fourth look added there is a fourth look every app must ship.
*/
export const STYLE_IDS: readonly string[] = STYLE_MENU;

/**
The registry identifier for each id, in the same order (`de-stijl` → `deStijlStyle`).
*/
export const STYLE_IDENTIFIERS: readonly string[] = STYLE_MENU.map((id) => {
    const [head, ...rest] = id.split('-');
    const tail = rest.map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join('');

    return `${head}${tail}Style`;
});

/**
The entries of an app's `BY_ID` style table, in source order — the table `STYLE_MENU.map` reads.
Sliced from the object body, not the whole file: the imports above it list the same identifiers
alphabetically, so a whole-file scan would read the import order instead of the registry order.
`undefined` when the app has no registry table (a freshly scaffolded builder keeps one style in
`style.ts`).
*/
export function registryIdentifiers(app: string): string[] | undefined {
    const file = `apps/${app}/src/styles/index.ts`;
    if (!hasPath(file)) {
        return undefined;
    }

    const text = read(file);
    const start = text.indexOf('const BY_ID');
    if (start === -1) {
        return undefined;
    }

    const body = text.slice(text.indexOf('{', start), text.indexOf('}', start));

    return body.match(/\b\w+Style\b/gu) ?? [];
}

/**
The style ids an app registers, in registry order. An identifier the shared order cannot resolve is
returned as written, so the caller's assertion still shows the offending entry.
*/
export function registryIds(app: string): string[] {
    return (registryIdentifiers(app) ?? []).map((identifier) => {
        const index = STYLE_IDENTIFIERS.indexOf(identifier);

        return index === -1 ? identifier : STYLE_IDS[index];
    });
}

/**
The style ids an app declares, in declared order. A shipped builder owns a registry
(`src/styles/index.ts`), so its ids are `registryIds`; a freshly scaffolded builder keeps one
`classic` seed in `src/style.ts` and no `styles/` directory, so the keys of that file's `BY_ID` table
are what it declares. Sliced from the object body exactly as `registryIdentifiers` slices a registry,
so a whole-file scan cannot read a type parameter or an import.
*/
export function declaredStyleIds(app: string): string[] {
    if (hasPath(`apps/${app}/src/styles/index.ts`)) {
        return registryIds(app);
    }

    const file = `apps/${app}/src/style.ts`;
    if (!hasPath(file)) {
        return [];
    }

    const text = read(file);
    const start = text.indexOf('const BY_ID');
    if (start === -1) {
        return [];
    }

    const body = text.slice(text.indexOf('{', start), text.indexOf('}', start));

    return body.match(/[a-z][a-z\d]*(?:-[a-z\d]+)*\b(?=\s*:)/gu) ?? [];
}

/**
The text between the bracket at `openIndex` and its matching close, exclusive, or `undefined` when
the brackets do not balance. Lets a gate slice one argument out of a call instead of scanning a
whole file, so an unrelated `styles:` in a comment or another call cannot be read by mistake.
*/
function balanced(text: string, openIndex: number, open = '(', close = ')'): string | undefined {
    let depth = 0;

    for (let index = openIndex; index < text.length; index += 1) {
        if (text[index] === open) {
            depth += 1;
        } else if (text[index] === close) {
            depth -= 1;
            if (depth === 0) {
                return text.slice(openIndex + 1, index);
            }
        }
    }

    return undefined;
}

/**
The quote characters a scan tracks, and the brackets it counts, so a separator inside a string or a
nested object cannot be read as the object's own.
*/
const QUOTES = new Set(['"', "'", '`']);
const OPENERS = new Set(['(', '[', '{']);
const CLOSERS = new Set([')', ']', '}']);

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

/**
Whether a spec's source registers the shared shell-frame suite: it imports `describeShellFrame`
from `@repo/e2e-support` and calls it. The import specifier is read from the comment-stripped text,
and the call from text whose comments and string contents are blanked, so a commented-out call, a
docblock mention or a quoted `describeShellFrame(` is not a registration.
*/
export function isShellFrameRegistered(source: string): boolean {
    return (
        /from\s+['"]@repo\/e2e-support['"]/u.test(withoutComments(source)) &&
        /\bdescribeShellFrame\s*\(/u.test(withoutComments(source, true))
    );
}

/**
Whether the text at `index` is `name` as a whole word followed by a colon.
*/
function isPropertyAt(body: string, name: string, index: number): boolean {
    if (!body.startsWith(name, index)) {
        return false;
    }

    const boundary = /\w/u;
    const before = index > 0 ? body[index - 1] : '';
    const after = index + name.length < body.length ? body[index + name.length] : '';

    return (
        !boundary.test(before) &&
        !boundary.test(after) &&
        body
            .slice(index + name.length)
            .trimStart()
            .startsWith(':')
    );
}

/**
The index of the object's own `name:` property, or `-1` when it has none. Only a property at the
object's top level counts: a `styles:` nested in another object, list, call or string belongs to
something else, and a gate that read it would compare the wrong argument.
*/
function topLevelIndex(body: string, name: string): number {
    let depth = 0;
    let quote: string | undefined;

    for (let index = 0; index < body.length; index += 1) {
        const character = body[index];

        if (quote !== undefined) {
            if (character === '\\') {
                index += 1;
            } else if (character === quote) {
                quote = undefined;
            }
            continue;
        }

        if (QUOTES.has(character)) {
            quote = character;
            continue;
        }

        if (OPENERS.has(character)) {
            depth += 1;
            continue;
        }

        if (CLOSERS.has(character)) {
            depth -= 1;
            continue;
        }

        if (depth === 0 && isPropertyAt(body, name, index)) {
            return index;
        }
    }

    return -1;
}

/**
The text after the object's own `name:` property, or `undefined` when it has none.
*/
function topLevelProperty(body: string, name: string): string | undefined {
    const index = topLevelIndex(body, name);

    return index === -1
        ? undefined
        : body
              .slice(index + name.length)
              .trimStart()
              .slice(1);
}

/**
The style ids one `describeStyleBaselines` call registers, or `undefined` when its `styles:` argument
is not one this reader understands — a gate that cannot read the argument must fail, not pass.
`STYLES` resolves to the app's own registry (`declaredStyleIds`), which is the call all three
builders make; a literal `[{ id: '…' }]` list resolves to the ids it names, so a spec that registers
a subset is compared with the registry instead of slipping through as "the call exists". An
unreadable bracketed argument (`[...BASE_STYLES]`) is not an empty registration.
*/
function callStyleIds(app: string, text: string, call: number): string[] | undefined {
    const callArguments = balanced(text, call + 'describeStyleBaselines'.length);
    if (callArguments === undefined) {
        return undefined;
    }

    const objectStart = callArguments.indexOf('{');
    if (objectStart === -1) {
        return undefined;
    }

    const body = balanced(callArguments, objectStart, '{', '}');
    if (body === undefined) {
        return undefined;
    }

    const argument = topLevelProperty(body, 'styles');
    if (argument === undefined) {
        return undefined;
    }

    const value = argument.trimStart();
    // The bare identifier and nothing else — `,`, `}` or the end of the object body. `STYLES.slice(0,
    // 1)` is a subset, not the registry.
    if (/^STYLES\s*(?:[,}]|$)/u.test(value)) {
        return declaredStyleIds(app);
    }

    const list = value.startsWith('[') ? balanced(value, 0, '[', ']') : undefined;
    if (list === undefined) {
        return undefined;
    }

    const ids = Array.from(
        list.matchAll(/\bid:\s*(?<quote>['"])(?<id>[^'"]+)\k<quote>/gu),
        (entry) => (entry.groups === undefined ? undefined : entry.groups.id)
    ).filter((id): id is string => id !== undefined);

    // A bracketed argument that names no `id:` entry is one this scanner cannot read
    // (`[...BASE_STYLES]`), not a registration of nothing; only a blank list registers nothing.
    return ids.length === 0 && list.trim() !== '' ? undefined : ids;
}

/**
The style ids **every** `describeStyleBaselines` call in a spec registers, one entry per call site in
source order, or `undefined` when the file has no such call or any call's `styles:` argument cannot
be read (fail closed). Every call is read, not just the first: a second registration is a second
screenshot loop, and one that registers a subset must not hide behind the first one's full registry.
*/
export function visualStyleIds(app: string, file: string): string[][] | undefined {
    const text = withoutComments(read(file));
    const registrations: string[][] = [];
    let from = 0;

    for (;;) {
        const call = text.indexOf('describeStyleBaselines(', from);
        if (call === -1) {
            break;
        }

        const ids = callStyleIds(app, text, call);
        if (ids === undefined) {
            return undefined;
        }

        registrations.push(ids);
        from = call + 'describeStyleBaselines('.length;
    }

    return registrations.length === 0 ? undefined : registrations;
}
