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
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { STYLE_COLORS } from '../../src/index';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

/**
Only the two builders that paint `classic` from a stored palette and use arrays for the rest.
*/
const STYLE_DIRS = ['apps/test-pyramid/src/styles', 'apps/shift-left-right/src/styles'];

// The mindsets app writes each style as a seed; it consumes the same tables.
const SEED_DIR = 'apps/test-automation-mindsets/src/styles';

const PALETTE_STYLES = ['bartosz', 'contrast', 'de-stijl', 'draftsman', 'toon', 'unicorn'] as const;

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

const seedFiles = readStyleDirectory(SEED_DIR);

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
        for (const file of styleFiles) {
            expect(
                file.text,
                `${file.name} hardcodes a fill palette — use STYLE_COLORS`
            ).not.toMatch(/\b(?:light|dark):\s*\[/u);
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
        const canvasStyles = [...PALETTE_STYLES, 'classic'];
        const canvasFiles = styleFiles.filter((file) =>
            canvasStyles.some((id) => file.name.endsWith(`/${id}.ts`))
        );
        expect(canvasFiles.length, 'builder style files found').toBe(canvasStyles.length * 2);
        for (const file of canvasFiles) {
            expect(
                file.text,
                `${file.name} hardcodes canvas colours — use STYLE_COLORS.<id>.canvas`
            ).not.toMatch(/\bbackground:\s*['"]#/u);
        }
    });

    it('the mindsets seed files read the shared tables', () => {
        for (const id of [...PALETTE_STYLES, 'classic']) {
            const file = seedFiles.find((candidate) => candidate.name.endsWith(`/${id}.ts`));
            expect(file, `${id} seed file`).toBeDefined();
            expect(file?.text ?? '', `${id} seed must use STYLE_COLORS`).toMatch(/STYLE_COLORS/u);
        }
    });
});
