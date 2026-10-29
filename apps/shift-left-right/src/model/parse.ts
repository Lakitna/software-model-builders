/**
Validation: untrusted JSON in, a graph model out — or `undefined`.

Every field is checked against the bounds in `./types`; a payload from another version, or one with a
field out of range, is rejected whole rather than repaired. Used for the URL payload and for history
snapshots.
*/

import { isFiniteNumber, isHexColor, isHexColorList, isRecord } from '@repo/builder';
import type { PatternName } from '@repo/styles';
import {
    DEFAULT_GRADIENT_ANGLE,
    GRADIENT_STOP_BOUNDS,
    clampPatternScale,
    isPatternName,
    normalizeGradientAngle,
} from '@repo/styles';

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

function lowercaseAll(values: readonly string[]): string[] {
    return values.map((value) => value.toLowerCase());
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

/**
The optional fill overrides a curve may carry — the same vocabulary as a pyramid layer: a hatch
name, a hex tint, a scale and 2–8 hex gradient stops plus their direction. Undefined when any present
value is malformed.
*/
interface WireFillFields {
    readonly colorCustom?: boolean;
    readonly fillPattern?: PatternName;
    readonly patternColor?: string;
    readonly patternScale?: number;
    readonly gradientColors?: string[];
    readonly gradientAngle?: number;
}

function readFillFields(object: Record<string, unknown>): WireFillFields | undefined {
    const { colorCustom, fillPattern, patternColor, patternScale, gradientColors, gradientAngle } =
        object;
    const isInvalid =
        (colorCustom !== undefined && typeof colorCustom !== 'boolean') ||
        (fillPattern !== undefined && !isPatternName(fillPattern)) ||
        (patternColor !== undefined && !isHexColor(patternColor)) ||
        (patternScale !== undefined && !isFiniteNumber(patternScale)) ||
        (gradientColors !== undefined && !isHexColorList(gradientColors, GRADIENT_STOP_BOUNDS)) ||
        (gradientAngle !== undefined && !isFiniteNumber(gradientAngle));
    return isInvalid
        ? undefined
        : { colorCustom, fillPattern, patternColor, patternScale, gradientColors, gradientAngle };
}

/**
The curve's fill overrides as they get stored: colours lower-cased, a scale clamped and elided at the
style's own density. Kept out of `parseCurve` so that function stays inside its complexity budget.
*/
function fillOverrides(fills: WireFillFields): Partial<Curve> {
    const patternScale =
        fills.patternScale === undefined ? undefined : clampPatternScale(fills.patternScale);
    const gradientColors =
        fills.gradientColors === undefined ? undefined : lowercaseAll(fills.gradientColors);
    // The direction only means anything with stops, and the default diagonal is never stored.
    const gradientAngle =
        gradientColors === undefined || fills.gradientAngle === undefined
            ? undefined
            : normalizeGradientAngle(fills.gradientAngle);
    return {
        ...(fills.colorCustom === true && { colorCustom: true }),
        ...(fills.fillPattern !== undefined && { fillPattern: fills.fillPattern }),
        ...(fills.patternColor !== undefined && {
            patternColor: fills.patternColor.toLowerCase(),
        }),
        // One is the style's own density, so it is never stored.
        ...(patternScale !== undefined && patternScale !== 1 && { patternScale }),
        ...(gradientColors !== undefined && { gradientColors }),
        ...(gradientAngle !== undefined &&
            gradientAngle !== DEFAULT_GRADIENT_ANGLE && { gradientAngle }),
    };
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
    const fills = readFillFields(object);
    if (fills === undefined) {
        return undefined;
    }
    return {
        label,
        color: color.toLowerCase(),
        ...fillOverrides(fills),
        notes,
        points,
        smooth,
        opacity,
    };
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
        curves: source.curves.map((curve) => ({
            label: curve.label,
            color: curve.color,
            ...(curve.colorCustom === true && { colorCustom: true }),
            ...(curve.fillPattern !== undefined && { fillPattern: curve.fillPattern }),
            ...(curve.patternColor !== undefined && { patternColor: curve.patternColor }),
            ...(curve.gradientColors !== undefined && {
                gradientColors: [...curve.gradientColors],
            }),
            notes: curve.notes,
            smooth: curve.smooth,
            opacity: curve.opacity,
            points: curve.points.map((point) => ({ x: point.x, y: point.y })),
        })),
    };
}
