/**
 * Contract tests for the `#p=` payload envelope (RISK-pkg-builder-01 / RISK-pkg-builder-04).
 *
 * The envelope is a plain string transform over bytes, so Node 22 runs all of it — `CompressionStream`,
 * `btoa`/`atob` and `TextEncoder` are the same implementations the browser uses. What cannot be
 * caught anywhere else: the 8 KB chunk boundary in the byte→string step (a truncation would only
 * fail on note-heavy models) and the legacy fallback that still has to read links written before the
 * envelope was compressed.
 */
import { describe, expect, it } from 'vitest';

import { decodeHashPayload, encodeHashPayload } from '../../src/index';

const toBase64Url = (bytes: Uint8Array): string =>
    btoa(String.fromCodePoint(...bytes))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replaceAll('=', '');

const fromBase64Url = (encoded: string): string => {
    const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
    return atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
};

/**
The pre-compression shape: base64url of the raw JSON text, which `decodeHashPayload` still reads.
*/
const legacyPayload = (text: string): string => toBase64Url(new TextEncoder().encode(text));

describe('RISK-pkg-builder-04 encodeHashPayload', () => {
    it('round-trips an object unchanged', async () => {
        const payload = {
            title: 'A Better Test Pyramid',
            widths: [0, 20, 40],
            nested: { ok: true },
        };

        await expect(decodeHashPayload(await encodeHashPayload(payload))).resolves.toEqual(payload);
    });

    it('keeps unicode text intact', async () => {
        const payload = { note: 'héllo — ✓ 日本' };

        await expect(decodeHashPayload(await encodeHashPayload(payload))).resolves.toEqual(payload);
    });

    it('crosses the 8 KB chunk boundary without truncating', async () => {
        // The byte→string step converts in 8192-byte chunks; a note-heavy model is exactly where a
        // mistake there would show up, and nowhere in the app suites.
        const payload = { note: 'a'.repeat(20_000), tail: 'end' };

        await expect(decodeHashPayload(await encodeHashPayload(payload))).resolves.toEqual(payload);
    });

    it('never emits the legacy uncompressed form', async () => {
        const payload = { a: 1 };

        const encoded = await encodeHashPayload(payload);

        expect(fromBase64Url(encoded)).not.toBe(JSON.stringify(payload));
    });
});

describe('RISK-pkg-builder-01 decodeHashPayload', () => {
    it('still reads a payload written before the envelope was compressed', async () => {
        const text = JSON.stringify({ a: 1, b: 'two' });

        await expect(decodeHashPayload(legacyPayload(text))).resolves.toEqual({ a: 1, b: 'two' });
    });

    it('rejects a string that is not base64url', async () => {
        await expect(decodeHashPayload('not base64!')).rejects.toThrow();
    });

    it('rejects base64 that is not JSON in either form', async () => {
        await expect(decodeHashPayload(legacyPayload('not json'))).rejects.toThrow();
    });
});
