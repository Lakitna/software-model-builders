/**
The style menu is one list. Both sides are the shared `STYLE_MENU` (`@repo/styles`): the apps read it
to build their `BY_ID` table, and this gate reads it to derive the expected order.

An app comes in one of two shapes, and each shape is held to its own strength. A shipped builder
owns the full registry (`src/styles/index.ts`, every `STYLE_MENU` id), so the first two assertions
hold it to all seven ids in house order, each with a style file. A freshly scaffolded builder ships
one `classic` seed in `src/style.ts` and no `styles/` directory, so the third assertion — over every
app — proves only that the ids it does declare are menu ids, in menu order.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, nonEmpty } from '../../harness/conformance/helpers';
import { declaredStyleIds, registryIdentifiers, STYLE_IDENTIFIERS, STYLE_IDS } from './helpers';

/**
The apps that ship the full registry — the only shape the "every id" assertions can hold.
*/
const REGISTRY_APPS = appNames().filter((app) => hasPath(`apps/${app}/src/styles/index.ts`));

describe('the style menu is the same seven ids everywhere', () => {
    it.each(nonEmpty(REGISTRY_APPS, 'apps with a style registry'))(
        '%s ships a style file for every id',
        (app) => {
            const missing = STYLE_IDS.filter((id) => !hasPath(`apps/${app}/src/styles/${id}.ts`));

            expect(missing, `${app} is missing a style file`).toEqual([]);
        }
    );

    it.each(nonEmpty(REGISTRY_APPS, 'apps with a style registry'))(
        '%s registers every id in the house order, with no extras',
        (app) => {
            // Presence, order and "no extra style" in one assertion: an equal array proves all three,
            // and a failure prints the app's order next to the expected one.
            expect(registryIdentifiers(app), `${app} registry order`).toEqual([
                ...STYLE_IDENTIFIERS,
            ]);
        }
    );

    it.each(nonEmpty(appNames(), 'apps'))('%s declares only menu styles, in house order', (app) => {
        // The equal array proves the subset (no foreign id), the house order and no duplicate in
        // one assertion; the non-empty check stops an app from passing by declaring nothing.
        const declared = declaredStyleIds(app);

        expect(declared, `${app} declares no styles`).not.toEqual([]);
        expect(declared, `${app} declares styles outside the house order`).toEqual(
            STYLE_IDS.filter((id) => declared.includes(id))
        );
    });
});
