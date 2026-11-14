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
