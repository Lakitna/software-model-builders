/**
The plane: one pair of axes and the arithmetic that maps between model units and pixels.

The axes are app data, not model data — every preset and every shared link draws on the same ones.
*/
import type { ModelPoint, RegionSpec } from './types';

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
