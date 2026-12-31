/**
RISK-app-tam-05 — the model travels in the URL: encode/decode round-trips to the normalised stored
form and rejects junk.
RISK-app-tam-01 — a payload with a malformed fill field, an unknown pattern name included, is
rejected whole.
RISK-app-tam-90 — a valid `#p=` link keeps every marker field and non-ASCII text.

Both halves are async (the shared envelope DEFLATEs through a stream), so every call is awaited.
*/
import { decodeHashPayload, encodeHashPayload } from '@repo/builder';
import { patched } from '@repo/e2e-support';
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

    it('round-trips a marker leader target', async () => {
        const model = createDefaultModel();
        model.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: { x: 70, y: 9.2 },
        });
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('round-trips a marker fill override', async () => {
        const model = createDefaultModel();
        model.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: undefined,
            fill: { color: '#1f4e79', colorCustom: true },
        });
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('round-trips a marker leader colour', async () => {
        const model = createDefaultModel();
        model.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: { x: 70, y: 9.2 },
            arrow: '#1f4e79',
        });
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('round-trips non-ASCII text', async () => {
        const model = createDefaultModel();
        model.title = 'Café — naïve ✅';
        model.descriptor = '日本語\nÜnïcode';
        model.markers.push({
            id: 'm1',
            text: 'Équipe ✅',
            at: { x: 8, y: 3 },
            target: undefined,
        });
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('normalises an uppercase colour on the wire', async () => {
        const model = createDefaultModel();
        model.fills = {
            everything: {
                color: '#2F6F4F',
                colorCustom: true,
                patternColor: '#AABBCC',
                gradientColors: ['#AABBCC', '#DDEEFF'],
            },
        };
        const expected = createDefaultModel();
        expected.fills = {
            everything: {
                color: '#2f6f4f',
                colorCustom: true,
                patternColor: '#aabbcc',
                gradientColors: ['#aabbcc', '#ddeeff'],
            },
        };
        const encoded = await encodeModel(model);
        expect(await decodeHashPayload(encoded)).toEqual(expected);
        expect(await decodeModel(encoded)).toEqual(expected);
    });

    it('clamps and elides density on the wire', async () => {
        const model = createDefaultModel();
        model.fills = {
            everything: { color: '#2f6f4f', patternScale: 9 },
            'first-steps': { color: '#2f6f4f', patternScale: 1 },
        };
        model.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: undefined,
            fill: { color: '#1f4e79', patternScale: 0.1 },
        });
        const expected = createDefaultModel();
        expected.fills = {
            everything: { color: '#2f6f4f', patternScale: 3 },
            'first-steps': { color: '#2f6f4f' },
        };
        expected.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: undefined,
            fill: { color: '#1f4e79', patternScale: 0.5 },
        });
        const encoded = await encodeModel(model);
        expect(await decodeHashPayload(encoded)).toEqual(expected);
        expect(await decodeModel(encoded)).toEqual(expected);
    });

    it('drops the default gradient direction on the wire', async () => {
        const model = createDefaultModel();
        model.fills = {
            everything: {
                color: '#2f6f4f',
                gradientColors: ['#000000', '#ffffff'],
                gradientAngle: 135,
            },
        };
        const expected = createDefaultModel();
        expected.fills = {
            everything: {
                color: '#2f6f4f',
                gradientColors: ['#000000', '#ffffff'],
            },
        };
        expect(await decodeModel(await encodeModel(model))).toEqual(expected);
    });

    it('keeps a valid present opacity on the wire', async () => {
        const model = createDefaultModel();
        model.fills = { everything: { color: '#2f6f4f', opacity: 0.4 } };
        model.markers.push({
            id: 'm1',
            text: 'Smoke suite',
            at: { x: 8, y: 3 },
            target: undefined,
            fill: { color: '#1f4e79', opacity: 0.4 },
        });
        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('RISK-app-tam-01 decodes a payload carrying an unknown pattern name to undefined', async () => {
        const model = patched(createDefaultModel(), {
            fills: { everything: { color: '#2f6f4f', fillPattern: 'zigzag' } },
        });
        expect(await decodeModel(await encodeHashPayload(model))).toBeUndefined();
    });

    it('RISK-app-tam-01 decodes a payload carrying a malformed color or opacity to undefined', async () => {
        const badColor = patched(createDefaultModel(), {
            fills: { everything: { color: 'red' } },
        });
        expect(await decodeModel(await encodeHashPayload(badColor))).toBeUndefined();
        const badOpacity = patched(createDefaultModel(), {
            fills: { everything: { color: '#2f6f4f', opacity: '0.4' } },
        });
        expect(await decodeModel(await encodeHashPayload(badOpacity))).toBeUndefined();
        const nonFiniteOpacity = patched(createDefaultModel(), {
            fills: { everything: { color: '#2f6f4f', opacity: Number.NaN } },
        });
        expect(await decodeModel(await encodeHashPayload(nonFiniteOpacity))).toBeUndefined();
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
