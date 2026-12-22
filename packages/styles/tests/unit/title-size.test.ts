/**
 * RISK-pkg-styles-57 — one title size per style across the builders.
 *
 * The sheet title's size was repeated in each builder's vocabulary and style seeds, so the copies
 * could disagree and the same style's title size drifted between apps. `STYLE_TITLE_SIZES` is now the
 * one home; this scans every app's `src/styles/<id>.ts` and `src/vocabulary.ts`, plus the scaffold
 * template's `src/vocabulary.ts.tmpl`, so a hand-typed `size:` literal cannot pass as a matching
 * copy. The rule lives in `agent_memory/styles.md`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { STYLE_MENU, STYLE_TITLE_SIZES } from '../../src/index';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
The sizes the three builders resolved at the point the table was introduced.
*/
const EXPECTED_TITLE_SIZES: Readonly<Record<string, number>> = {
    classic: 22,
    draftsman: 24,
    contrast: 21,
    toon: 22,
    'de-stijl': 21,
    unicorn: 23,
    bartosz: 22,
};

/**
The source text with block and line comments blanked out, quotes tracked so a `//` inside a string is
not read as a comment. Kept local for the same reason as `style-colors.test.ts`: this is the styles
package's unit tier, not the root workspace-gate suite.
*/
const QUOTE_CHARACTERS = new Set(['"', "'", '`']);

const withoutComments = (source: string): string => {
    let result = '';
    let quote: string | undefined;

    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];
        const next = source.charAt(index + 1);

        if (quote !== undefined) {
            if (character === '\\') {
                result += character + next;
                index += 1;
            } else {
                result += character;
                if (character === quote) {
                    quote = undefined;
                }
            }
            continue;
        }

        if (QUOTE_CHARACTERS.has(character)) {
            quote = character;
            result += character;
            continue;
        }

        if (character === '/' && next === '/') {
            while (index < source.length && source[index] !== '\n') {
                index += 1;
            }
            result += source.charAt(index);
            continue;
        }

        if (character === '/' && next === '*') {
            index += 2;
            while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
                index += 1;
            }
            index += 1;
            continue;
        }

        result += character;
    }

    return result;
};

interface TitleDeclaration {
    file: string;
    styleId: string | undefined;
    body: string;
}

const SCAFFOLD_VOCABULARY = 'tools/builder-scaffold/template-builder/src/vocabulary.ts.tmpl';

const titleSourceFiles = (): string[] => [
    ...readdirSync(path.join(ROOT, 'apps'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry) => {
            const styles = `apps/${entry.name}/src/styles`;
            const files = existsSync(path.join(ROOT, styles))
                ? readdirSync(path.join(ROOT, styles))
                      .filter((name) => name.endsWith('.ts'))
                      .map((name) => `${styles}/${name}`)
                : [];
            const vocabulary = `apps/${entry.name}/src/vocabulary.ts`;
            if (existsSync(path.join(ROOT, vocabulary))) {
                files.push(vocabulary);
            }
            return files;
        }),
    SCAFFOLD_VOCABULARY,
];

/**
Every `title: { … }` role declaration in an app's style seeds and vocabulary, or the scaffold
template's vocabulary, with the style whose title it declares (`vocabulary.ts` carries the
`classic` default).
*/
const titleDeclarations = (): TitleDeclaration[] =>
    titleSourceFiles().flatMap((file) => {
        const source = withoutComments(readFileSync(path.join(ROOT, file), 'utf8'));
        const base = path.posix.basename(file, '.ts');
        let styleId: string | undefined;
        if ((STYLE_MENU as readonly string[]).includes(base)) {
            styleId = base;
        } else if (file.endsWith('/vocabulary.ts') || file.endsWith('/vocabulary.ts.tmpl')) {
            styleId = 'classic';
        }

        return Array.from(source.matchAll(/\btitle\s*:\s*\{(?<body>[^{}]*)\}/gu), (match) => ({
            file,
            styleId,
            body: match.groups === undefined ? '' : match.groups.body,
        }));
    });

/**
Whether the file binds `STYLE_TITLE_SIZES` as a value from `@repo/styles` — a `type` binding or a
whole-statement `import type` reads no table.
*/
const valueImportsTitleSizes = (source: string): boolean => {
    const importPattern =
        /import\s+(?!type\b)\{(?<clause>[^}]*)\}\s*from\s*['"]@repo\/styles['"]/gu;

    for (const match of source.matchAll(importPattern)) {
        const clause = match.groups === undefined ? '' : match.groups.clause;
        const bindings = clause
            .split(',')
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0);

        if (bindings.some((entry) => entry === 'STYLE_TITLE_SIZES')) {
            return true;
        }
    }

    return false;
};

describe('RISK-pkg-styles-57 STYLE_TITLE_SIZES', () => {
    it('keys exactly the STYLE_MENU ids, each a positive recorded title size', () => {
        expect(Object.keys(STYLE_TITLE_SIZES)).toEqual([...STYLE_MENU]);
        for (const id of STYLE_MENU) {
            expect(STYLE_TITLE_SIZES[id], `${id} positive`).toBeGreaterThan(0);
            expect(STYLE_TITLE_SIZES[id], `${id} title size`).toBe(EXPECTED_TITLE_SIZES[id]);
        }
    });

    it('every app title role takes its size from STYLE_TITLE_SIZES, never a numeric literal', () => {
        const declarations = titleDeclarations();
        expect(declarations.length, 'title role declarations found').toBeGreaterThan(0);

        for (const declaration of declarations) {
            const size = /\bsize\s*:\s*(?<value>[^,}\n]+)/u.exec(declaration.body);
            expect(size, `${declaration.file} title role has no size`).not.toBeNull();
            if (size === null || size.groups === undefined) {
                continue;
            }
            const value = size.groups.value.trim();
            expect(
                value,
                `${declaration.file} title size is a numeric literal — use STYLE_TITLE_SIZES`
            ).not.toMatch(/^\d/u);

            const tableKey =
                /^STYLE_TITLE_SIZES(?:\.(?<dot>[A-Za-z_$][\w$]*)|\[\s*['"](?<bracket>[^'"]+)['"]\s*\])$/u.exec(
                    value
                );
            expect(
                tableKey,
                `${declaration.file} title size must read STYLE_TITLE_SIZES.<id>`
            ).not.toBeNull();
            if (tableKey === null || tableKey.groups === undefined) {
                continue;
            }
            const referenced = tableKey.groups.dot ?? tableKey.groups.bracket;
            if (declaration.styleId !== undefined) {
                expect(
                    referenced,
                    `${declaration.file} title size reads the wrong style entry`
                ).toBe(declaration.styleId);
            }
        }
    });

    it('every app file that declares a title role value-imports STYLE_TITLE_SIZES from @repo/styles', () => {
        const files = [...new Set(titleDeclarations().map((declaration) => declaration.file))];
        expect(files.length, 'app files declaring a title role').toBeGreaterThan(0);

        for (const file of files) {
            const source = withoutComments(readFileSync(path.join(ROOT, file), 'utf8'));
            expect(
                valueImportsTitleSizes(source),
                `${file} must value-import STYLE_TITLE_SIZES from '@repo/styles'`
            ).toBe(true);
        }
    });
});
