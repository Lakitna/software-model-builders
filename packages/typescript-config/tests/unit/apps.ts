/**
The config-contract tier's own app and tool classifier.

An app is a workspace member, so its `apps/<name>` directory carries a `package.json`; a stray
directory (an empty leftover from a deleted scaffold, invisible to `git status`) is not an app. A
member that has lost its `src/` is named here instead of being left to a reader's `ENOENT`, so every
gate that iterates the app list reddens with the app and the tier in the message.

The classifier is local because `tests/workspace/helpers.ts` is the workspace tier's home and imports
`@repo/styles`, which this package does not depend on; each package unit tier keeps its reader local
(`packages/styles/tests/unit/style-colors.test.ts`). `root` is injectable so the fixture test can
build its own `apps/` instead of mutating the real tree.
*/
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
Repository root, resolved from this file so the gates run from any working directory.
*/
export const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
Every app under `apps/`, sorted.
*/
export function appNames(root: string = ROOT): string[] {
    const apps = path.join(root, 'apps');
    const names = readdirSync(apps, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(apps, name, 'package.json')))
        .toSorted((left, right) => left.localeCompare(right));

    const broken = names.filter((name) => !existsSync(path.join(apps, name, 'src')));
    if (broken.length > 0) {
        throw new Error(`the config-contract tier found apps with no src/: ${broken.join(', ')}`);
    }

    return names;
}

/**
A file inside an app, named in the throw when it does not exist.

`appNames()` names a member that lost `src/`; the files a gate reads beyond it (`tsconfig.json`,
`tests/tsconfig.json`, `tsdown.config.ts`, `src/builder.ts`, `src/styles.css`) need their own named
throw, because `src/` may exist while one of them is gone.
*/
export function appFile(app: string, ...segments: string[]): string {
    const file = path.join(ROOT, 'apps', app, ...segments);
    if (!existsSync(file)) {
        throw new Error(`${app} has no ${segments.join('/')}`);
    }

    return file;
}

/**
Every tool under `tools/`, sorted. A tool is a direct `tools/<name>` directory carrying
`package.json`; `tools/scaffold/template-builder/` is a runtime asset, not a member.
*/
export function toolNames(root: string = ROOT): string[] {
    const tools = path.join(root, 'tools');
    return readdirSync(tools, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(path.join(tools, name, 'package.json')))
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
