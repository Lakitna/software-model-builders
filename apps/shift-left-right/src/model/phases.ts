/**
Phases: where a band sits along the x axis, and the operations that add, remove and reorder bands.

A phase is a labelled band; its position is derived from the count, so the position helpers are pure
functions of the model rather than stored coordinates.
*/

import type { GraphModel } from './types';
import { MAX_PHASES, MIN_PHASES, clampCoord } from './types';

// --- Phase positions ---------------------------------------------------------

/**
 * X position (0..100, integer) of each phase tick: the CENTER of an equal-width band, so the
 * first and last labels sit half a band away from the plot edges and the layout scales with any
 * phase count (one phase → centered). Rounded so the value survives the 0..100 integer
 * coordinate invariant on both the render side (ticks) and the snap side (points) and across
 * URL round-trips.
 */
export function phasePositions(count: number): number[] {
    const positions: number[] = [];
    for (let index = 0; index < count; index++) {
        positions.push(Math.round(((index + 0.5) / count) * 100));
    }
    return positions;
}

/**
The phase tick x (0..100) nearest to `x`.
*/
export function nearestPhaseX(x: number, count: number): number {
    // No phases means no tick to snap to; the clamped coordinate is the honest answer.
    if (count <= 0) {
        return clampCoord(x);
    }
    const positions = phasePositions(count);
    let [best] = positions;
    let bestDistance = Math.abs(x - best);
    for (const position of positions) {
        const distance = Math.abs(x - position);
        if (!(distance < bestDistance)) {
            continue;
        }

        best = position;
        bestDistance = distance;
    }
    return best;
}

/**
 * X positions (0..100) of the edges between adjacent phase bands: `count + 1` boundaries running
 * from 0 to 100. A moment in time (a release, a go/no-go gate) naturally sits on an edge rather
 * than at a band center, so events snap here — distinct from curve points, which snap to the
 * `phasePositions` centers. Rounded to stay within the 0..100 integer coordinate invariant.
 */
export function phaseBoundaries(count: number): number[] {
    // No phases means no boundaries. Without this guard the single boundary is `0 / 0` → NaN.
    if (count <= 0) {
        return [];
    }
    const boundaries: number[] = [];
    for (let index = 0; index <= count; index++) {
        boundaries.push(Math.round((index / count) * 100));
    }
    return boundaries;
}

/**
The phase-boundary x (0..100) nearest to `x`.
*/
export function nearestBoundaryX(x: number, count: number): number {
    // Same zero-phase case as `nearestPhaseX`: there is no edge to snap to.
    if (count <= 0) {
        return clampCoord(x);
    }
    const boundaries = phaseBoundaries(count);
    let [best] = boundaries;
    let bestDistance = Math.abs(x - best);
    for (const boundary of boundaries) {
        const distance = Math.abs(x - boundary);
        if (!(distance < bestDistance)) {
            continue;
        }

        best = boundary;
        bestDistance = distance;
    }
    return best;
}

// --- Phase operations --------------------------------------------------------

export function canAddPhase(model: GraphModel): boolean {
    return model.phases.length < MAX_PHASES;
}

export function canRemovePhase(model: GraphModel): boolean {
    return model.phases.length > MIN_PHASES;
}

/**
Append a phase at the right end of the axis.
*/
export function didAddPhase(model: GraphModel): boolean {
    if (!canAddPhase(model)) {
        return false;
    }
    model.phases.push({ label: `Phase ${String(model.phases.length + 1)}` });
    return true;
}

export function didRemovePhase(model: GraphModel, index: number): boolean {
    if (!canRemovePhase(model) || index < 0 || index >= model.phases.length) {
        return false;
    }
    model.phases.splice(index, 1);
    return true;
}

/**
 * Move the phase at `from` to index `to`. Tick positions are positional (evenly spaced by
 * index), so reordering swaps the labels only — curves are untouched.
 */
export function didReorderPhase(model: GraphModel, from: number, to: number): boolean {
    if (from < 0 || from >= model.phases.length) {
        return false;
    }
    const target = Math.max(0, Math.min(model.phases.length - 1, to));
    if (target === from) {
        return false;
    }
    const [phase] = model.phases.splice(from, 1);
    model.phases.splice(target, 0, phase);
    return true;
}
