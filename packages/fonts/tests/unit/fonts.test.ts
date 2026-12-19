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
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { embeddedFontFaceCss, loadStyleFonts } from '../../src/fonts';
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
            const groups = match === null ? undefined : match.groups;
            if (groups === undefined) {
                continue;
            }
            expect(groups.slug, face.url).toBe(slug(face.family));
            expect(Number(groups.weight), face.url).toBe(face.weight);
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

describe('RISK-pkg-fonts-11 non-ok fetch', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('rejects the export instead of embedding a non-ok error body', async () => {
        const arrayBuffer = vi.fn().mockResolvedValue(new ArrayBuffer(0));
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, arrayBuffer }));

        await expect(embeddedFontFaceCss([['Atkinson Hyperlegible', 400]])).rejects.toThrow(
            /Could not load font/u
        );
    });
});

describe('RISK-pkg-fonts-13 retry after failure', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('fetches again on a later export after a failed fetch', async () => {
        const arrayBuffer = vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3]).buffer);
        const fetchStub = vi
            .fn()
            .mockRejectedValueOnce(new Error('network down'))
            .mockResolvedValue({ ok: true, status: 200, arrayBuffer });
        vi.stubGlobal('fetch', fetchStub);

        await expect(embeddedFontFaceCss([['Atkinson Hyperlegible', 700]])).rejects.toThrow();
        await expect(embeddedFontFaceCss([['Atkinson Hyperlegible', 700]])).resolves.toContain(
            'data:font/woff2;base64,'
        );
    });
});

describe('RISK-pkg-fonts-14 failed page load', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('resolves instead of throwing when a face load rejects', async () => {
        const element = { id: 'bundled-fonts', textContent: '' };
        vi.stubGlobal('document', {
            querySelector: vi.fn().mockReturnValue(element),
            fonts: { load: vi.fn().mockRejectedValue(new Error('offline')) },
        });

        await expect(loadStyleFonts([['Atkinson Hyperlegible', 400]])).resolves.toBeUndefined();
    });
});

describe('RISK-pkg-fonts-15 content hashes match file bytes', () => {
    it('names every declared face with the SHA-256 prefix of its file', () => {
        for (const face of FONT_FACES) {
            const match = FILE_NAME.exec(face.url);

            expect(match, face.url).not.toBeNull();
            const groups = match === null ? undefined : match.groups;
            if (groups === undefined) {
                continue;
            }
            const baseName = face.url.slice(URL_PREFIX.length);
            const bytes = readFileSync(FONTS_DIRECTORY + baseName);
            const expected = createHash('sha256').update(bytes).digest('hex').slice(0, 10);

            expect(groups.hash, face.url).toBe(expected);
        }
    });
});
