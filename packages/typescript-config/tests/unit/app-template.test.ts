/**
 * REQ-pkg-tscfg-07 — the scaffold emits the current pattern, not last month's.
 *
 * The template fell behind two gates (it inlined `compilerOptions`, and had no shared shell spec) so
 * a freshly scaffolded builder failed `pnpm test` before anyone touched it. These assertions make
 * the template itself the thing under test, so the next standardisation pass cannot skip it.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const TEMPLATE = path.join(ROOT, 'scripts', 'template-builder');
const PRESET = '@repo/typescript-config/browser-app.json';

const read = (relative: string): string => readFileSync(path.join(TEMPLATE, relative), 'utf8');

const readJson = (relative: string): Record<string, unknown> => {
    const file = path.join(TEMPLATE, relative);
    const result = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
    if (result.error !== undefined) {
        throw new Error(
            `${relative}: ${ts.flattenDiagnosticMessageText(result.error.messageText, '\n')}`
        );
    }
    return result.config as Record<string, unknown>;
};

describe('REQ-pkg-tscfg-07 the scaffold follows the current app pattern', () => {
    it('emits the shared tsconfig chain', () => {
        const root = readJson('tsconfig.json.tmpl');
        const tests = readJson('tests/tsconfig.json.tmpl');

        expect(root.extends).toBe(PRESET);
        expect(root.compilerOptions).toBeUndefined();
        expect(tests.extends).toBe(PRESET);
        expect((tests.compilerOptions as { types?: string[] }).types).toEqual(['node']);
    });

    it('registers the shared shell suite', () => {
        const spec = path.join(TEMPLATE, 'tests', 'e2e', 'shell.spec.ts.tmpl');

        expect(existsSync(spec), 'tests/e2e/shell.spec.ts.tmpl is missing').toBe(true);
        expect(readFileSync(spec, 'utf8')).toContain('describeShellFrame(');
    });

    it('declares identity in app-meta and boots through the shared entry', () => {
        expect(existsSync(path.join(TEMPLATE, 'src', 'app-meta.ts.tmpl'))).toBe(true);
        expect(read('src/builder.ts.tmpl')).toContain('defineBuilderManifest');
        expect(read('src/builder.ts.tmpl')).toContain('APP_META');
        expect(read('src/index.ts.tmpl')).toContain('createBuilderEntry');
        expect(read('tsdown.config.ts.tmpl')).toContain('APP_META.canvasId');
        expect(existsSync(path.join(TEMPLATE, 'src', 'export-panels.ts.tmpl'))).toBe(false);
    });

    it('states the visual language in a vocabulary and seeds through the factory', () => {
        const vocabulary = path.join(TEMPLATE, 'src', 'vocabulary.ts.tmpl');

        expect(existsSync(vocabulary), 'src/vocabulary.ts.tmpl is missing').toBe(true);
        expect(readFileSync(vocabulary, 'utf8')).toContain('defineStyleVocabulary');

        const style = read('src/style.ts.tmpl');

        expect(style).toContain('defineStyle(');
        expect(style).toContain('CanvasTokens');
        expect(style).toContain('defineStyleRegistry');
        expect(style).toContain('requireStyleValidator');
        // The factory owns the assembly order; a seed that calls the assembler has bypassed it.
        expect(style).not.toContain('assembleStyle');
    });

    it('ships no module the manifest replaced', () => {
        for (const obsolete of ['export', 'url-state', 'validate']) {
            expect(
                existsSync(path.join(TEMPLATE, 'src', `${obsolete}.ts.tmpl`)),
                `src/${obsolete}.ts.tmpl should be gone`
            ).toBe(false);
        }
    });
});
