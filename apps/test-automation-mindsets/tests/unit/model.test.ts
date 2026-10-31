/**
REQ-app-tam-03 — the model validates its own shape and never hands a half-parsed payload to
the renderer.
*/
import { describe, expect, it } from 'vitest';

import { cloneModel, createDefaultModel, parseModel } from '../../src/model';

describe('parseModel', () => {
    it('accepts the default model', () => {
        expect(parseModel(createDefaultModel())).toEqual(createDefaultModel());
    });

    it('rejects anything that is not this builder’s model', () => {
        expect(parseModel(undefined)).toBeUndefined();
        // A JSON payload can legitimately be `null`; it is not this builder's model.
        expect(parseModel(JSON.parse('null'))).toBeUndefined();
        expect(parseModel('nope')).toBeUndefined();
        expect(parseModel({ version: 2, title: 'x', items: [] })).toBeUndefined();
        expect(parseModel({ version: 1, title: 42, items: [] })).toBeUndefined();
        expect(parseModel({ version: 1, title: 'x', items: [1] })).toBeUndefined();
    });

    it('returns a detached copy', () => {
        const model = createDefaultModel();
        const parsed = parseModel(model);
        expect(parsed).not.toBe(model);
        expect(parsed?.items).not.toBe(model.items);
    });
});

describe('cloneModel', () => {
    it('copies the item list so edits do not leak', () => {
        const model = createDefaultModel();
        const clone = cloneModel(model);
        clone.items.push('Third item');
        expect(model.items).toHaveLength(2);
    });
});
