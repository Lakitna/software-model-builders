/**
REQ-app-tam-02 — the model travels in the URL: encode/decode is lossless and rejects junk.

Both halves are async (the shared envelope DEFLATEs through a stream), so every call is awaited.
*/
import { describe, expect, it } from 'vitest';

import { createDefaultModel } from '../../src/model';
import { decodeModel, encodeModel } from '../../src/url-state';

describe('encodeModel / decodeModel', () => {
    it('round-trips the default model', async () => {
        const model = createDefaultModel();
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('round-trips non-ASCII text', async () => {
        const model = {
            version: 1 as const,
            title: 'Café — naïve ✅',
            items: ['日本語', 'Ünïcode'],
        };
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('produces URL-safe characters only', async () => {
        expect(await encodeModel(createDefaultModel())).toMatch(/^[A-Za-z\d_-]+$/u);
    });

    it('returns undefined for junk instead of throwing', async () => {
        expect(await decodeModel('')).toBeUndefined();
        expect(await decodeModel('not-base64!!')).toBeUndefined();
        expect(await decodeModel(btoa('{"version":9}'))).toBeUndefined();
    });
});
