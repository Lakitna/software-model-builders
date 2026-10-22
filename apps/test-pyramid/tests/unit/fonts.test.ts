/**
 * Component tests for the font pipeline (REQ-10).
 *
 * The manifest (`src/fonts.generated.ts`), the files in `src/fonts/` and the faces each
 * style declares are three lists that must agree. When they drift, exports silently fall
 * back to a different typeface — the one failure mode a visual review cannot tell apart
 * from "the font looks a bit different today".
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { FONT_FACES } from '../../src/fonts.generated';
import { getStyle, STYLES } from '../../src/styles';

const FONTS_DIRECTORY = fileURLToPath(new URL('../../src/fonts/', import.meta.url));
const FILE_NAME =
    /^fonts\/(?<slug>[a-z0-9]+(?:-[a-z0-9]+)*)-latin-(?<weight>\d+)-(?<hash>[0-9a-f]{10})\.woff2$/;

function slug(family: string): string {
    return family.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
}

describe('font manifest', () => {
    it('names every face with its family, weight and a content hash', () => {
        for (const face of FONT_FACES) {
            const match = FILE_NAME.exec(face.url);

            expect(match, face.url).not.toBeNull();
            if (match?.groups === undefined) continue;
            expect(match.groups.slug, face.url).toBe(slug(face.family));
            expect(Number(match.groups.weight), face.url).toBe(face.weight);
        }
    });

    it('has a file on disk for every manifest entry', () => {
        const files = new Set(readdirSync(FONTS_DIRECTORY));

        for (const face of FONT_FACES) {
            const baseName = face.url.slice('fonts/'.length);
            expect(files.has(baseName), `${face.family} ${String(face.weight)} → ${baseName}`).toBe(
                true
            );
        }
    });

    it('has no orphan font files', () => {
        const declared = new Set(FONT_FACES.map((face) => face.url.slice('fonts/'.length)));

        for (const file of readdirSync(FONTS_DIRECTORY)) {
            expect(declared.has(file), file).toBe(true);
        }
    });

    it('lists each family and weight once', () => {
        const keys = FONT_FACES.map((face) => `${face.family}@${String(face.weight)}`);

        expect(new Set(keys).size).toBe(keys.length);
    });

    it('resolves every face a style declares', () => {
        for (const style of STYLES) {
            for (const [family, weight] of style.typography.fonts) {
                const isBundled = FONT_FACES.some(
                    (face) => face.family === family && face.weight === weight
                );
                expect(isBundled, `${style.id}: ${family} ${String(weight)}`).toBe(true);
            }
        }
    });

    it('keeps Classic on the system font stack', () => {
        expect(getStyle('classic').typography.fonts).toEqual([]);
    });

    it('gives every non-classic style at least one bundled face', () => {
        for (const style of STYLES) {
            if (style.id === 'classic') continue;
            expect(style.typography.fonts.length, style.id).toBeGreaterThan(0);
        }
    });
});
