/**
The style menu is one list, and every app ships exactly it, in the same order. Both sides are the
shared `STYLE_MENU` (`@repo/styles`): the apps read it to build their `BY_ID` table, and this gate
reads it to derive the expected order, so one app growing, losing or reordering a look fails.
*/
import { describe, expect, it } from 'vitest';

import { appNames, hasPath, read, STYLE_IDENTIFIERS, STYLE_IDS } from './helpers';

/**
The entries of the app's `BY_ID` style table, in source order — the table `STYLE_MENU.map` reads.

Sliced from the object body, not the whole file: the imports above it list the same identifiers,
alphabetically, so a whole-file scan would read the import order instead of the registry order.
*/
function registryEntries(app: string): string[] | undefined {
    const text = read(`apps/${app}/src/styles/index.ts`);
    const start = text.indexOf('const BY_ID');
    if (start === -1) {
        return undefined;
    }

    const body = text.slice(text.indexOf('{', start), text.indexOf('}', start));

    return body.match(/\b\w+Style\b/gu) ?? [];
}

describe('the style menu is the same seven ids everywhere', () => {
    it.each(appNames())('%s ships a style file for every id', (app) => {
        const missing = STYLE_IDS.filter((id) => !hasPath(`apps/${app}/src/styles/${id}.ts`));

        expect(missing, `${app} is missing a style file`).toEqual([]);
    });

    it.each(appNames())('%s registers every id in the house order, with no extras', (app) => {
        // Presence, order and "no extra style" in one assertion: an equal array proves all three,
        // and a failure prints the app's order next to the expected one.
        expect(registryEntries(app), `${app} registry order`).toEqual([...STYLE_IDENTIFIERS]);
    });
});
