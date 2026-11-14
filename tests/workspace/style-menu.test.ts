/**
The style menu is one list, and every app ships exactly it, in the same order. Both sides are the
shared `STYLE_MENU` (`@repo/styles`): the apps read it to build their `BY_ID` table, and this gate
reads it to derive the expected order, so one app growing, losing or reordering a look fails.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, registryIdentifiers, STYLE_IDENTIFIERS, STYLE_IDS } from './helpers';

describe('the style menu is the same seven ids everywhere', () => {
    it.each(appNames())('%s ships a style file for every id', (app) => {
        const missing = STYLE_IDS.filter((id) => !hasPath(`apps/${app}/src/styles/${id}.ts`));

        expect(missing, `${app} is missing a style file`).toEqual([]);
    });

    it.each(appNames())('%s registers every id in the house order, with no extras', (app) => {
        // Presence, order and "no extra style" in one assertion: an equal array proves all three,
        // and a failure prints the app's order next to the expected one.
        expect(registryIdentifiers(app), `${app} registry order`).toEqual([...STYLE_IDENTIFIERS]);
    });
});
