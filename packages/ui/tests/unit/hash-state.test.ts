/**
 * Contract tests for the shared `#p=`/`#s=` handler.
 *
 * These pin the rules each app used to re-implement and could drift on: absence is not failure
 * (`isPresent: false`), a payload that will not decode is `isPresent: true` with no model, so the
 * shell warns instead of silently showing a default; an unknown style id is dropped rather than
 * rendered.
 *
 * Making `decodeModel` total (garbage in, `undefined` out) stays the app's job — every app pins that
 * in its own model tests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createHashState } from '../../src/index';

interface TestModel {
    n: number;
}

const DEFAULT_STYLE = 'classic';
const VALID_STYLES = new Set(['classic', 'toon']);

function isValidStyleId(id: string | undefined): id is string {
    return id !== undefined && VALID_STYLES.has(id);
}

function createState() {
    return createHashState<TestModel>({
        encodeModel: async (model) => {
            await Promise.resolve();
            return `enc:${String(model.n)}`;
        },
        decodeModel: async (encoded) => {
            await Promise.resolve();
            return encoded === 'enc:42' ? { n: 42 } : undefined;
        },
        isValidStyleId,
        defaultStyleId: DEFAULT_STYLE,
    });
}

function setHash(hash: string): void {
    vi.stubGlobal('location', { hash });
}

beforeEach(() => {
    setHash('');
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('RISK-pkg-ui-04 createHashState read', () => {
    it('reports absence, not failure, when the hash is empty', async () => {
        const read = await createState().read();

        expect(read).toStrictEqual({
            model: undefined,
            isPresent: false,
            styleId: undefined,
        });
    });

    it('treats an empty payload as absent', async () => {
        setHash('#p=');
        const read = await createState().read();

        expect(read.isPresent).toBe(false);
        expect(read.model).toBeUndefined();
    });

    it('decodes the payload and keeps a registered style', async () => {
        setHash('#p=enc%3A42&s=toon');
        const read = await createState().read();

        expect(read).toStrictEqual({ model: { n: 42 }, isPresent: true, styleId: 'toon' });
    });

    it('drops a style id the registry does not know', async () => {
        setHash('#p=enc%3A42&s=no-such-style');
        const read = await createState().read();

        expect(read.styleId).toBeUndefined();
        expect(read.model).toStrictEqual({ n: 42 });
    });

    it('reports an undecodable payload as present with no model', async () => {
        setHash('#p=enc%3A99');
        const read = await createState().read();

        expect(read).toStrictEqual({ model: undefined, isPresent: true, styleId: undefined });
    });
});
