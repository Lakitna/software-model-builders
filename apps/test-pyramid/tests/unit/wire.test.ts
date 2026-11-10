/**
 * Component tests for the pyramid's URL wire form (REQ-app-pyr-01, REQ-05).
 *
 * The contract: the payload is base64url DEFLATE of JSON (the shared `@repo/builder` envelope),
 * decoding is total (garbage in → `undefined`, never a throw), links written before the platform
 * compressed still decode, the `s` parameter is omitted for the default style, and writing the hash
 * replaces the history entry instead of pushing a new one.
 *
 * `readHash` / `writeStateToHash` are no longer exported by the app: the manifest's boot sequence
 * builds them from the model's codec and the style registry, so the test builds the same binding the
 * entry does and keeps the assertions identical.
 */
import { encodeHashPayload } from '@repo/builder';
import { type HashReadResult, createHashState } from '@repo/ui';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PyramidModel } from '../../src/model';
import { decodeModel, encodeModel } from '../../src/model/wire';
import { DEFAULT_STYLE_ID, isValidStyleId } from '../../src/styles';

import { fourLayerModel } from './fixtures';

const hashState = createHashState<PyramidModel>({
    encodeModel,
    decodeModel,
    isValidStyleId,
    defaultStyleId: DEFAULT_STYLE_ID,
});

async function readHash(): Promise<HashReadResult<PyramidModel>> {
    return hashState.read();
}

async function writeStateToHash(model: PyramidModel, styleId: string): Promise<void> {
    return hashState.write(model, styleId);
}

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

/**
The pre-compression encoding: plain base64url JSON. Kept here because it is the only thing that can
prove old share links still open.
*/
function encodeLegacyJson(value: unknown): string {
    const base64 = btoa(JSON.stringify(value));
    return base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

describe('encodeModel / decodeModel', () => {
    it('round-trips a model with unicode and newlines', async () => {
        const model = fourLayerModel({
            title: 'Tïger — ✓',
            descriptor: 'line one\nline two',
        });

        expect(await decodeModel(await encodeModel(model))).toEqual(model);
    });

    it('produces a URL-safe payload', async () => {
        const encoded = await encodeModel(fourLayerModel());

        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/u);
        expect(encoded).not.toContain('+');
        expect(encoded).not.toContain('/');
        expect(encoded).not.toContain('=');
    });

    it('writes the compressed form, not plain base64url JSON', async () => {
        const model = fourLayerModel();

        expect(await encodeModel(model)).not.toBe(encodeLegacyJson(model));
    });

    it('returns undefined for anything it cannot decode', async () => {
        const encodedPayload = await encodeModel(fourLayerModel());
        const truncated = encodedPayload.slice(0, 20);

        expect(await decodeModel('')).toBeUndefined();
        expect(await decodeModel('not base64!!')).toBeUndefined();
        expect(await decodeModel(truncated)).toBeUndefined();
    });
});

describe('legacy (uncompressed) links', () => {
    it('still decodes a link written before the payload was compressed', async () => {
        const model = fourLayerModel();

        expect(await decodeModel(encodeLegacyJson(model))).toEqual(model);
    });

    it('validates the same way as the compressed path', async () => {
        const futureModel = { ...fourLayerModel(), version: 999 };

        expect(await decodeModel(encodeLegacyJson({}))).toBeUndefined();
        expect(await decodeModel(encodeLegacyJson(futureModel))).toBeUndefined();
    });
});

describe('payloads that parse but are not this model', () => {
    it('rejects them in both encodings', async () => {
        const futureModel = { ...fourLayerModel(), version: 999 };

        expect(await decodeModel(await encodeHashPayload({}))).toBeUndefined();
        expect(await decodeModel(await encodeHashPayload(futureModel))).toBeUndefined();
    });
});

describe('readHash', () => {
    it('reports an absent model when there is no hash', async () => {
        setHash('');

        expect(await readHash()).toEqual({
            model: undefined,
            isPresent: false,
            styleId: undefined,
        });
    });

    it('treats an empty p parameter as absent', async () => {
        setHash('#p=');

        expect(await readHash()).toEqual({
            model: undefined,
            isPresent: false,
            styleId: undefined,
        });
    });

    it('reads a model and a style together', async () => {
        const model = fourLayerModel();
        setHash(`#p=${await encodeModel(model)}&s=toon`);

        const result = await readHash();

        expect(result.isPresent).toBe(true);
        expect(result.styleId).toBe('toon');
        expect(result.model).toEqual(model);
    });

    it('reads a legacy model from the hash', async () => {
        const model = fourLayerModel();
        setHash(`#p=${encodeLegacyJson(model)}`);

        const result = await readHash();

        expect(result.isPresent).toBe(true);
        expect(result.model).toEqual(model);
    });

    it('reads a style without a model', async () => {
        setHash('#s=contrast');

        expect(await readHash()).toEqual({
            model: undefined,
            isPresent: false,
            styleId: 'contrast',
        });
    });

    it('ignores an unknown style id', async () => {
        setHash('#s=nope');

        const result = await readHash();

        expect(result.styleId).toBeUndefined();
    });

    it('flags an unreadable payload as present', async () => {
        setHash('#p=broken');

        const result = await readHash();

        expect(result.isPresent).toBe(true);
        expect(result.model).toBeUndefined();
    });
});

describe('writeStateToHash', () => {
    it('omits the style for classic and replaces the history entry', async () => {
        const model = fourLayerModel();
        await writeStateToHash(model, DEFAULT_STYLE_ID);

        const encoded = await encodeModel(model);

        expect(replaceState).toHaveBeenCalledWith(undefined, '', `#p=${encoded}`);
        expect(pushState).not.toHaveBeenCalled();
    });

    it('carries a non-default style in the s parameter', async () => {
        const model = fourLayerModel();
        await writeStateToHash(model, 'toon');

        expect(replaceState).toHaveBeenCalledWith(
            undefined,
            '',
            `#p=${await encodeModel(model)}&s=toon`
        );
    });
});
