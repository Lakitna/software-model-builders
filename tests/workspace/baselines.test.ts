/**
Every style ships a visual baseline, or the look is unproven. This gate encodes the matrix as it
exists today, so a style (or a theme, or an engine) that loses its baselines fails loudly, and a
baseline added outside the matrix forces the matrix to be updated instead of being ignored.

The matrix is the same for every builder: every id in `STYLE_MENU`, light and dark, both engines.
The mindsets builder used to be a recorded exception (no `classic`, light only); chunk 6 seeded
those baselines, so the gate is now strict.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, listFiles, STYLE_IDS } from './helpers';

const ENGINES = ['chromium', 'firefox'];
const SUITE = 'visual.spec.ts';

interface Expected {
    readonly ids: readonly string[];
    readonly themes: readonly string[];
}

/**
The one matrix every builder must satisfy.
*/
const MATRIX: Expected = { ids: STYLE_IDS, themes: ['light', 'dark'] };

/**
Named app by app on purpose: a new builder has to be added here (with its baselines) rather than
inheriting a matrix nobody looked at.
*/
const EXPECTED: Record<string, Expected> = {
    'test-pyramid': MATRIX,
    'shift-left-right': MATRIX,
    'test-automation-mindsets': MATRIX,
};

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
    it('covers every app in the workspace', () => {
        expect(Object.keys(EXPECTED).toSorted((left, right) => left.localeCompare(right))).toEqual(
            appNames()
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
