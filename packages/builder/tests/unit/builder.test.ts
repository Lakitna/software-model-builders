/**
`defineBuilder` is a pass-through: it exists so a descriptor is type-checked against
`Builder<TModel>` at its definition site. The test pins that it returns the same object.
*/
import { describe, expect, it } from 'vitest';

import { type Builder, defineBuilder } from '../../src/index';

interface Model {
    version: 1;
    title: string;
}

const builder: Builder<Model> = {
    id: 'test-builder',
    title: 'Test Builder',
    createDefaultModel: () => ({ version: 1, title: 'New' }),
    cloneModel: (model) => ({ ...model }),
    parseModel: (raw) =>
        typeof raw === 'object' && raw !== null && 'title' in raw && typeof raw.title === 'string'
            ? { version: 1, title: raw.title }
            : undefined,
    encodeModel: async (model) => {
        await Promise.resolve();
        return btoa(JSON.stringify(model));
    },
    decodeModel: async (encoded) => {
        await Promise.resolve();
        const parsed: unknown = JSON.parse(atob(encoded));
        if (
            typeof parsed !== 'object' ||
            parsed === null ||
            !('title' in parsed) ||
            typeof parsed.title !== 'string'
        ) {
            throw new Error('the encoded payload is not a model');
        }
        return { version: 1, title: parsed.title };
    },
    // No DOM exists in a Node unit test, and `render` is never called here — the stub only has to
    // satisfy the contract, so the placeholder needs one explicit cast.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    render: () => ({ svg: undefined as unknown as SVGSVGElement, width: 1, height: 1 }),
};

describe('REQ-pkg-builder-01 defineBuilder', () => {
    it('returns the descriptor unchanged', () => {
        expect(defineBuilder(builder)).toBe(builder);
    });
});
