/**
REQ-app-tam-03 — the model validates its own shape and never hands a half-parsed payload to the
renderer.
REQ-app-tam-06 — model shape and default: the mindset parameters are the model's own polygons, a
marker is `{ id, text, at, target }`, and the default is the Full preset with no markers.
REQ-app-tam-08 — the region list has no fixed length: a six-region model still parses and still
answers.
*/
import { describe, expect, it } from 'vitest';

import type { MindsetsModel } from '../../src/model';
import {
    MAX_MARKERS,
    cloneModel,
    createDefaultModel,
    mindsetAt,
    nextMarkerId,
    parseModel,
    setView,
    viewOf,
} from '../../src/model';

const withMarker = (): MindsetsModel => {
    const model = createDefaultModel();
    model.markers.push({
        id: 'm1',
        text: 'Smoke suite',
        at: { x: 8, y: 3 },
        target: undefined,
    });
    return model;
};

describe('createDefaultModel', () => {
    it('is the Full preset: five mindsets, three avoid zones, no markers', () => {
        const model = createDefaultModel();
        expect(model.version).toBe(1);
        expect(model.regions.map((region) => region.id)).toEqual([
            'first-steps',
            'cherry-pick',
            'everything',
            'multi-team',
            'enterprise',
        ]);
        expect(model.avoid.map((zone) => zone.id)).toEqual(['person', 'team', 'department']);
        expect(model.markers).toEqual([]);
        expect(model.title).toBe('Test automation mindsets');
    });

    it('is stable: two defaults are equal and share nothing', () => {
        const first = createDefaultModel();
        const second = createDefaultModel();
        expect(first).toEqual(second);
        expect(first.regions).not.toBe(second.regions);
        expect(first.regions[0]?.boundary).not.toBe(second.regions[0]?.boundary);
    });
});

describe('parseModel', () => {
    it('accepts the default model', () => {
        expect(parseModel(createDefaultModel())).toEqual(createDefaultModel());
    });

    it('accepts a model with markers, a title, a description and a fill override', () => {
        const model = withMarker();
        model.descriptor = 'Two lines\nof text.';
        model.fills = { everything: { color: '#2f6f4f', colorCustom: true } };
        expect(parseModel(model)).toEqual(model);
    });

    it('rejects anything that is not this builder’s model', () => {
        expect(parseModel(undefined)).toBeUndefined();
        // A JSON payload can legitimately be `null`; it is not this builder's model.
        expect(parseModel(JSON.parse('null'))).toBeUndefined();
        expect(parseModel('nope')).toBeUndefined();
        expect(parseModel({ ...createDefaultModel(), version: 2 })).toBeUndefined();
        expect(parseModel({ ...createDefaultModel(), regions: [] })).toBeUndefined();
        expect(parseModel({ ...createDefaultModel(), markers: undefined })).toBeUndefined();
    });

    it('rejects a region with a degenerate polygon', () => {
        const model = createDefaultModel();
        model.regions = model.regions.map((region, index) =>
            index === 0 ? { ...region, boundary: region.boundary.slice(0, 2) } : region
        );
        expect(parseModel(model)).toBeUndefined();
    });

    it('rejects a non-finite coordinate, a duplicate id and too many markers', () => {
        const broken = createDefaultModel();
        broken.regions = broken.regions.map((region, index) =>
            index === 0 ? { ...region, anchor: { x: NaN, y: 5 } } : region
        );
        expect(parseModel(broken)).toBeUndefined();

        const duplicated = createDefaultModel();
        const first = duplicated.regions.at(0);
        if (first === undefined) {
            throw new Error('the default model has no regions');
        }
        duplicated.regions = duplicated.regions.map((region, index) =>
            index === 1 ? { ...region, id: first.id } : region
        );
        expect(parseModel(duplicated)).toBeUndefined();

        const tooMany = createDefaultModel();
        tooMany.markers = Array.from({ length: MAX_MARKERS + 1 }, (_, index) => ({
            id: `m${String(index)}`,
            text: 'x',
            at: { x: 5, y: 5 },
            target: undefined,
        }));
        expect(parseModel(tooMany)).toBeUndefined();
    });

    it('keeps an empty marker label: a fresh marker is typed into, not required', () => {
        const model = createDefaultModel();
        model.markers.push({ id: 'm1', text: '', at: { x: 5, y: 5 }, target: undefined });
        expect(parseModel(model)).toEqual(model);
    });

    it('returns a detached copy', () => {
        const model = createDefaultModel();
        const parsed = parseModel(model);
        expect(parsed).not.toBe(model);
        expect(parsed?.regions).not.toBe(model.regions);
        expect(parsed?.regions[0]?.boundary).not.toBe(model.regions[0]?.boundary);
        expect(parsed?.regions[0]?.boundary).toEqual(model.regions[0]?.boundary);
    });
});

describe('REQ-app-tam-08 a six-region model still parses and still answers', () => {
    it('keeps the sixth region through parseModel and answers it from mindsetAt', () => {
        const model = cloneModel(createDefaultModel());
        // Prepended over first-steps' area: the full plane tiles, so the sixth region shares a
        // footprint and mindsetAt's first-match rule is what makes it answer. (1, 5) is inside
        // first-steps and clear of the person avoid zone.
        model.regions = [
            {
                id: 'sixth-mindset',
                label: 'Sixth mindset',
                icon: 'dot',
                anchor: { x: 1, y: 5 },
                boundary: [
                    { x: 0, y: 1 },
                    { x: 2.5, y: 1 },
                    { x: 2.5, y: 10 },
                    { x: 0, y: 10 },
                ],
            },
            ...model.regions,
        ];

        const parsed = parseModel(model);
        if (parsed === undefined) {
            throw new Error('the six-region model did not parse');
        }
        expect(parsed.regions).toHaveLength(6);
        expect(parsed.regions.map((region) => region.id)).toEqual([
            'sixth-mindset',
            'first-steps',
            'cherry-pick',
            'everything',
            'multi-team',
            'enterprise',
        ]);
        expect(mindsetAt(parsed.regions, { x: 1, y: 5 })?.id).toBe('sixth-mindset');
    });
});

describe('cloneModel', () => {
    it('deep-copies, so an edit cannot leak into the original', () => {
        const model = withMarker();
        const clone = cloneModel(model);
        const [marker] = clone.markers;
        const [region] = clone.regions;
        marker.text = 'changed';
        region.anchor.x = 99;
        expect(model.markers[0]?.text).toBe('Smoke suite');
        expect(model.regions[0]?.anchor.x).not.toBe(99);
    });
});

describe('view', () => {
    it('REQ-app-tam-14 defaults to the mindsets alone, with their names on', () => {
        expect(viewOf(createDefaultModel())).toEqual({ avoidZones: false, regionLabels: true });
    });

    it('REQ-app-tam-14 merges one toggle at a time into the payload', () => {
        const model = createDefaultModel();
        setView(model, { avoidZones: true });
        expect(model.view).toEqual({ avoidZones: true, regionLabels: true });
        setView(model, { regionLabels: false });
        expect(model.view).toEqual({ avoidZones: true, regionLabels: false });
        expect(parseModel(model)?.view).toEqual(model.view);
    });

    it('rejects a partial view block rather than half-changing the sheet', () => {
        const model = createDefaultModel();
        expect(parseModel({ ...model, view: { avoidZones: true } })).toBeUndefined();
        expect(
            parseModel({ ...model, view: { avoidZones: 'yes', regionLabels: true } })
        ).toBeUndefined();
    });
});

describe('nextMarkerId', () => {
    it('continues the highest numeric id and ignores anything else', () => {
        expect(nextMarkerId([])).toBe('m1');
        expect(
            nextMarkerId([
                { id: 'm1', text: '', at: { x: 0, y: 1 }, target: undefined },
                { id: 'm7', text: '', at: { x: 0, y: 1 }, target: undefined },
                { id: 'custom', text: '', at: { x: 0, y: 1 }, target: undefined },
            ])
        ).toBe('m8');
    });
});
