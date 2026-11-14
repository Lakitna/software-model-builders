/**
Helpers for the workspace conformance gates. There is no fixture: the gates read the real apps, the
way `packages/typescript-config/tests/unit/app-meta.test.ts` does, because a manifest cannot be
imported under Node (it reaches browser code).
*/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STYLE_MENU } from '@repo/styles';

/**
Repository root, resolved from this file so the gates run from any working directory.
*/
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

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
Every directory under `apps/`, sorted.
*/
export function appNames(): string[] {
    return readdirSync(path.join(ROOT, 'apps'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((left, right) => left.localeCompare(right));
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
