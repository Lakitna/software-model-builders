/**
 * URL state: the whole graph model travels in the page URL as base64url DEFLATE of the compact
 * wire JSON in the `#p=` hash parameter, so any model can be shared by copying the link.
 * Written with `history.replaceState` (no history entries) and read back + validated on load.
 *
 * Both the DEFLATE + base64url envelope and the `#p=`/`#s=` handling are shared (`@repo/builder`,
 * `@repo/ui`); this file owns only the graph's wire shape.
 *
 * Wire format (version 1) is compact but still readable JSON:
 * - phases are plain strings ("Pre-merge"), not {label} objects;
 * - curve points are [x, y] tuples, not {x, y} objects;
 * - events are [label, note, x] tuples (always present, possibly empty);
 * - fields at their default are omitted: empty notes, numericAxis=false, smooth=true,
 *   opacity=DEFAULT_OPACITY.
 * `title` and `yAxisTitle` are always written (as "" when unset) so the decoded model satisfies
 * the strict shape `parseModel` requires. The in-memory model keeps its explicit object shape;
 * only this encoding is compact.
 *
 * The visual style is chrome, not model data: it travels as a sibling `#s=` hash parameter
 * (omitted for the default 'classic'), never inside the `#p=` payload.
 */

import { decodeHashPayload, encodeHashPayload } from '@repo/builder';
import { type PatternName, shapeOpacity } from '@repo/styles';
import { type HashReadResult, createHashState } from '@repo/ui';

import {
    type CurvePoint,
    DEFAULT_OPACITY,
    type GraphModel,
    MODEL_VERSION,
    parseModel,
} from './model';
import { DEFAULT_STYLE_ID, isValidStyleId } from './styles';

interface WireCurve {
    label: string;
    color: string;
    /**
    Only present when true — the default (style palette / stored color) is omitted.
    */
    colorCustom?: true;
    /**
    Per-curve fill overrides, same vocabulary as a pyramid layer. Omitted when unset.
    */
    fillPattern?: PatternName;
    patternColor?: string;
    // Hatch density multiplier (0.5–3); omitted at the style's own density.
    patternScale?: number;
    gradientColors?: string[];
    // Gradient direction in CSS degrees; omitted at the default diagonal.
    gradientAngle?: number;
    notes?: string;
    smooth?: boolean;
    opacity?: number;
    points: [number, number][];
}

interface WireModel {
    version: number;
    title: string;
    yAxisTitle: string;
    numericAxis?: boolean;
    phases: string[];
    events: [string, string, number][];
    curves: WireCurve[];
}

function toWire(model: GraphModel): WireModel {
    return {
        version: MODEL_VERSION,
        title: model.title ?? '',
        yAxisTitle: model.yAxisTitle ?? '',
        ...(model.numericAxis && { numericAxis: true }),
        phases: model.phases.map((phase) => phase.label),
        events: model.events.map((event): [string, string, number] => [
            event.label,
            event.note,
            event.x,
        ]),
        curves: model.curves.map((curve) => {
            const entry: WireCurve = {
                label: curve.label,
                color: curve.color,
                points: curve.points.map((point): [number, number] => [point.x, point.y]),
            };
            if (curve.colorCustom === true) {
                entry.colorCustom = true;
            }
            if (curve.fillPattern !== undefined) {
                entry.fillPattern = curve.fillPattern;
            }
            if (curve.patternColor !== undefined) {
                entry.patternColor = curve.patternColor;
            }
            if (curve.patternScale !== undefined) {
                entry.patternScale = curve.patternScale;
            }
            if (curve.gradientColors !== undefined) {
                entry.gradientColors = [...curve.gradientColors];
            }
            if (curve.gradientAngle !== undefined) {
                entry.gradientAngle = curve.gradientAngle;
            }
            if (curve.notes !== '') {
                entry.notes = curve.notes;
            }
            if (!curve.smooth) {
                entry.smooth = false;
            }
            const opacity = shapeOpacity(curve, DEFAULT_OPACITY);
            if (opacity !== DEFAULT_OPACITY) {
                entry.opacity = opacity;
            }
            return entry;
        }),
    };
}

/**
Expand the compact wire shape into the explicit object shape parseModel validates.
*/
function fromWire(wire: WireModel): unknown {
    return {
        version: wire.version,
        title: wire.title,
        yAxisTitle: wire.yAxisTitle,
        numericAxis: wire.numericAxis === true,
        phases: wire.phases.map((label) => ({ label })),
        events: wire.events.map(([label, note, x]) => ({ label, note, x })),
        curves: wire.curves.map((curve) => ({
            label: curve.label,
            color: curve.color,
            ...(curve.colorCustom === true && { colorCustom: true }),
            ...(curve.fillPattern !== undefined && { fillPattern: curve.fillPattern }),
            ...(curve.patternColor !== undefined && { patternColor: curve.patternColor }),
            ...(curve.patternScale !== undefined && { patternScale: curve.patternScale }),
            ...(curve.gradientColors !== undefined && {
                gradientColors: [...curve.gradientColors],
            }),
            ...(curve.gradientAngle !== undefined && { gradientAngle: curve.gradientAngle }),
            notes: curve.notes ?? '',
            smooth: curve.smooth ?? true,
            opacity: curve.opacity ?? DEFAULT_OPACITY,
            points: curve.points.map(([x, y]): CurvePoint => ({ x, y })),
        })),
    };
}

/**
Encode a model as URL-safe base64 of the DEFLATE'd compact wire JSON (UTF-8 safe).
*/
export async function encodeModel(model: GraphModel): Promise<string> {
    return encodeHashPayload(toWire(model));
}

/**
Whether a decoded payload is the compact wire shape rather than the explicit model.

`phases` is the discriminator: strings on the wire, `{label}` objects in the model. That is the only
difference that matters here, and it saves carrying an encoding flag through the shared decoder.
*/
function isWireModel(value: unknown): value is WireModel {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const { phases } = value as { phases?: unknown };
    return Array.isArray(phases) && phases.every((phase: unknown) => typeof phase === 'string');
}

/**
Decode a `#p=` payload back into a validated model, or undefined when invalid.

The encoding fallback lives in `decodeHashPayload`; this only maps the body. The two shapes differ:
the current one is the compact wire form, while a pre-release link carries the explicit model
itself — so `fromWire` applies to one and `parseModel` straight to the other.
*/
export async function decodeModel(encoded: string): Promise<GraphModel | undefined> {
    try {
        const payload = await decodeHashPayload(encoded);
        if (isWireModel(payload)) {
            return payload.version === MODEL_VERSION ? parseModel(fromWire(payload)) : undefined;
        }
        return parseModel(payload);
    } catch {
        return undefined;
    }
}

/**
The URL binding for this builder: `#p=` carries the graph's compact wire form, `#s=` its style.
`createHashState` owns the presence check, the style validation and the default-style omission.
*/
const hashState = createHashState<GraphModel>({
    encodeModel,
    decodeModel,
    isValidStyleId,
    defaultStyleId: DEFAULT_STYLE_ID,
});

/**
Read `#p=`/`#s=` for boot and for `hashchange`.
*/
export async function readHash(): Promise<HashReadResult<GraphModel>> {
    return hashState.read();
}

/**
Write the model + active style into the URL without a history entry.
*/
export async function writeStateToHash(model: GraphModel, styleId: string): Promise<void> {
    return hashState.write(model, styleId);
}
