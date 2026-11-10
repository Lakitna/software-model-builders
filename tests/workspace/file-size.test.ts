/**
The editor-skeleton size budget, made a gate.

Every app source file stays at or under 400 lines, and each app's `editor.ts` entry — the module the
tests and the manifest import — stays at or under 120. The split that keeps the entry thin is
`TARGET_ARCHITECTURE.md` §8; without this gate the 834-line monolith could quietly return.
*/
import { describe, expect, it } from 'vitest';

import { appNames, listFiles, read } from './helpers';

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

function lineCount(relativePath: string): number {
    return read(relativePath).split('\n').length;
}

describe('the app source size budget', () => {
    it.each(SOURCE_FILES)('%s is within the 400-line budget', (file) => {
        const lines = lineCount(file);

        expect(
            lines,
            `${file} has ${lines} lines (budget ${String(FILE_BUDGET)})`
        ).toBeLessThanOrEqual(FILE_BUDGET);
    });

    it.each(appNames())('%s/src/editor.ts is within the 120-line entry budget', (app) => {
        const file = `apps/${app}/src/editor.ts`;
        const lines = lineCount(file);

        expect(
            lines,
            `${file} has ${lines} lines (budget ${String(ENTRY_BUDGET)})`
        ).toBeLessThanOrEqual(ENTRY_BUDGET);
    });
});
