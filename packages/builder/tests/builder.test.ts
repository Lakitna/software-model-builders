/**
`defineBuilder` is a pass-through: it exists so a descriptor is type-checked against
`Builder<TModel>` at its definition site. The test pins that it returns the same object.
*/
import { describe, expect, it } from 'vitest';

import { type Builder, defineBuilder } from '../src/index';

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
        typeof raw === 'object' && raw !== null && 'title' in raw ? (raw as Model) : undefined,
    encodeModel: async (model) => {
        await Promise.resolve();
        return btoa(JSON.stringify(model));
    },
    decodeModel: async (encoded) => {
        await Promise.resolve();
        return JSON.parse(atob(encoded)) as Model;
    },
    render: () => ({ svg: undefined as unknown as SVGSVGElement, width: 1, height: 1 }),
};

describe('defineBuilder', () => {
    it('returns the descriptor unchanged', () => {
        expect(defineBuilder(builder)).toBe(builder);
    });
});
