/**
The plane: one pair of axes, the two mindset parameter blocks, and the arithmetic that maps between
model units and pixels.

The axes are app data, not model data — every preset and every shared link draws on the same ones.
The mindset parameters are app data too: they are the two literals a preset copies into a model
(`./presets`), and `compose()` is what turns the original's readable curves into the closed polygons
the renderer and the hit test work with. Nothing downstream ever sees a curve.
*/
import type { AvoidSpec, ModelPoint, RegionSpec } from './types';

export interface AxisSpec {
    readonly min: number;
    readonly max: number;
    readonly scale: 'linear' | 'log';
    readonly label: string;
    readonly ticks: readonly number[];
}

export const AXIS_X: AxisSpec = {
    min: 0,
    max: 100,
    scale: 'linear',
    label: 'Test scope',
    ticks: [0, 20, 40, 60, 80, 100],
};

export const AXIS_Y: AxisSpec = {
    min: 1,
    max: 1000,
    scale: 'log',
    label: 'Organization scope',
    ticks: [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000],
};

/**
The rectangle a sheet gives the plane, in pixels.
*/
export interface PlotBox {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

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

// --- Mapping -----------------------------------------------------------------------------------

const Y_DECADES = Math.log10(AXIS_Y.max) - Math.log10(AXIS_Y.min);

/**
Test scope percent to a pixel x inside `box`.
*/
export function toScreenX(x: number, box: PlotBox): number {
    const ratio = (x - AXIS_X.min) / (AXIS_X.max - AXIS_X.min);
    return box.x + ratio * box.width;
}

/**
People to a pixel y inside `box`. The axis is logarithmic, so this is the one mapping that has to be
right: a misplaced tick is invisible on screen and wrong in every export.
*/
export function toScreenY(y: number, box: PlotBox): number {
    const ratio = (Math.log10(Math.max(y, AXIS_Y.min)) - Math.log10(AXIS_Y.min)) / Y_DECADES;
    return box.y + (1 - ratio) * box.height;
}

export function fromScreenX(px: number, box: PlotBox): number {
    const ratio = (px - box.x) / box.width;
    return AXIS_X.min + ratio * (AXIS_X.max - AXIS_X.min);
}

export function fromScreenY(py: number, box: PlotBox): number {
    const ratio = 1 - (py - box.y) / box.height;
    return 10 ** (Math.log10(AXIS_Y.min) + ratio * Y_DECADES);
}

/**
Round to two decimals, the precision a model unit is stored at.
*/
const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
Round a point to the model's stored precision without restricting it to the plane: a marker may sit
outside the axes, over the sheet's margin (`MARKER_EDGE_INSET` in `render/marker-layout.ts`).
*/
export function roundPoint(subject: ModelPoint): ModelPoint {
    return { x: round2(subject.x), y: round2(subject.y) };
}

/**
Every logarithmic subdivision inside the axis, so the grid shows the scale rather than only the
labelled values: 1–9, 10–90, 100–900 and 1000. The labels stay on `AXIS_Y.ticks`.
*/
export function yGridValues(): number[] {
    const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const decades = [0, 1, 2, 3];
    return steps
        .flatMap((step) => decades.map((decade) => step * 10 ** decade))
        .filter((value) => value >= AXIS_Y.min && value <= AXIS_Y.max)
        .toSorted((left, right) => left - right);
}

/**
The word form of a y tick, as the original writes it: `1` is a person, `10` a team, `100` a
department, `1000` the organization.
*/
export function yTickLabel(value: number): string {
    if (value >= 1000) {
        return 'Organization';
    }
    const magnitude = 10 ** Math.floor(Math.log10(value));
    const count = Math.round((value / magnitude) * 100) / 100;
    if (magnitude === 1) {
        return count === 1 ? 'person' : `${String(count)} people`;
    }
    if (magnitude === 10) {
        return count === 1 ? 'team' : `${String(count)} teams`;
    }
    if (magnitude === 100) {
        return count === 1 ? 'department' : `${String(count)} departments`;
    }
    return String(value);
}

// --- Hit testing -------------------------------------------------------------------------------

/**
Ray casting: is `subject` inside `polygon`? Points exactly on an edge are not guaranteed either way,
which is why `mindsetAt` fixes the order instead of relying on this.
*/
export function isPointInPolygon(polygon: readonly ModelPoint[], subject: ModelPoint): boolean {
    let isInside = false;
    for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
        const current = polygon[index];
        const before = polygon[previous];
        const isCrosses = current.y > subject.y !== before.y > subject.y;
        if (
            isCrosses &&
            subject.x <
                ((before.x - current.x) * (subject.y - current.y)) / (before.y - current.y) +
                    current.x
        ) {
            isInside = !isInside;
        }
    }
    return isInside;
}

/**
Which mindset a point belongs to, or `undefined` inside an avoid zone. The first region in the list
wins, so a point on a shared edge always answers the same way.
*/
export function mindsetAt(
    regions: readonly RegionSpec[],
    subject: ModelPoint
): RegionSpec | undefined {
    return regions.find((region) => isPointInPolygon(region.boundary, subject));
}

/**
Clamp a point into the plane. This is what a press **on the plane** means (`toModelOf`), not a bound
on every point a marker may hold: a marker's plate may sit over an axis or the sheet's margin
(`clampMarkerAt` clamps it to the sheet), so a drag or a nudge from there is not pulled in here.
*/
export function clampPoint(subject: ModelPoint): ModelPoint {
    return roundPoint({
        x: Math.min(AXIS_X.max, Math.max(AXIS_X.min, subject.x)),
        y: Math.min(AXIS_Y.max, Math.max(AXIS_Y.min, subject.y)),
    });
}
