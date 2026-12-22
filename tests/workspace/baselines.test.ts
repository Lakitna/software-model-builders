/**
Every style an app registers ships a visual baseline, or the look is unproven. This gate encodes the
matrix so a style (or a theme, or an engine) that loses its baselines fails loudly, and a baseline
added outside the matrix forces the matrix to be updated instead of being ignored.

**Who owns the matrix:** an app that owns a `tests/e2e/visual.spec.ts` must be listed here, and the
ids it must prove come from that app's own `BY_ID` registry (the table `style-menu.test.ts` already
parses), in the shared menu order. The three shipped builders register the full `STYLE_MENU`, so
their matrix stays all seven looks; `style-menu.test.ts` is what stops a shipped app from shrinking
its registry. A freshly scaffolded builder ships no visual spec, so it owes no baselines yet — the
day it adds one, this list must grow with it.
*/
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { appNames, hasPath, listFiles, nonEmpty, read } from '../../harness/conformance/helpers';
import { registryIds } from './helpers';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

const ENGINES = ['chromium', 'firefox'];
const SUITE = 'visual.spec.ts';
const THEMES = ['light', 'dark'];

interface Expected {
    readonly ids: readonly string[];
    readonly themes: readonly string[];
}

/**
Named app by app on purpose: a new builder has to be added here the moment it ships a visual spec,
rather than inheriting a matrix nobody looked at. Its ids are its registry, so the matrix cannot
claim a look the app does not ship.
*/
const EXPECTED: Record<string, Expected> = {
    'test-pyramid': {
        ids: nonEmpty(registryIds('test-pyramid'), "test-pyramid's style registry"),
        themes: THEMES,
    },
    'shift-left-right': {
        ids: nonEmpty(registryIds('shift-left-right'), "shift-left-right's style registry"),
        themes: THEMES,
    },
    'test-automation-mindsets': {
        ids: nonEmpty(
            registryIds('test-automation-mindsets'),
            "test-automation-mindsets's style registry"
        ),
        themes: THEMES,
    },
};

/**
Every app that owns a visual spec — the apps that must appear in `EXPECTED`.
*/
function appsWithVisualSpec(): string[] {
    return appNames().filter((app) => hasPath(`apps/${app}/tests/e2e/${SUITE}`));
}

/**
The baseline files the matrix says must exist, as root-relative forward-slash paths.
*/
function expectedBaselines(app: string, { ids, themes }: Expected): string[] {
    return ENGINES.flatMap((engine) =>
        ids.flatMap((id) =>
            themes.map(
                (theme) =>
                    `apps/${app}/tests/e2e/__screenshots__/${engine}/${SUITE}/style-${id}-${theme}.png`
            )
        )
    );
}

/**
The heading of the one `agent_memory/tests.md` bullet that documents how a reviewer checks for a
moved baseline. The pathspec lives there and nowhere else; this gate reads it rather than keeping a
second copy that could drift from the procedure the agents follow.
*/
const DRIFT_HEADING = 'The baseline-drift check ends in a file segment';

/**
The documented invocation, `git status --short -- "<pathspec>"`. The pathspec is captured so the
gate can run it against the real index.
*/
const DRIFT_INVOCATION = /git status --short -- "(?<pathspec>[^"]+)"/u;

/**
The `agent_memory/tests.md` bullet that carries the baseline-drift invocation, as its path and the
bullet text. The bullet is quoted in every failure so a reader can find the prose that made the gate
red; if the section or the invocation is gone, the drift check has lost its one home and this throws
rather than reading some other `git status` line.
*/
function driftPathspec(memory: string): { pathspec: string; sentence: string } {
    const start = memory.indexOf(DRIFT_HEADING);
    if (start === -1) {
        throw new Error(
            `agent_memory/tests.md carries no "${DRIFT_HEADING}" section, so the baseline-drift check has no home`
        );
    }

    const rest = memory.slice(start);
    const end = rest.search(/\n- \*\*/u);
    const sentence = (end === -1 ? rest : rest.slice(0, end)).trim();
    const match = DRIFT_INVOCATION.exec(sentence);

    if (match === null || match.groups === undefined || match.groups.pathspec === undefined) {
        throw new Error(
            `the baseline-drift section carries no \`git status --short -- "<pathspec>"\` invocation: "${sentence}"`
        );
    }

    return { pathspec: match.groups.pathspec, sentence };
}

/**
The tracked files a pathspec reaches, read from the real repository index. Read-only: the drift check
must never rewrite a baseline or start a browser.
*/
function listTracked(pathspec: string): string[] {
    return execFileSync('git', ['ls-files', '--', pathspec], {
        cwd: ROOT,
        encoding: 'utf8',
    })
        .split(/\r?\n/u)
        .filter((line) => line !== '');
}

describe('RISK-09 the documented baseline-drift check reaches the committed baselines', () => {
    it('reads one pathspec from agent_memory/tests.md that ends in /* or /**', () => {
        const { pathspec, sentence } = driftPathspec(read('agent_memory/tests.md'));

        expect(
            pathspec.endsWith('/*') || pathspec.endsWith('/**'),
            `the baseline-drift pathspec must end in /* or /**: ${sentence}`
        ).toBe(true);
    });

    it('reaches every baseline the matrix reports', () => {
        const { pathspec, sentence } = driftPathspec(read('agent_memory/tests.md'));
        const listed = new Set(listTracked(pathspec));
        const expected = Object.entries(EXPECTED).flatMap(([app, entry]) =>
            expectedBaselines(app, entry)
        );
        const missing = expected.filter((file) => !listed.has(file));

        expect(
            missing,
            `the baseline-drift pathspec "${pathspec}" does not reach these baselines: ${sentence}`
        ).toEqual([]);
        expect(
            listed.size,
            `the baseline-drift pathspec "${pathspec}" reaches no tracked file: ${sentence}`
        ).toBeGreaterThan(0);
    });
});

describe('the visual baseline matrix is complete and closed', () => {
    it('covers every app that ships a visual spec', () => {
        expect(Object.keys(EXPECTED).toSorted((left, right) => left.localeCompare(right))).toEqual(
            appsWithVisualSpec()
        );
    });

    for (const [app, expected] of Object.entries(EXPECTED)) {
        const baselines = expectedBaselines(app, expected);

        it(`${app} has a baseline for every id × theme × engine`, () => {
            const missing = baselines.filter((file) => !hasPath(file));

            expect(missing, `${app} is missing baselines`).toEqual([]);
        });

        it(`${app} has no style baseline outside the matrix`, () => {
            const known = new Set(baselines);
            const extra = listFiles(`apps/${app}/tests/e2e/__screenshots__`)
                .filter((file) => file.includes(`/${SUITE}/style-`))
                .filter((file) => !known.has(file));

            expect(extra, `${app} has unmatrixed baselines`).toEqual([]);
        });
    }
});
