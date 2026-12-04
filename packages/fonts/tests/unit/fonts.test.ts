/**
 * Component tests for the font pipeline contract — backs RISK-pkg-fonts-01 (the manifest and the
 * files agree), RISK-pkg-fonts-02 (the duplicate family/weight) and RISK-pkg-fonts-03 (an unbundled
 * face is rejected rather than painted in a fallback).
 *
 * The manifest (`src/fonts.generated.ts`) and the files in `src/fonts/` are two lists that must
 * agree. When they drift, the page silently falls back to a different typeface while an export
 * loudly rejects the unbundled face — the one failure mode a visual review cannot tell apart from
 * "the font looks a bit different today".
 *
 * The style↔manifest half of the old pyramid suite stays in the app (`tests/unit/fonts.test.ts`):
 * style registries are app domain, so only the manifest-vs-disk contract is shared.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { embeddedFontFaceCss } from '../../src/fonts';
import { FONT_FACES } from '../../src/fonts.generated';

const FONTS_DIRECTORY = fileURLToPath(new URL('../../src/fonts/', import.meta.url));
const URL_PREFIX = '../fonts/';
const FILE_NAME =
    /^\.\.\/fonts\/(?<slug>[a-z0-9]+(?:-[a-z0-9]+)*)-latin-(?<weight>\d+)-(?<hash>[0-9a-f]{10})\.woff2$/u;

function slug(family: string): string {
    return family.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-');
}

describe('RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font manifest', () => {
    it('names every face with its family, weight and a content hash', () => {
        for (const face of FONT_FACES) {
            const match = FILE_NAME.exec(face.url);

            expect(match, face.url).not.toBeNull();
            if (match?.groups === undefined) {
                continue;
            }
            expect(match.groups.slug, face.url).toBe(slug(face.family));
            expect(Number(match.groups.weight), face.url).toBe(face.weight);
        }
    });

    it('has a file on disk for every manifest entry', () => {
        const files = new Set(readdirSync(FONTS_DIRECTORY));

        for (const face of FONT_FACES) {
            const baseName = face.url.slice(URL_PREFIX.length);
            expect(files.has(baseName), `${face.family} ${String(face.weight)} → ${baseName}`).toBe(
                true
            );
        }
    });

    it('has no orphan font files', () => {
        const declared = new Set(FONT_FACES.map((face) => face.url.slice(URL_PREFIX.length)));

        for (const file of readdirSync(FONTS_DIRECTORY)) {
            expect(declared.has(file), file).toBe(true);
        }
    });

    it('lists each family and weight once', () => {
        const keys = FONT_FACES.map((face) => `${face.family}@${String(face.weight)}`);

        expect(new Set(keys).size).toBe(keys.length);
    });
});

describe('RISK-pkg-fonts-03 unbundled faces', () => {
    it('rejects a named face that is not in the manifest, and leaves an empty list a no-op', async () => {
        await expect(embeddedFontFaceCss([['Nope', 400]])).rejects.toThrow(
            /Nope.*400.*not bundled/u
        );
        await expect(embeddedFontFaceCss([])).resolves.toBe('');
    });
});
