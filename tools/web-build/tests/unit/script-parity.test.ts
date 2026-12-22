/**
 * RISK-tool-web-build-04 — `dev` is `build`, still watching.
 *
 * The two scripts drifted twice: `build` grew a typecheck that `dev` never got, so a watch session
 * hid the very errors `build` would have rejected. Pinning `dev` to `build` plus the watch flag
 * makes that drift a failing test instead of a surprise. Every app and the scaffold template that
 * generates them are checked, so a new builder starts in sync and cannot reintroduce the gap.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const WATCH_FLAG = ' -w';

// Every string-valued member of an arbitrary JSON object; anything else is dropped.
const stringsIn = (value: unknown): Record<string, string> => {
    const result: Record<string, string> = {};
    if (typeof value !== 'object' || value === null) {
        return result;
    }
    for (const key of Object.keys(value)) {
        const item: unknown = Reflect.get(value, key);
        if (typeof item === 'string') {
            result[key] = item;
        }
    }
    return result;
};

const scriptsOf = (file: string): Record<string, string> => {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    return typeof parsed === 'object' && parsed !== null && 'scripts' in parsed
        ? stringsIn(parsed.scripts)
        : {};
};

const manifests = (): { name: string; file: string }[] => {
    const apps = readdirSync(path.join(ROOT, 'apps'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => ({
            name: `apps/${entry.name}`,
            file: path.join(ROOT, 'apps', entry.name, 'package.json'),
        }));

    return [
        ...apps,
        {
            name: 'scaffold template',
            file: path.join(
                ROOT,
                'tools',
                'builder-scaffold',
                'template-builder',
                'package.json.tmpl'
            ),
        },
    ];
};

describe('RISK-tool-web-build-04 dev is build, still watching', () => {
    it('every app and the scaffold template runs dev as build plus the watch flag', () => {
        for (const { name, file } of manifests()) {
            const { build, dev } = scriptsOf(file);

            expect({ name, dev }).toEqual({ name, dev: `${build}${WATCH_FLAG}` });
        }
    });
});
