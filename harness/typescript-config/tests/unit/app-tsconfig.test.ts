/**
 * RISK-harness-tscfg-01 to RISK-harness-tscfg-06 — the portable preset contract.
 *
 * `resolveConfig` resolves each preset's `extends` chain, so `base.json`'s `types: []`, DOM libs and
 * strict flags are asserted as a consumer inherits them, not just as file-local keys. Parsing goes
 * through the package's local JSONC reader because tsconfigs carry comments and `typescript@7` no
 * longer exposes the classic compiler API at its root export.
 */
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { isRecord, libNames, readConfig, resolveConfig } from './tsconfig-reader';

const PACKAGE = path.resolve(import.meta.dirname, '..', '..');

/*
 * `readConfig` sees only one file's keys; `resolveConfig` merges the `extends` chain the way a
 * consumer inherits it, so an inherited `types: []` or `strict: true` is the thing asserted.
 */

describe('the presets themselves', () => {
    it('base.json is the strict default: RISK-harness-tscfg-01 / RISK-harness-tscfg-02', () => {
        const file = path.join(PACKAGE, 'base.json');
        const config = readConfig(file);

        expect(config.compilerOptions).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        });

        expect(resolveConfig(file).options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        });
    });

    it('browser-app.json adds the DOM libs and no Node types: RISK-harness-tscfg-03 / RISK-harness-tscfg-04', () => {
        const file = path.join(PACKAGE, 'browser-app.json');
        const config = readConfig(file);

        expect(config.extends).toBe('./base.json');
        // `types: []` lives in `base.json`; the browser preset must not undo it.
        const browserOptions = isRecord(config.compilerOptions)
            ? config.compilerOptions
            : undefined;
        expect(browserOptions === undefined ? undefined : browserOptions.types).toBeUndefined();

        const { options } = resolveConfig(file);
        expect(options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
        });
        expect(options.types).toEqual([]);
        expect(libNames(options)).toEqual(
            expect.arrayContaining(['lib.dom.d.ts', 'lib.dom.iterable.d.ts'])
        );
    });

    it('node-tooling.json opts into Node and drops the DOM libs: RISK-harness-tscfg-05 / RISK-harness-tscfg-06', () => {
        const file = path.join(PACKAGE, 'node-tooling.json');
        const config = readConfig(file);

        expect(config.extends).toBe('./base.json');
        expect(config.compilerOptions).toMatchObject({ types: ['node'], lib: ['ESNext'] });

        const { options } = resolveConfig(file);
        expect(options).toMatchObject({
            strict: true,
            noUnusedLocals: true,
            verbatimModuleSyntax: true,
            noEmit: true,
        });
        expect(options.types).toEqual(['node']);
        expect(libNames(options)).toEqual(['lib.esnext.d.ts']);
    });
});
