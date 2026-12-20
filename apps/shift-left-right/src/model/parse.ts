/**
Validation: untrusted JSON in, a graph model out — or `undefined`.

The bounds in `./types` are enforced field by field; a payload from another version, or one whose
fields are the wrong type or shape, is rejected whole rather than repaired. A numeric coordinate or
opacity that is out of range or fractional is sanitised instead: `clampCoord`/`clampOpacity` round it
and clamp it into range, as a hand-edited link can carry an out-of-range value. Used for the URL
payload and for history snapshots.
*/

import { isHexColor, isRecord, readShapeFillFields, shapeFillOverrides } from '@repo/builder';

import type { Curve, CurvePoint, GraphEvent, GraphModel, Phase } from './types';
import {
    DEFAULT_OPACITY,
    MAX_CURVES,
    MAX_EVENTS,
    MAX_PHASES,
    MAX_POINTS,
    MIN_CURVES,
    MIN_PHASES,
    MIN_POINTS,
    MODEL_VERSION,
    clampCoord,
    clampOpacity,
} from './types';

function record(input: unknown): Record<string, unknown> | undefined {
    return isRecord(input) ? input : undefined;
}

function parsePoint(input: unknown): CurvePoint | undefined {
    const object = record(input);
    if (object === undefined) {
        return undefined;
    }
    const { x, y } = object;
    return typeof x === 'number' &&
        typeof y === 'number' &&
        Number.isFinite(x) &&
        Number.isFinite(y)
        ? { x: clampCoord(x), y: clampCoord(y) }
        : undefined;
}

function parseCurve(input: unknown): Curve | undefined {
    const object = record(input);
    if (object === undefined) {
        return undefined;
    }
    const { label, notes, color, smooth } = object;
    // The cheap `typeof` guards run first; the call/member checks follow once they are known safe.
    if (
        typeof label !== 'string' ||
        typeof notes !== 'string' ||
        typeof color !== 'string' ||
        typeof smooth !== 'boolean' ||
        !Array.isArray(object.points) ||
        !isHexColor(color) ||
        object.points.length < MIN_POINTS ||
        object.points.length > MAX_POINTS
    ) {
        return undefined;
    }

    const points: CurvePoint[] = [];
    for (const rawPoint of object.points) {
        const point = parsePoint(rawPoint);
        if (point === undefined) {
            return undefined;
        }
        points.push(point);
    }
    // Keep the invariant that points are sorted by ascending x.
    points.sort((a, b) => a.x - b.x);

    // Strict like every other field: an absent opacity is the documented default, but a present
    // one of the wrong type rejects the payload instead of being silently repaired.
    const rawOpacity = object.opacity;
    if (rawOpacity !== undefined && typeof rawOpacity !== 'number') {
        return undefined;
    }
    const opacity = rawOpacity === undefined ? DEFAULT_OPACITY : clampOpacity(rawOpacity);
    const fills = readShapeFillFields(object);
    if (fills === undefined) {
        return undefined;
    }
    return Object.assign(shapeFillOverrides(fills), {
        label,
        color: color.toLowerCase(),
        notes,
        points,
        smooth,
        opacity,
    });
}

function parsePhase(input: unknown): Phase | undefined {
    const object = record(input);
    return object === undefined || typeof object.label !== 'string'
        ? undefined
        : { label: object.label };
}

function parseEvent(input: unknown): GraphEvent | undefined {
    const object = record(input);
    if (object === undefined) {
        return undefined;
    }
    const { label, note, x } = object;
    return typeof label === 'string' &&
        typeof note === 'string' &&
        typeof x === 'number' &&
        Number.isFinite(x)
        ? { label, note, x: clampCoord(x) }
        : undefined;
}

/**
 * Validate and sanitize unknown data (e.g. JSON decoded from the URL) into a GraphModel.
 * Returns undefined when the data cannot be interpreted as a model of the current version. Every
 * field must be present with the right type — there are no lenient defaults, so a malformed
 * payload is rejected rather than silently repaired.
 */
export function parseModel(input: unknown): GraphModel | undefined {
    const object = record(input);
    if (object === undefined) {
        return undefined;
    }

    const { title, yAxisTitle, numericAxis, phases, events, curves } = object;
    // Cheap `typeof` guards first, then the version and array checks. `MIN_EVENTS` is 0, so an
    // "at least" comparison on the event count can never fail and is deliberately absent.
    if (
        typeof title !== 'string' ||
        typeof yAxisTitle !== 'string' ||
        typeof numericAxis !== 'boolean' ||
        object.version !== MODEL_VERSION ||
        !Array.isArray(phases) ||
        !Array.isArray(events) ||
        !Array.isArray(curves) ||
        phases.length < MIN_PHASES ||
        phases.length > MAX_PHASES ||
        events.length > MAX_EVENTS ||
        curves.length < MIN_CURVES ||
        curves.length > MAX_CURVES
    ) {
        return undefined;
    }

    const parsedPhases: Phase[] = [];
    for (const rawPhase of phases) {
        const phase = parsePhase(rawPhase);
        if (phase === undefined) {
            return undefined;
        }
        parsedPhases.push(phase);
    }

    const parsedEvents: GraphEvent[] = [];
    for (const rawEvent of events) {
        const event = parseEvent(rawEvent);
        if (event === undefined) {
            return undefined;
        }
        parsedEvents.push(event);
    }
    parsedEvents.sort((a, b) => a.x - b.x);

    const parsedCurves: Curve[] = [];
    for (const rawCurve of curves) {
        const curve = parseCurve(rawCurve);
        if (curve === undefined) {
            return undefined;
        }
        parsedCurves.push(curve);
    }

    return {
        version: MODEL_VERSION,
        title,
        yAxisTitle,
        numericAxis,
        phases: parsedPhases,
        events: parsedEvents,
        curves: parsedCurves,
    };
}

/**
 * Deep copy with normalized optional fields. Presets hold static models — the editor mutates models
 * in place, so every application of a preset (or initial load) must clone first.
 */
export function cloneModel(source: GraphModel): GraphModel {
    return {
        version: source.version,
        title: source.title ?? '',
        yAxisTitle: source.yAxisTitle ?? '',
        numericAxis: source.numericAxis,
        phases: source.phases.map((phase) => ({ label: phase.label })),
        events: source.events.map((event) => ({
            label: event.label,
            note: event.note,
            x: event.x,
        })),
        curves: source.curves.map((curve) => {
            const cloned: Curve = {
                label: curve.label,
                color: curve.color,
                notes: curve.notes,
                smooth: curve.smooth,
                opacity: curve.opacity,
                points: curve.points.map((point) => ({ x: point.x, y: point.y })),
            };
            if (curve.colorCustom === true) {
                cloned.colorCustom = true;
            }
            if (curve.fillPattern !== undefined) {
                cloned.fillPattern = curve.fillPattern;
            }
            if (curve.patternColor !== undefined) {
                cloned.patternColor = curve.patternColor;
            }
            if (curve.gradientColors !== undefined) {
                cloned.gradientColors = [...curve.gradientColors];
            }
            if (curve.patternScale !== undefined) {
                cloned.patternScale = curve.patternScale;
            }
            if (curve.gradientAngle !== undefined) {
                cloned.gradientAngle = curve.gradientAngle;
            }
            return cloned;
        }),
    };
}
