/**
 * RISK-pkg-styles-13 — the per-style colour palettes are defined once.
 *
 * The builders used to type each style's light/dark fill array out in full, so the same six hexes
 * lived in `pyr/styles/bartosz.ts` and `slr/styles/bartosz.ts` (and the draftsman pencils were also
 * retyped in `recipes.ts`); the canvas tokens were a third copy. The mindsets app retyped them again
 * as seed colours and region ramps. Every builder seed now reads `STYLE_COLORS`, one module per style
 * under `src/core/colors/`, except the mindsets `classic` seed — its palette is the app's own
 * `./classic-palette`, which `@repo/styles` must not carry. These fail if a builder goes back to
 * hardcoding, which is how the drift returns. The rule itself lives in `agent_memory/styles.md`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { STYLE_COLORS } from '../../src/index';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
Every app directory, discovered — a scaffolded builder is checked without editing this.
*/
const APP_DIRS = readdirSync(path.join(ROOT, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `apps/${entry.name}`)
    .toSorted((left, right) => left.localeCompare(right));

/**
Every builder's style directory: the full registry shape.
*/
const STYLE_DIRS = APP_DIRS.map((app) => `${app}/src/styles`).filter((directory) =>
    existsSync(path.join(ROOT, directory))
);

/**
The scaffold shape: one `classic` seed in `src/style.ts` and no `src/styles/` directory yet.
*/
const SCAFFOLD_STYLE_FILES = APP_DIRS.filter(
    (app) =>
        !STYLE_DIRS.includes(`${app}/src/styles`) &&
        existsSync(path.join(ROOT, app, 'src/style.ts'))
).map((app) => `${app}/src/style.ts`);

const PALETTE_STYLES = ['bartosz', 'contrast', 'de-stijl', 'draftsman', 'toon', 'unicorn'] as const;
const ALL_STYLE_IDS = [...PALETTE_STYLES, 'classic'] as const;

const readStyleFile = (relative: string) => ({
    name: relative,
    text: readFileSync(path.join(ROOT, relative), 'utf8'),
});

const readStyleDirectory = (directory: string) =>
    readdirSync(path.join(ROOT, directory))
        .filter((name) => name.endsWith('.ts'))
        .map((name) => readStyleFile(`${directory}/${name}`));

const styleFiles = STYLE_DIRS.flatMap((directory) => readStyleDirectory(directory));

/**
The seed files only: `types.ts`, `index.ts` and the mindsets' `classic-palette.ts` are not a look;
a scaffold's single `src/style.ts` seed is one, even though it carries no style id in its filename.
*/
const seedFiles = [
    ...styleFiles.filter((file) => ALL_STYLE_IDS.some((id) => file.name.endsWith(`/${id}.ts`))),
    ...SCAFFOLD_STYLE_FILES.map((file) => readStyleFile(file)),
].toSorted((left, right) => left.name.localeCompare(right.name));

/**
The source text with block and line comments blanked out, quotes tracked so a `//` inside a string
(a URL) is not read as a comment and a block comment cannot swallow the rest of the line. The same
AST-free idea as `tests/workspace/helpers.ts`; kept local because this is the styles package's own
unit tier, not the root workspace-gate suite.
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

/**
One `import`/`export … from`/bare-`import` statement: its specifier, whether the statement is
type-only, and the identifiers it binds.
*/
interface ModuleImport {
    specifier: string;
    typeOnly: boolean;
    bindings: string[];
}

/**
The identifiers a statement's clause binds, without any `type` marker or `as` alias — so
`import { STYLE_COLORS }` gives `['STYLE_COLORS']`, `import type { StyleId }` gives `['StyleId']`,
`import { type A, B }` gives `['A', 'B']`, a bare `import '<spec>'` gives `[]`.
*/
const importedBindings = (clause: string): string[] => {
    const braceStart = clause.indexOf('{');
    const braceEnd = clause.lastIndexOf('}');

    if (braceStart !== -1 && braceEnd > braceStart) {
        return clause
            .slice(braceStart + 1, braceEnd)
            .split(',')
            .map((entry) =>
                entry
                    .trim()
                    .replace(/^type\s+/u, '')
                    .split(/\s+as\s+/u, 1)[0]
                    .trim()
            )
            .filter((name) => name.length > 0);
    }

    const defaultMatch =
        /\bimport\s+(?:type\s+)?(?:\*\s+as\s+)?(?<name>[A-Za-z_$][\w$]*)\s+from$/u.exec(
            clause.trim()
        );

    const groups = defaultMatch === null ? undefined : defaultMatch.groups;
    return groups === undefined ? [] : [groups.name];
};

/**
Whether a statement binds no value: `import type …`, `export type …`, or an `import { type X }`
clause whose every entry is `type`-prefixed. A clause mixing `type X` with a value binding is a
value import.
*/
const isTypeOnly = (clause: string): boolean => {
    if (/^\s*(?:import|export)\s+type\b/u.test(clause)) {
        return true;
    }

    const braceStart = clause.indexOf('{');
    const braceEnd = clause.lastIndexOf('}');

    if (braceStart === -1 || braceEnd <= braceStart) {
        return false;
    }

    const entries = clause
        .slice(braceStart + 1, braceEnd)
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);

    return entries.length > 0 && entries.every((entry) => /^type\s+/u.test(entry));
};

/**
Every module import or re-export — `import … from '<spec>'`, `export … from '<spec>'` and bare
`import '<spec>'` — with its specifier, whether it is type-only, and the names it binds. Read from
comment-stripped text, so a comment naming a table is not an import and a seed whose only reference
is a comment reads none.
*/
const moduleImports = (text: string): ModuleImport[] => {
    const imports: ModuleImport[] = [];
    const pattern = /(?:^\s*(?:import|export)\b[^'"]*?\bfrom\s*|^\s*import\s*)['"][^'"]+['"]/gmu;

    for (const match of withoutComments(text).matchAll(pattern)) {
        const [clause] = match[0].split(/['"]/u, 1);
        imports.push({
            specifier: match[0].split(/['"]/u, 3)[1],
            typeOnly: isTypeOnly(clause),
            bindings: importedBindings(clause),
        });
    }

    return imports;
};

describe('RISK-pkg-styles-13 STYLE_COLORS', () => {
    it('gives every palette-based style a non-empty light/dark fill palette', () => {
        for (const id of PALETTE_STYLES) {
            expect(STYLE_COLORS[id].fills.light.length, `${id} light`).toBeGreaterThan(0);
            expect(STYLE_COLORS[id].fills.dark.length, `${id} dark`).toBeGreaterThan(0);
            expect(STYLE_COLORS[id].fills.light, `${id} light vs dark differ`).not.toEqual(
                id === 'unicorn' ? [] : STYLE_COLORS[id].fills.dark
            );
        }
    });

    it('no builder hardcodes a fill palette array', () => {
        const paletteFiles = seedFiles.filter((candidate) => candidate.text.includes('palette:'));
        for (const file of paletteFiles) {
            expect(
                file.text,
                `${file.name} hardcodes a fill palette — use STYLE_COLORS`
            ).not.toMatch(/\b(?:light|dark):\s*\[\s*['"]#/u);
        }
    });

    it('gives every palette-based style a light/dark canvas ground', () => {
        for (const id of PALETTE_STYLES) {
            expect(STYLE_COLORS[id].canvas.light.background, `${id} light`).toMatch(/^#/u);
            expect(STYLE_COLORS[id].canvas.dark.background, `${id} dark`).toMatch(/^#/u);
        }
    });

    it('no builder hardcodes canvas colours', () => {
        // `classic` is in: its canvas lives in `STYLE_COLORS.classic.canvas`. A full-registry app
        // contributes every style id, a scaffold app its one `src/style.ts` seed.
        expect(seedFiles.length, 'builder style files found').toBe(
            ALL_STYLE_IDS.length * STYLE_DIRS.length + SCAFFOLD_STYLE_FILES.length
        );
        expect(seedFiles.length, 'builder seeds discovered').toBeGreaterThan(0);
        for (const file of seedFiles) {
            expect(
                file.text,
                `${file.name} hardcodes canvas colours — use STYLE_COLORS.<id>.canvas`
            ).not.toMatch(/\bbackground:\s*['"]#/u);
        }
    });

    it('the mindsets seed files read a shared table, never typed inline', () => {
        // "Never typed inline" is enforced by the two literal scans above (the fill-array and
        // `background:` cases), which already cover every seed; this case proves provenance — an
        // import of a shared colour table, which a comment naming one cannot satisfy.
        const mindsetsSeeds = seedFiles.filter((candidate) =>
            candidate.name.includes('/test-automation-mindsets/')
        );
        expect(mindsetsSeeds.length, 'mindsets seed files found').toBeGreaterThan(0);
        for (const file of mindsetsSeeds) {
            const imports = moduleImports(file.text);
            const hasSharedTableImport = imports.some(
                (entry) =>
                    !entry.typeOnly &&
                    entry.specifier === '@repo/styles' &&
                    entry.bindings.includes('STYLE_COLORS')
            );
            const hasAppPaletteImport = imports.some(
                (entry) =>
                    !entry.typeOnly &&
                    entry.bindings.includes('classicPalette') &&
                    /^\.\.?\//u.test(entry.specifier) &&
                    path.posix.basename(entry.specifier) === 'classic-palette'
            );
            const found =
                imports
                    .map((entry) => `${entry.specifier}${entry.typeOnly ? ' (type-only)' : ''}`)
                    .join(', ') || 'no imports';
            expect(
                hasSharedTableImport || hasAppPaletteImport,
                `${file.name} must value-import a shared colour table (shared arm: STYLE_COLORS from '@repo/styles' — ${hasSharedTableImport ? 'met' : 'missing'}; app arm: classicPalette from './classic-palette' — ${hasAppPaletteImport ? 'met' : 'missing'}); a comment or a type-only import naming one reads no table. Found: ${found}`
            ).toBe(true);
        }
    });

    it('a scaffold seed value-imports STYLE_COLORS from @repo/styles', () => {
        const scaffoldSeeds = seedFiles.filter((candidate) =>
            SCAFFOLD_STYLE_FILES.includes(candidate.name)
        );
        expect(scaffoldSeeds.length, 'scaffold style seeds found').toBe(
            SCAFFOLD_STYLE_FILES.length
        );
        for (const file of scaffoldSeeds) {
            const imports = moduleImports(file.text);
            const hasSharedTableImport = imports.some(
                (entry) =>
                    !entry.typeOnly &&
                    entry.specifier === '@repo/styles' &&
                    entry.bindings.includes('STYLE_COLORS')
            );
            const found =
                imports
                    .map((entry) => `${entry.specifier}${entry.typeOnly ? ' (type-only)' : ''}`)
                    .join(', ') || 'no imports';
            expect(
                hasSharedTableImport,
                `${file.name} must value-import STYLE_COLORS from '@repo/styles'; a comment or a type-only import naming it reads no table. Found: ${found}`
            ).toBe(true);
        }
    });
});
