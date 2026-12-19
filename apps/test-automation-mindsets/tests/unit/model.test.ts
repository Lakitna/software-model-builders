/**
RISK-app-tam-01 / RISK-app-tam-02 / RISK-app-tam-03 — the model validates its own shape and never hands a half-parsed payload to the
renderer.
RISK-app-tam-04 — model shape and default: the mindset parameters are the model's own polygons, a
marker is `{ id, text, at, target }`, and the default is the Full preset with no markers.
RISK-app-tam-35 — the region list has no fixed length: a six-region model still parses and still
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
import { patched } from '../fixtures/patched';
import { SIXTH_MINDSET } from '../fixtures/six-region';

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
        const firstRegion = first.regions.at(0);
        const secondRegion = second.regions.at(0);
        expect(firstRegion === undefined ? undefined : firstRegion.boundary).not.toBe(
            secondRegion === undefined ? undefined : secondRegion.boundary
        );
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
        const missingInput: unknown = undefined;
        expect(parseModel(missingInput)).toBeUndefined();
        // A JSON payload can legitimately be `null`; it is not this builder's model.
        expect(parseModel(JSON.parse('null'))).toBeUndefined();
        expect(parseModel('nope')).toBeUndefined();
        const wrongVersion = patched(createDefaultModel(), { version: 2 });
        const emptyRegions = patched(createDefaultModel(), { regions: [] });
        const missingMarkers = patched(createDefaultModel(), { markers: undefined });
        expect(parseModel(wrongVersion)).toBeUndefined();
        expect(parseModel(emptyRegions)).toBeUndefined();
        expect(parseModel(missingMarkers)).toBeUndefined();
    });

    it('rejects a region with a degenerate polygon', () => {
        const model = createDefaultModel();
        model.regions = model.regions.map((region, index) =>
            index === 0 ? patched(region, { boundary: region.boundary.slice(0, 2) }) : region
        );
        expect(parseModel(model)).toBeUndefined();
    });

    it('rejects a non-finite coordinate, a duplicate id and too many markers', () => {
        const broken = createDefaultModel();
        broken.regions = broken.regions.map((region, index) =>
            // oxlint-disable-next-line unicorn/prefer-number-properties -- old ESLint unicorn/prefer-global-number-constants forbids Number.NaN
            index === 0 ? patched(region, { anchor: { x: NaN, y: 5 } }) : region
        );
        expect(parseModel(broken)).toBeUndefined();

        const duplicated = createDefaultModel();
        const first = duplicated.regions.at(0);
        if (first === undefined) {
            throw new Error('the default model has no regions');
        }
        duplicated.regions = duplicated.regions.map((region, index) =>
            index === 1 ? patched(region, { id: first.id }) : region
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
        expect(parsed ? parsed.regions : undefined).not.toBe(model.regions);
        const parsedRegion = parsed === undefined ? undefined : parsed.regions.at(0);
        const modelRegion = model.regions.at(0);
        const parsedBoundary = parsedRegion === undefined ? undefined : parsedRegion.boundary;
        const modelBoundary = modelRegion === undefined ? undefined : modelRegion.boundary;
        expect(parsedBoundary).not.toBe(modelBoundary);
        expect(parsedBoundary).toEqual(modelBoundary);
    });
});

describe('RISK-app-tam-35 a six-region model still parses and still answers', () => {
    it('keeps the sixth region through parseModel and answers it from mindsetAt', () => {
        const model = cloneModel(createDefaultModel());
        model.regions = [SIXTH_MINDSET, ...model.regions];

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
        const answer = mindsetAt(parsed.regions, { x: 1, y: 5 });
        expect(answer === undefined ? undefined : answer.id).toBe('sixth-mindset');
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
        const firstMarker = model.markers.at(0);
        const firstRegion = model.regions.at(0);
        expect(firstMarker === undefined ? undefined : firstMarker.text).toBe('Smoke suite');
        expect(firstRegion === undefined ? undefined : firstRegion.anchor.x).not.toBe(99);
    });
});

describe('view', () => {
    it('RISK-app-tam-57 defaults to the mindsets alone, with their names on', () => {
        expect(viewOf(createDefaultModel())).toEqual({ avoidZones: false, regionLabels: true });
    });

    it('RISK-app-tam-34 merges one toggle at a time into the payload', () => {
        const model = createDefaultModel();
        setView(model, { avoidZones: true });
        expect(model.view).toEqual({ avoidZones: true, regionLabels: true });
        setView(model, { regionLabels: false });
        expect(model.view).toEqual({ avoidZones: true, regionLabels: false });
        const parsed = parseModel(model);
        expect(parsed ? parsed.view : undefined).toEqual(model.view);
    });

    it('rejects a partial view block rather than half-changing the sheet', () => {
        const model = createDefaultModel();
        expect(parseModel(patched(model, { view: { avoidZones: true } }))).toBeUndefined();
        expect(
            parseModel(patched(model, { view: { avoidZones: 'yes', regionLabels: true } }))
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
