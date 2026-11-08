/**
 * REQ-pkg-tscfg-04 — every builder app consumes the shared browser preset.
 *
 * F1 in the de-duplication plan: the three apps inlined a byte-identical `compilerOptions` block
 * while every package already extended a preset. This gate keeps app #4 from copying it back: an
 * app's root `tsconfig.json` must `extends` `browser-app.json` and must not re-declare
 * `compilerOptions`, and its test config extends the same preset and opts back into Node globals.
 *
 * Parsing goes through TypeScript's own reader because tsconfigs are JSONC (they carry comments).
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const PACKAGE = path.join(ROOT, 'packages', 'typescript-config');
const APPS = path.join(ROOT, 'apps');
const PRESET = '@repo/typescript-config/browser-app.json';

const readConfig = (file: string): Record<string, unknown> => {
    const result = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
    if (result.error !== undefined) {
        throw new Error(
            `${file}: ${ts.flattenDiagnosticMessageText(result.error.messageText, '\n')}`
        );
    }
    return result.config as Record<string, unknown>;
};

const appNames = readdirSync(APPS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

describe('app tsconfigs', () => {
    it('finds every builder app', () => {
        expect(appNames.length).toBeGreaterThanOrEqual(3);
    });

    it.each(appNames)(
        '%s extends the shared preset without re-declaring compilerOptions',
        (app) => {
            const config = readConfig(path.join(APPS, app, 'tsconfig.json'));

            expect(config.extends).toBe(PRESET);
            expect(config.compilerOptions).toBeUndefined();
        }
    );

    it.each(appNames)('%s test config extends the preset with Node globals', (app) => {
        const config = readConfig(path.join(APPS, app, 'tests', 'tsconfig.json'));
        const compilerOptions = config.compilerOptions as { types?: readonly string[] } | undefined;

        expect(config.extends).toBe(PRESET);
        expect(compilerOptions?.types).toEqual(['node']);
    });
});

describe('the presets themselves', () => {
    it('base.json is the strict default: REQ-pkg-tscfg-01', () => {
        const { compilerOptions } = readConfig(path.join(PACKAGE, 'base.json')) as {
            compilerOptions: Record<string, unknown>;
        };

        expect(compilerOptions).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
        });
    });

    it('browser-app.json adds the DOM libs and no Node types: REQ-pkg-tscfg-02', () => {
        const config = readConfig(path.join(PACKAGE, 'browser-app.json')) as {
            extends: string;
            compilerOptions?: Record<string, unknown>;
        };

        expect(config.extends).toBe('./base.json');
        // `types: []` lives in `base.json`; the browser preset must not undo it.
        expect(config.compilerOptions?.types).toBeUndefined();
    });

    it('node-tooling.json opts into Node and drops the DOM libs: REQ-pkg-tscfg-03', () => {
        const config = readConfig(path.join(PACKAGE, 'node-tooling.json')) as {
            extends: string;
            compilerOptions: { lib: readonly string[]; types: readonly string[] };
        };

        expect(config.extends).toBe('./base.json');
        expect(config.compilerOptions.types).toEqual(['node']);
        expect(config.compilerOptions.lib).toEqual(['ESNext']);
    });
});
