/**
`parseModel` is the gate between a share link and the renderer, so it whitelists: every field it
keeps is copied, nothing is passed through by reference. A payload that is *nearly* right is not
partly applied — it is rejected whole.
*/
import {
    isFiniteNumber,
    isHexColor,
    isNonEmptyString,
    isRecord,
    readShapeFillFields,
    shapeFillOverrides,
} from '@repo/builder';
import type { ShapeFill } from '@repo/styles';

import {
    MAX_MARKERS,
    MIN_POLYGON_POINTS,
    MODEL_VERSION,
    type AvoidSpec,
    type Marker,
    type MindsetsModel,
    type ModelPoint,
    type ModelView,
    type RegionSpec,
} from './types';

const parsePoint = (value: unknown): ModelPoint | undefined =>
    isRecord(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y)
        ? { x: value.x, y: value.y }
        : undefined;

const parsePolygon = (value: unknown): ModelPoint[] | undefined => {
    if (!Array.isArray(value) || value.length < MIN_POLYGON_POINTS) {
        return undefined;
    }
    const points = value.map((entry: unknown) => parsePoint(entry));
    return points.every((entry) => entry !== undefined) ? points : undefined;
};

const parseRegion = (value: unknown): RegionSpec | undefined => {
    if (!isRecord(value) || !isNonEmptyString(value.id) || typeof value.label !== 'string') {
        return undefined;
    }
    const anchor = parsePoint(value.anchor);
    const boundary = parsePolygon(value.boundary);
    if (anchor === undefined || boundary === undefined) {
        return undefined;
    }
    return {
        id: value.id,
        label: value.label,
        icon: typeof value.icon === 'string' ? value.icon : 'dot',
        anchor,
        boundary,
    };
};

const parseAvoid = (value: unknown): AvoidSpec | undefined => {
    if (!isRecord(value) || !isNonEmptyString(value.id)) {
        return undefined;
    }
    const anchor = parsePoint(value.anchor);
    const boundary = parsePolygon(value.boundary);
    return anchor === undefined || boundary === undefined
        ? undefined
        : { id: value.id, anchor, boundary };
};

const parseMarker = (value: unknown): Marker | undefined => {
    if (!isRecord(value) || !isNonEmptyString(value.id) || typeof value.text !== 'string') {
        return undefined;
    }
    const at = parsePoint(value.at);
    if (at === undefined) {
        return undefined;
    }
    let target: ModelPoint | undefined;
    if (value.target !== null && value.target !== undefined) {
        target = parsePoint(value.target);
        if (target === undefined) {
            return undefined;
        }
    }
    const marker: Marker = { id: value.id, text: value.text, at, target };
    if (value.fill !== undefined) {
        const fill = parseShapeFill(value.fill);
        if (fill === undefined) {
            return undefined;
        }
        marker.fill = fill;
    }
    if (isNonEmptyString(value.arrow)) {
        marker.arrow = value.arrow;
    }
    return marker;
};

/**
A stored fill, whitelisted field by field: `color` must be a hex colour and a present `opacity` a
finite number (both app-side; the shared codec excludes them), and the shared codec validates the
rest. A malformed field rejects the whole fill.
*/
export function parseShapeFill(value: unknown): ShapeFill | undefined {
    if (!isRecord(value) || !isHexColor(value.color)) {
        return undefined;
    }
    const { opacity } = value;
    if (opacity !== undefined && !isFiniteNumber(opacity)) {
        return undefined;
    }
    const fields = readShapeFillFields(value);
    if (fields === undefined) {
        return undefined;
    }
    const base = { color: value.color.toLowerCase() };
    if (opacity !== undefined) {
        return Object.assign(shapeFillOverrides(fields), base, { opacity });
    }
    return Object.assign(shapeFillOverrides(fields), base);
}

function parseFills(value: unknown): Record<string, ShapeFill> | undefined {
    if (!isRecord(value)) {
        return undefined;
    }
    const fills: Record<string, ShapeFill> = {};
    for (const [id, entry] of Object.entries(value)) {
        const fill = parseShapeFill(entry);
        if (fill === undefined) {
            return undefined;
        }
        fills[id] = fill;
    }
    return fills;
}

/**
Validate a decoded payload; `undefined` when it is not this builder's model (version bumped,
different app's share link, tampered data).
*/
export function parseModel(raw: unknown): MindsetsModel | undefined {
    if (
        !isRecord(raw) ||
        raw.version !== MODEL_VERSION ||
        !Array.isArray(raw.regions) ||
        raw.regions.length === 0 ||
        !Array.isArray(raw.avoid) ||
        !Array.isArray(raw.markers)
    ) {
        return undefined;
    }

    const regions = parseRegions(raw.regions);
    const avoid = regions === undefined ? undefined : parseAvoidZones(raw.avoid, regions);
    const markers = avoid === undefined ? undefined : parseMarkers(raw.markers);
    if (regions === undefined || avoid === undefined || markers === undefined) {
        return undefined;
    }

    const model: MindsetsModel = { version: MODEL_VERSION, regions, avoid, markers };
    if (typeof raw.title === 'string') {
        model.title = raw.title;
    }
    if (typeof raw.descriptor === 'string') {
        model.descriptor = raw.descriptor;
    }
    if (raw.fills !== undefined) {
        const fills = parseFills(raw.fills);
        if (fills === undefined) {
            return undefined;
        }
        model.fills = fills;
    }
    if (raw.view !== undefined) {
        const view = parseView(raw.view);
        if (view === undefined) {
            return undefined;
        }
        model.view = view;
    }
    return model;
}

/**
A stored view block: both flags, booleans, nothing else. A partial one is rejected rather than
silently defaulted, so a tampered link cannot half-change the sheet.
*/
function parseView(value: unknown): ModelView | undefined {
    if (!isRecord(value)) {
        return undefined;
    }
    return typeof value.avoidZones === 'boolean' && typeof value.regionLabels === 'boolean'
        ? { avoidZones: value.avoidZones, regionLabels: value.regionLabels }
        : undefined;
}

function parseRegions(value: readonly unknown[]): RegionSpec[] | undefined {
    const regions: RegionSpec[] = [];
    const ids = new Set<string>();
    for (const entry of value) {
        const region = parseRegion(entry);
        if (region === undefined || ids.has(region.id)) {
            return undefined;
        }
        ids.add(region.id);
        regions.push(region);
    }
    return regions;
}

function parseAvoidZones(
    value: readonly unknown[],
    regions: readonly RegionSpec[]
): AvoidSpec[] | undefined {
    const ids = new Set(regions.map((region) => region.id));
    const avoid: AvoidSpec[] = [];
    for (const entry of value) {
        const zone = parseAvoid(entry);
        if (zone === undefined || ids.has(zone.id)) {
            return undefined;
        }
        ids.add(zone.id);
        avoid.push(zone);
    }
    return avoid;
}

function parseMarkers(value: readonly unknown[]): Marker[] | undefined {
    if (value.length > MAX_MARKERS) {
        return undefined;
    }
    const markers: Marker[] = [];
    const ids = new Set<string>();
    for (const entry of value) {
        const marker = parseMarker(entry);
        if (marker === undefined || ids.has(marker.id)) {
            return undefined;
        }
        ids.add(marker.id);
        markers.push(marker);
    }
    return markers;
}
