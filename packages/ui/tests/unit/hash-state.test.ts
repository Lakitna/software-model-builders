/**
 * Contract tests for the shared `#p=`/`#s=` handler.
 *
 * These pin the rules each app used to re-implement and could drift on: absence is not failure
 * (`isPresent: false`), a payload that will not decode is `isPresent: true` with no model, so the
 * shell warns instead of silently showing a default; an unknown style id is dropped rather than
 * rendered; `s` is omitted for the default style; and writing replaces the history entry.
 *
 * Making `decodeModel` total (garbage in, `undefined` out) stays the app's job — both apps pin that
 * in their own `url-state` specs.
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

const replaceState = vi.fn<(data: unknown, title: string, url: string) => void>();

function setHash(hash: string): void {
    vi.stubGlobal('location', { hash });
}

/**
The last URL `write()` replaced history with, or a failure when it never wrote.
*/
function lastWrittenUrl(): string {
    const lastCall = replaceState.mock.calls.at(-1);
    if (lastCall === undefined) {
        throw new Error('write() never replaced the history entry');
    }
    return lastCall[2];
}

/**
The parameters of that URL — parsed, so the assertions do not depend on `URLSearchParams`'s escaping.
*/
function writtenParameters(): URLSearchParams {
    return new URLSearchParams(lastWrittenUrl().replace(/^#/u, ''));
}

beforeEach(() => {
    replaceState.mockClear();
    setHash('');
    vi.stubGlobal('history', { replaceState, pushState: vi.fn() });
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('REQ-pkg-ui-06 createHashState read', () => {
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

describe('REQ-pkg-ui-06 createHashState write', () => {
    it('writes the payload and omits the style for the default', async () => {
        await createState().write({ n: 42 }, DEFAULT_STYLE);

        const parameters = writtenParameters();
        expect(parameters.get('p')).toBe('enc:42');
        expect(parameters.has('s')).toBe(false);
    });

    it('writes the style when it is not the default', async () => {
        await createState().write({ n: 42 }, 'toon');

        const parameters = writtenParameters();
        expect(parameters.get('p')).toBe('enc:42');
        expect(parameters.get('s')).toBe('toon');
    });

    it('replaces the history entry and leads with a hash', async () => {
        await createState().write({ n: 42 }, 'toon');

        expect(replaceState).toHaveBeenCalledTimes(1);
        expect(replaceState.mock.calls[0][0]).toBeUndefined();
        expect(lastWrittenUrl().startsWith('#p=')).toBe(true);
    });
});
