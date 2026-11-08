/**
 * REQ-pkg-styles-02 — the per-style colour palettes are defined once.
 *
 * The builders used to type each style's light/dark fill array out in full, so the same six hexes
 * lived in `pyr/styles/bartosz.ts` and `slr/styles/bartosz.ts` (and the draftsman pencils were also
 * retyped in `recipes.ts`); the canvas tokens were a third copy. The mindsets app retyped them again
 * as seed colours and region ramps. All of it now references `STYLE_COLORS`, one module per style
 * under `src/core/colors/`. These fail if a builder goes back to hardcoding, which is how the drift
 * returns.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { STYLE_COLORS } from '../../src/index';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
Every builder's style directory, discovered — a scaffolded builder is checked without editing this.
*/
const STYLE_DIRS = readdirSync(path.join(ROOT, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `apps/${entry.name}/src/styles`)
    .filter((directory) => existsSync(path.join(ROOT, directory)))
    .toSorted((left, right) => left.localeCompare(right));

const PALETTE_STYLES = ['bartosz', 'contrast', 'de-stijl', 'draftsman', 'toon', 'unicorn'] as const;
const ALL_STYLE_IDS = [...PALETTE_STYLES, 'classic'] as const;

const readStyleDirectory = (directory: string) => {
    const absolute = path.join(ROOT, directory);
    return readdirSync(absolute)
        .filter((name) => name.endsWith('.ts'))
        .map((name) => ({
            name: `${directory}/${name}`,
            text: readFileSync(path.join(absolute, name), 'utf8'),
        }));
};

const styleFiles = STYLE_DIRS.flatMap((directory) => readStyleDirectory(directory));

/**
The style-definition files only: `style-kit.ts`, `types.ts`, `index.ts` and `validate.ts` are not a look.
*/
const seedFiles = styleFiles.filter((file) =>
    ALL_STYLE_IDS.some((id) => file.name.endsWith(`/${id}.ts`))
);

describe('REQ-pkg-styles-02 STYLE_COLORS', () => {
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
        // `classic` is in: its canvas lives in `STYLE_COLORS.classic.pyramid` / `.graph`.
        expect(seedFiles.length, 'builder style files found').toBe(
            ALL_STYLE_IDS.length * STYLE_DIRS.length
        );
        for (const file of seedFiles) {
            expect(
                file.text,
                `${file.name} hardcodes canvas colours — use STYLE_COLORS.<id>.canvas`
            ).not.toMatch(/\bbackground:\s*['"]#/u);
        }
    });

    it('the mindsets seed files read the shared tables', () => {
        const mindsetsSeeds = seedFiles.filter((candidate) =>
            candidate.name.includes('/test-automation-mindsets/')
        );
        for (const file of mindsetsSeeds) {
            expect(file.text, `${file.name} seed must use STYLE_COLORS`).toMatch(/STYLE_COLORS/u);
        }
    });
});
