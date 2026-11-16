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
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, listFiles, nonEmpty, registryIds } from './helpers';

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
