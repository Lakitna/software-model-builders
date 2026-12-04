/**
RISK-app-tam-06 / RISK-app-tam-08 — the axes: one pair for every preset, the y axis logarithmic, and a mapping whose
inverse lands back on every tick.
RISK-app-tam-07 — the mindset regions: point-in-polygon over the model's own polygons, a list rather
than a fixed five.
RISK-app-tam-07 — the avoid zones: the complement of the regions, so a point is in exactly one of the
two.
*/
import { describe, expect, it } from 'vitest';

import type { ModelPoint, PlotBox } from '../../src/model';
import {
    AXIS_X,
    AXIS_Y,
    PRESETS,
    clampPoint,
    createDefaultModel,
    createPresetModel,
    fromScreenX,
    fromScreenY,
    isPointInPolygon,
    mindsetAt,
    toScreenX,
    toScreenY,
    yGridValues,
    yTickLabel,
} from '../../src/model';

const BOX: PlotBox = { x: 120, y: 100, width: 1000, height: 560 };

/**
Points chosen to sit inside a band rather than on a boundary, so the tiling assertion means what it
says.
*/
const XS = [1.7, 3.3, 8.7, 15.1, 21.9, 33.3, 44.4, 55.5, 66.6, 77.7, 88.8, 97.7];
const YS = [1.3, 2.7, 4.1, 6.9, 9.1, 12.3, 25.7, 47.9, 88.1, 151, 333, 777];

const grid = (): ModelPoint[] => YS.flatMap((y) => XS.map((x) => ({ x, y })));

describe('axes', () => {
    it('are one pair, shared by every preset', () => {
        expect(AXIS_X).toMatchObject({ min: 0, max: 100, scale: 'linear' });
        expect(AXIS_Y).toMatchObject({ min: 1, max: 1000, scale: 'log' });
        expect(AXIS_X.ticks).toEqual([0, 20, 40, 60, 80, 100]);
        expect(AXIS_Y.ticks).toEqual([1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000]);
    });

    it('maps x linearly and y logarithmically, and the inverse lands on every tick', () => {
        expect(toScreenX(0, BOX)).toBe(120);
        expect(toScreenX(100, BOX)).toBe(1120);
        // Halfway up the log axis is 10^1.5 people, not 500.
        expect(toScreenY(1, BOX)).toBe(660);
        expect(toScreenY(1000, BOX)).toBe(100);
        expect(toScreenY(10 ** 1.5, BOX)).toBeCloseTo(380, 6);

        for (const value of AXIS_X.ticks) {
            expect(fromScreenX(toScreenX(value, BOX), BOX)).toBeCloseTo(value, 6);
        }
        for (const value of AXIS_Y.ticks) {
            expect(fromScreenY(toScreenY(value, BOX), BOX)).toBeCloseTo(value, 6);
        }
    });

    it('names its y ticks in people, teams, departments and the organization', () => {
        expect(AXIS_Y.ticks.map((tick) => yTickLabel(tick))).toEqual([
            'person',
            '2 people',
            '3 people',
            '5 people',
            'team',
            '2 teams',
            '3 teams',
            '5 teams',
            'department',
            '2 departments',
            '3 departments',
            '5 departments',
            'Organization',
        ]);
    });
});

describe('yGridValues', () => {
    it('covers every log subdivision inside the axis, sorted', () => {
        const values = yGridValues();
        expect(values[0]).toBe(1);
        expect(values.at(-1)).toBe(1000);
        expect(values).toHaveLength(28);
        // Every decade contributes its nine steps; 10 and 100 are the unit changes.
        expect(values).toContain(9);
        expect(values).toContain(10);
        expect(values).toContain(90);
        expect(values).toContain(100);
        expect(values).toContain(900);
        expect(values).toEqual([...values].toSorted((left, right) => left - right));
    });

    it('spaces every decade equally, which is what makes the grid read as a log scale', () => {
        const box: PlotBox = { x: 0, y: 0, width: 100, height: 1000 };
        const decade = (from: number): number =>
            Math.abs(toScreenY(from, box) - toScreenY(from * 10, box));
        expect(decade(1)).toBeCloseTo(decade(10), 0);
        expect(decade(10)).toBeCloseTo(decade(100), 0);
        // …and every decade carries the same nine subdivisions, so the grid is even in count.
        const perDecade = yGridValues().filter((value) => value < 10);
        expect(perDecade).toHaveLength(9);
    });
});

describe('mindsetAt', () => {
    it('answers the region a point belongs to, on the worked examples', () => {
        const model = createDefaultModel();
        const cases: readonly [ModelPoint, string | undefined][] = [
            [{ x: 1.5, y: 5 }, 'first-steps'],
            [{ x: 10, y: 5 }, 'cherry-pick'],
            [{ x: 30, y: 5 }, 'everything'],
            [{ x: 30, y: 1.5 }, undefined],
            [{ x: 10, y: 40 }, 'multi-team'],
            [{ x: 40, y: 40 }, undefined],
            [{ x: 3, y: 200 }, 'enterprise'],
            [{ x: 5, y: 200 }, undefined],
        ];
        for (const [point, expected] of cases) {
            expect(mindsetAt(model.regions, point)?.id).toBe(expected);
        }
    });

    it('finds every region at its own label anchor', () => {
        for (const preset of [0, 1]) {
            const model = createPresetModel(preset);
            for (const region of model.regions) {
                expect(mindsetAt(model.regions, region.anchor)?.id).toBe(region.id);
            }
        }
    });

    it('tiles the plane: every point is in exactly one region or one avoid zone', () => {
        for (const preset of [0, 1]) {
            const model = createPresetModel(preset);
            const untiled = grid().filter((point) => {
                const isInRegion = mindsetAt(model.regions, point) !== undefined;
                const isInAvoid = model.avoid.some((zone) =>
                    isPointInPolygon(zone.boundary, point)
                );
                return isInRegion === isInAvoid;
            });
            expect(untiled).toEqual([]);
        }
    });

    it('treats a point outside every polygon as unclaimed', () => {
        expect(isPointInPolygon([], { x: 1, y: 1 })).toBe(false);
        expect(
            isPointInPolygon(
                [
                    { x: 0, y: 0 },
                    { x: 1, y: 0 },
                    { x: 1, y: 1 },
                ],
                { x: 5, y: 5 }
            )
        ).toBe(false);
    });
});

describe('presets', () => {
    it('ship Full and Simplified', () => {
        expect(PRESETS.map((preset) => preset.name)).toEqual(['Full', 'Simplified']);
    });

    it('differ only in their mindset parameters, and keep the five ids', () => {
        const full = createPresetModel(0);
        const simplified = createPresetModel(1);
        expect(simplified.regions.map((region) => region.id)).toEqual(
            full.regions.map((region) => region.id)
        );
        expect(simplified.regions.map((region) => region.label)).toEqual(
            full.regions.map((region) => region.label)
        );
        expect(simplified.markers).toEqual([]);
        // The simplified blocks are rectangles; the full ones follow the curves.
        for (const region of simplified.regions) {
            expect(region.boundary).toHaveLength(4);
        }
        expect(simplified.avoid).toHaveLength(1);
    });

    it('fall back to the Full preset for an unknown index', () => {
        expect(createPresetModel(99)).toEqual(createPresetModel(0));
    });
});

describe('clampPoint', () => {
    it('keeps a point inside the plane', () => {
        expect(clampPoint({ x: -4, y: 0.2 })).toEqual({ x: 0, y: 1 });
        expect(clampPoint({ x: 140, y: 5000 })).toEqual({ x: 100, y: 1000 });
        expect(clampPoint({ x: 42.345, y: 12.345 })).toEqual({ x: 42.35, y: 12.35 });
    });
});
