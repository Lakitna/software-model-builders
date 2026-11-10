/**
Every style ships a visual baseline, or the look is unproven. This gate encodes the matrix as it
exists today, so a style (or a theme, or an engine) that loses its baselines fails loudly, and a
baseline added outside the matrix forces the matrix to be updated instead of being ignored.

The mindsets gap — no `classic`, and light only — is a **recorded exception**, not an oversight:
chunk 6 seeds those baselines in their own commit and then makes this gate strict.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, listFiles, STYLE_IDS } from './helpers';

const ENGINES = ['chromium', 'firefox'];
const SUITE = 'visual.spec.ts';

interface Expected {
    readonly ids: readonly string[];
    readonly themes: readonly string[];
}

const EXPECTED: Record<string, Expected> = {
    'test-pyramid': { ids: STYLE_IDS, themes: ['light', 'dark'] },
    'shift-left-right': { ids: STYLE_IDS, themes: ['light', 'dark'] },
    'test-automation-mindsets': {
        ids: STYLE_IDS.filter((id) => id !== 'classic'),
        themes: ['light'],
    },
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
