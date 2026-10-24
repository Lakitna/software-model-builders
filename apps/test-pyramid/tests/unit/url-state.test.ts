/**
 * Component tests for URL state (REQ-01, REQ-09).
 *
 * The contract: the payload is base64url JSON, decoding is total (garbage in → `undefined`,
 * never a throw), the `s` parameter is omitted for the default style, and writing the hash
 * replaces the history entry instead of pushing a new one — otherwise every keystroke would
 * add a browser-history step.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_STYLE_ID } from '../../src/styles';
import { decodeModel, encodeModel, readHash, writeStateToHash } from '../../src/url-state';

import { fourLayerModel } from './fixtures';

const replaceState = vi.fn();
const pushState = vi.fn();

function setHash(hash: string): void {
    Object.defineProperty(globalThis, 'location', {
        configurable: true,
        writable: true,
        value: { hash },
    });
}

beforeEach(() => {
    replaceState.mockClear();
    pushState.mockClear();
    setHash('');
    Object.defineProperty(globalThis, 'history', {
        configurable: true,
        writable: true,
        value: { replaceState, pushState },
    });
});

function encodeJson(value: unknown): string {
    const base64 = btoa(JSON.stringify(value));
    return base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

describe('encodeModel / decodeModel', () => {
    it('round-trips a model with unicode and newlines', () => {
        const model = fourLayerModel({
            title: 'Tïger — ✓',
            descriptor: 'line one\nline two',
        });

        expect(decodeModel(encodeModel(model))).toEqual(model);
    });

    it('produces a URL-safe payload', () => {
        const encoded = encodeModel(fourLayerModel());

        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(encoded).not.toContain('+');
        expect(encoded).not.toContain('/');
        expect(encoded).not.toContain('=');
    });

    it('returns undefined for anything it cannot decode', () => {
        const encodedPayload = encodeModel(fourLayerModel());
        const truncated = encodedPayload.slice(0, 20);

        expect(decodeModel('')).toBeUndefined();
        expect(decodeModel('not base64!!')).toBeUndefined();
        expect(decodeModel(truncated)).toBeUndefined();
    });

    it('round-trips through JSON that is not a valid model', () => {
        const emptyPayload = encodeJson({});
        const futureModel = { ...fourLayerModel(), version: 999 };
        const futurePayload = encodeJson(futureModel);

        expect(decodeModel(emptyPayload)).toBeUndefined();
        expect(decodeModel(futurePayload)).toBeUndefined();
    });
});

describe('readHash', () => {
    it('reports an absent model when there is no hash', () => {
        setHash('');

        expect(readHash()).toEqual({ model: undefined, isPresent: false, styleId: undefined });
    });

    it('treats an empty p parameter as absent', () => {
        setHash('#p=');

        expect(readHash()).toEqual({ model: undefined, isPresent: false, styleId: undefined });
    });

    it('reads a model and a style together', () => {
        const model = fourLayerModel();
        setHash(`#p=${encodeModel(model)}&s=toon`);

        const result = readHash();

        expect(result.isPresent).toBe(true);
        expect(result.styleId).toBe('toon');
        expect(result.model).toEqual(model);
    });

    it('reads a style without a model', () => {
        setHash('#s=contrast');

        expect(readHash()).toEqual({ model: undefined, isPresent: false, styleId: 'contrast' });
    });

    it('ignores an unknown style id', () => {
        setHash('#s=nope');

        expect(readHash().styleId).toBeUndefined();
    });

    it('flags an unreadable payload as present', () => {
        setHash('#p=broken');

        const result = readHash();

        expect(result.isPresent).toBe(true);
        expect(result.model).toBeUndefined();
    });
});

describe('writeStateToHash', () => {
    it('omits the style for classic and replaces the history entry', () => {
        const model = fourLayerModel();
        const encoded = writeStateToHash(model, DEFAULT_STYLE_ID);

        expect(encoded).toBe(encodeModel(model));
        expect(replaceState).toHaveBeenCalledWith(undefined, '', `#p=${encoded}`);
        expect(pushState).not.toHaveBeenCalled();
    });

    it('carries a non-default style in the s parameter', () => {
        const model = fourLayerModel();
        const encoded = writeStateToHash(model, 'toon');

        expect(replaceState).toHaveBeenCalledWith(undefined, '', `#p=${encoded}&s=toon`);
    });
});
