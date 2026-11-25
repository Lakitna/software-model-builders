/**
The editor-skeleton size budget, made a gate.

Every app source file stays at or under 400 lines, and each app's `editor.ts` entry — the module the
shell and the tests import — stays at or under 120. The split that keeps the entry thin is
`ARCHITECTURE.md` §4; without this gate the 834-line monolith could quietly return. A
scaffold's first editor is the inline paint-only view inside `builder.ts`, so it has no entry to
weigh until it grows one — while every file it does ship is still held to 400 lines.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, listFiles, nonEmpty, read } from './helpers';

/**
The budget for any app source file, in lines.
*/
const FILE_BUDGET = 400;

/**
The tighter budget for `editor.ts`, which must stay wiring only.
*/
const ENTRY_BUDGET = 120;

const SOURCE_FILES = appNames().flatMap((app) =>
    listFiles(`apps/${app}/src`).filter((file) => file.endsWith('.ts'))
);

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

describe('the app source size budget', () => {
    it.each(nonEmpty(SOURCE_FILES, 'app source files'))(
        '%s is within the 400-line budget',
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

    it.each(ENTRY_APPS)('%s/src/editor.ts is the module its manifest imports', (app) => {
        expect(
            hasPath(`apps/${app}/src/editor.ts`),
            `${app}/src/builder.ts imports ./editor but there is no src/editor.ts to weigh`
        ).toBe(true);
    });

    it.each(nonEmpty(ENTRY_APPS, 'apps that ship src/editor.ts'))(
        '%s/src/editor.ts is within the 120-line entry budget',
        (app) => {
            const file = `apps/${app}/src/editor.ts`;
            const lines = lineCount(file);

            expect(
                lines,
                `${file} has ${lines} lines (budget ${String(ENTRY_BUDGET)})`
            ).toBeLessThanOrEqual(ENTRY_BUDGET);
        }
    );
});
