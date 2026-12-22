/**
The editor-skeleton size budget, made a gate.

Every source file, app, harness member, package or tool, stays at or under 400 lines, and each app's `editor.ts` entry —
the module the shell and the tests import — stays at or under 120. The split that keeps the entry
thin is `ARCHITECTURE.md` §4; without this gate the 834-line monolith could quietly return. A
scaffold's first editor is the inline paint-only view inside `builder.ts`, so it has no entry to
weigh until it grows one — while every file it does ship is still held to 400 lines.
*/
import { describe, expect, it } from 'vitest';

import {
    appNames,
    harnessNames,
    hasPath,
    listFiles,
    nonEmpty,
    packageNames,
    read,
    toolNames,
} from '../helpers';

/**
The budget for any app or package source file, in lines.
*/
const FILE_BUDGET = 400;

/**
The tighter budget for `editor.ts`, which must stay wiring only.
*/
const ENTRY_BUDGET = 120;

/**
Every `.ts` file under a package's `src/`. A package may be config-only, so it is walked only when
it has a `src/` tree; the list is guarded on its own so an empty package walk cannot pass on the app
files alone.
*/
const PACKAGE_SOURCE_FILES = packageNames()
    .filter((name) => hasPath(`packages/${name}/src`))
    .flatMap((name) => listFiles(`packages/${name}/src`).filter((file) => file.endsWith('.ts')));

/**
Every `.ts` file under an app's `src/`, guarded on its own so an empty app walk cannot pass on the
package files alone.
*/
const APP_SOURCE_FILES = nonEmpty(
    appNames().flatMap((app) =>
        listFiles(`apps/${app}/src`).filter((file) => file.endsWith('.ts'))
    ),
    'app source files'
);

/**
Every `.ts` file under a harness member's `src/`. A harness member may be config-only, so it is
walked only when it has a `src/` tree; the list is guarded on its own so an empty harness walk
cannot pass on the rest.
*/
const HARNESS_SOURCE_FILES = nonEmpty(
    harnessNames()
        .filter((name) => hasPath(`harness/${name}/src`))
        .flatMap((name) => listFiles(`harness/${name}/src`).filter((file) => file.endsWith('.ts'))),
    'harness source files'
);

/**
Every tool's source: the `.ts` files under a tool's `src/`. A tool may be config-only, so it is
walked only when it has a `src/` tree; the list is guarded on its own so an empty tool walk cannot
pass on the rest.
*/
const TOOL_SOURCE_FILES = nonEmpty(
    toolNames()
        .filter((name) => hasPath(`tools/${name}/src`))
        .flatMap((name) => listFiles(`tools/${name}/src`).filter((file) => file.endsWith('.ts'))),
    'tool source files'
);

/**
Every `.ts` file under an app's, a package's, a harness member's or a tool's `src/`. The rule is the
same one for all, with no per-file exception; each half is guarded so none can vanish silently.
*/
const SOURCE_FILES = [
    ...APP_SOURCE_FILES,
    ...nonEmpty(PACKAGE_SOURCE_FILES, 'package source files'),
    ...HARNESS_SOURCE_FILES,
    ...TOOL_SOURCE_FILES,
];

/**
The import every shipped manifest makes to its entry. TypeScript resolves `./editor` to
`src/editor.ts` or `src/editor/index.ts`; only the former is what the budget weighs.
*/
const ENTRY_IMPORT = "from './editor'";

function hasEntryImport(app: string): boolean {
    const manifest = `apps/${app}/src/builder.ts`;
    return hasPath(manifest) && read(manifest).includes(ENTRY_IMPORT);
}

/**
The apps whose manifest imports its entry. A shipped builder owns `src/editor.ts`; a scaffold paints
through the inline view in `builder.ts` and grows the entry when it needs one.
*/
const ENTRY_APPS = appNames().filter((app) => hasEntryImport(app));

/**
The apps that ship the full registry — the shape `ARCHITECTURE.md` §4 pairs with an entry module.
*/
const SHIPPED_APPS = appNames().filter((app) => hasPath(`apps/${app}/src/styles/index.ts`));

function lineCount(relativePath: string): number {
    return read(relativePath).split('\n').length;
}

describe('the source size budget', () => {
    it('the 400-line budget covers app, package, harness and tool sources', () => {
        expect(
            SOURCE_FILES.some((file) => file.startsWith('apps/')),
            'the 400-line budget covers no app source file'
        ).toBe(true);
        expect(
            SOURCE_FILES.some((file) => file.startsWith('packages/')),
            'the 400-line budget covers no package source file'
        ).toBe(true);
        expect(
            SOURCE_FILES.some((file) => file.startsWith('harness/')),
            'the 400-line budget covers no harness source file'
        ).toBe(true);
        expect(
            SOURCE_FILES.some((file) => file.startsWith('tools/')),
            'the 400-line budget covers no tool source file'
        ).toBe(true);
    });

    it.each(nonEmpty(SOURCE_FILES, 'source files'))(
        '%s is within the 400-line source budget',
        (file) => {
            const lines = lineCount(file);

            expect(
                lines,
                `${file} has ${lines} lines (budget ${String(FILE_BUDGET)})`
            ).toBeLessThanOrEqual(FILE_BUDGET);
        }
    );

    it('the entry budget measures every shipped builder, and nothing else', () => {
        expect(
            SHIPPED_APPS,
            'no shipped builder found — the entry budget would measure nothing'
        ).not.toEqual([]);
        expect(ENTRY_APPS, 'the entry set must be the shipped builders').toEqual(SHIPPED_APPS);
    });

    it.each(nonEmpty(ENTRY_APPS, 'apps that ship src/editor.ts'))(
        '%s/src/editor.ts is within the 120-line entry budget',
        (app) => {
            const file = `apps/${app}/src/editor.ts`;

            expect(
                hasPath(file),
                `${app}/src/builder.ts imports ./editor but there is no src/editor.ts to weigh`
            ).toBe(true);

            const lines = lineCount(file);

            expect(
                lines,
                `${file} has ${lines} lines (budget ${String(ENTRY_BUDGET)})`
            ).toBeLessThanOrEqual(ENTRY_BUDGET);
        }
    );
});
