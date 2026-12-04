/**
RISK-app-tam-05 — the model travels in the URL: encode/decode is lossless and rejects junk.

Both halves are async (the shared envelope DEFLATEs through a stream), so every call is awaited.
*/
import { describe, expect, it } from 'vitest';

import { createDefaultModel, type MindsetsModel } from '../../src/model';
import { decodeModel, encodeModel } from '../../src/model/wire';

const withEverything = (): MindsetsModel => {
    const model = createDefaultModel();
    model.title = 'Café — naïve ✅';
    model.descriptor = '日本語\nÜnïcode';
    model.fills = { everything: { color: '#2f6f4f', colorCustom: true } };
    model.markers.push(
        {
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: undefined,
        },
        {
            id: 'm2',
            text: 'Regression suite',
            at: { x: 62, y: 8.5 },
            target: { x: 70, y: 9.2 },
            fill: { color: '#1f4e79', colorCustom: true },
            arrow: '#1f4e79',
        }
    );
    return model;
};

describe('encodeModel / decodeModel', () => {
    it('round-trips the default model', async () => {
        const model = createDefaultModel();
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('round-trips markers, a leader, a fill override and non-ASCII text', async () => {
        const model = withEverything();
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('produces URL-safe characters only', async () => {
        expect(await encodeModel(withEverything())).toMatch(/^[A-Za-z\d_-]+$/u);
    });

    it('returns undefined for junk instead of throwing', async () => {
        expect(await decodeModel('')).toBeUndefined();
        expect(await decodeModel('not-base64!!')).toBeUndefined();
        expect(await decodeModel(btoa('{"version":9}'))).toBeUndefined();
    });
});
