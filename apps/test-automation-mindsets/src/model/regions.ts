/**
The mindset parameters: the two literals a preset copies into a model (`./presets`). The original's
readable curves become the closed polygons the renderer and the hit test work with when `FULL` and
`SIMPLIFIED` are built at module load; nothing downstream ever sees a curve.
*/
import type { AvoidSpec, ModelPoint, RegionSpec } from './types';

/**
Everything a preset changes.
*/
export interface RegionParameters {
    readonly regions: readonly RegionSpec[];
    readonly avoid: readonly AvoidSpec[];
}

const point = (x: number, y: number): ModelPoint => ({ x, y });

// --- The original's curves, verbatim (x = test scope %, y = people) ------------------------------

/**
The person/team edge: below this line one person is carrying too much test scope.
*/
const PEOPLE: readonly ModelPoint[] = [
    point(20, 1),
    point(30, 2),
    point(35.5, 3),
    point(40, 4),
    point(44.3, 5),
    point(50, 6),
    point(59, 7),
    point(70, 8),
    point(80, 9),
    point(100, 9.8),
];

/**
The team/department edge, read from the top down: above this line a team is carrying too much.
*/
const TEAM_EDGE: readonly ModelPoint[] = [
    point(7, 100),
    point(7.4, 90),
    point(7.9, 80),
    point(8.6, 70),
    point(9.6, 60),
    point(11, 50),
    point(13, 40),
    point(16, 30),
    point(23, 20),
    point(50, 10),
];

/**
The department edge, read from the top down: above this line a department is carrying too much.
*/
const DEPARTMENT_EDGE: readonly ModelPoint[] = [
    point(2, 1000),
    point(2.05, 900),
    point(2.1, 800),
    point(2.2, 700),
    point(2.4, 600),
    point(2.6, 500),
    point(3, 400),
    point(3.5, 300),
    point(4.6, 200),
    point(7, 100),
];

/**
The cherry-pick/everything edge, read from the bottom up.
*/
const CHERRY: readonly ModelPoint[] = [
    point(12, 1),
    point(17, 2),
    point(20, 3),
    point(22, 4),
    point(24, 5),
    point(26, 6),
    point(28, 7),
    point(30, 8),
    point(32, 9),
    point(35, 10),
];

const reversed = (points: readonly ModelPoint[]): ModelPoint[] => points.toReversed();

/**
The five regions of the original's full model, as closed polygons.

Each one is the *allowed* area: the avoid zones are its complement inside their band, so a point is
either in a region or in an avoid zone, never both.
*/
const FULL_REGIONS: readonly RegionSpec[] = [
    {
        id: 'first-steps',
        label: 'First steps',
        icon: 'footprints',
        anchor: point(1, 5),
        boundary: [point(0, 1), point(2, 1), point(2, 10), point(0, 10)],
    },
    {
        id: 'cherry-pick',
        label: 'Cherry pick',
        icon: 'cherry',
        // Well inside the cherry band (2–24 % at y = 5) and clear of the first-steps chip, which
        // is clamped against the plot's left edge.
        anchor: point(19, 5),
        // Up the x = 2 edge, along the cherry curve, back along y = 10.
        boundary: [point(2, 1), ...CHERRY, point(2, 10)],
    },
    {
        id: 'everything',
        label: 'Everything',
        icon: 'rocket',
        anchor: point(38, 5),
        // Along the bottom to the person curve, up it, then back down the cherry curve.
        boundary: [point(12, 1), ...PEOPLE, point(100, 10), ...reversed(CHERRY).slice(0, -1)],
    },
    {
        id: 'multi-team',
        label: 'Multi team',
        icon: 'handshake',
        anchor: point(8, 25),
        boundary: [point(0, 10), ...reversed(TEAM_EDGE), point(0, 100)],
    },
    {
        id: 'enterprise',
        label: 'Enterprise',
        icon: 'globe',
        anchor: point(3, 200),
        boundary: [point(0, 100), ...reversed(DEPARTMENT_EDGE), point(0, 1000)],
    },
];

/**
The three avoid zones of the full model: the part of each band its owner cannot carry.
*/
const FULL_AVOID: readonly AvoidSpec[] = [
    {
        id: 'person',
        anchor: point(70, 4.5),
        // Below the person curve, inside the y 1–10 band.
        boundary: [...PEOPLE, point(100, 1)],
    },
    {
        id: 'team',
        anchor: point(70, 30),
        // Above the team curve, inside the y 10–100 band.
        boundary: [...reversed(TEAM_EDGE), point(100, 100), point(100, 10)],
    },
    {
        id: 'department',
        anchor: point(70, 300),
        // Above the department curve, inside the y 100–1000 band.
        boundary: [...reversed(DEPARTMENT_EDGE), point(100, 1000), point(100, 100)],
    },
];

/**
The original's simplified page, expressed in the same units: five blocks on the same axes, one block
of avoid zones. Deliberately crude — the full model is the interesting one.
*/
const block = (left: number, bottom: number, right: number, top: number): ModelPoint[] => [
    point(left, bottom),
    point(right, bottom),
    point(right, top),
    point(left, top),
];

/**
The y centre of a band on a logarithmic axis, so a block's label sits in the middle of what it
covers rather than in the middle of its pixel box.
*/
const bandMiddle = (bottom: number, top: number): number =>
    Math.round(Math.sqrt(bottom * top) * 10) / 10;

const SIMPLIFIED_REGIONS: readonly RegionSpec[] = [
    {
        id: 'first-steps',
        label: 'First steps',
        icon: 'footprints',
        anchor: point(16.5, bandMiddle(1, 10)),
        boundary: block(0, 1, 33, 10),
    },
    {
        id: 'cherry-pick',
        label: 'Cherry pick',
        icon: 'cherry',
        anchor: point(50, bandMiddle(1, 10)),
        boundary: block(33, 1, 67, 10),
    },
    {
        id: 'everything',
        label: 'Everything',
        icon: 'rocket',
        anchor: point(83.5, bandMiddle(1, 10)),
        boundary: block(67, 1, 100, 10),
    },
    {
        id: 'multi-team',
        label: 'Multi team',
        icon: 'handshake',
        anchor: point(16.5, bandMiddle(10, 100)),
        boundary: block(0, 10, 33, 100),
    },
    {
        id: 'enterprise',
        label: 'Enterprise',
        icon: 'globe',
        anchor: point(16.5, bandMiddle(100, 1000)),
        boundary: block(0, 100, 33, 1000),
    },
];

const SIMPLIFIED_AVOID: readonly AvoidSpec[] = [
    {
        id: 'grid',
        anchor: point(66.5, bandMiddle(10, 1000)),
        boundary: block(33, 10, 100, 1000),
    },
];

export const FULL: RegionParameters = { regions: FULL_REGIONS, avoid: FULL_AVOID };

export const SIMPLIFIED: RegionParameters = {
    regions: SIMPLIFIED_REGIONS,
    avoid: SIMPLIFIED_AVOID,
};
