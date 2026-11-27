/**
 * The gradient ramp's angle, stop bounds and stop arithmetic, split out of the fill rule so the
 * precedence chain in `fills.ts` reads as behaviour rather than as number handling.
 */

import { parseHex, toHex } from './color';

/**
Gradient stops, evenly spaced from one end of the ramp to the other, plus the direction it runs in.
*/
export interface FillGradient {
    readonly stops: readonly string[];
    /**
    CSS degrees: `0` points to the top, `90` to the right. Resolved on every read — a style gradient
    may carry one, a shape's own `gradientAngle` overrides it, and the fallback is
    `DEFAULT_GRADIENT_ANGLE`.
    */
    readonly angle: number;
}

/**
The default direction, in CSS degrees: top-left to bottom-right, which is what every gradient drawn
before the angle existed looked like.
*/
export const DEFAULT_GRADIENT_ANGLE = 135;

/**
How many stops a ramp may have. Two is a gradient; more is a ramp. Eight is where the row still fits
in the popover and the URL still reads.
*/
export const MIN_GRADIENT_STOPS = 2;
export const MAX_GRADIENT_STOPS = 8;

/**
The stop bounds as one object, for the parsers: `isHexColorList` takes its range from the caller, so
this is where every builder reads it from.
*/
export const GRADIENT_STOP_BOUNDS = { min: MIN_GRADIENT_STOPS, max: MAX_GRADIENT_STOPS };

/**
Wrap an angle into `[0, 360)` and round it, so a typed `-10` and a typed `370` land in the same
place. A non-finite value falls back to the default direction.
*/
export function normalizeGradientAngle(value: number | undefined): number {
    if (value === undefined || !Number.isFinite(value)) {
        return DEFAULT_GRADIENT_ANGLE;
    }
    const wrapped = ((Math.round(value) % 360) + 360) % 360;
    return wrapped;
}

/**
Insert a stop after `index`, coloured by the midpoint of its neighbours — so adding a stop deepens the
ramp instead of changing it. Returns a new array; the stop count never passes `MAX_GRADIENT_STOPS`.
*/
export function insertGradientStop(stops: readonly string[], index: number): string[] {
    const next = [...stops];
    if (next.length >= MAX_GRADIENT_STOPS) {
        return next;
    }
    const at = Math.min(Math.max(index, 0), next.length - 1);
    const left = next.at(at) ?? '#000000';
    const right = next.at(at + 1) ?? left;
    next.splice(at + 1, 0, mixHex(left, right));
    return next;
}

/**
Drop the stop at `index`, never going below two — the two ends of a ramp are not removable.
*/
export function removeGradientStop(stops: readonly string[], index: number): string[] {
    const next = [...stops];
    if (next.length <= MIN_GRADIENT_STOPS) {
        return next;
    }
    next.splice(Math.min(Math.max(index, 0), next.length - 1), 1);
    return next;
}

/**
Halfway between two channel values.
*/
function midChannel(left: number, right: number): number {
    return Math.round((left + right) / 2);
}

/**
Halfway between two `#rrggbb` colours, channel by channel. Malformed input falls back to the first
colour, so a broken style can never produce a non-colour stop.
*/
function mixHex(left: string, right: string): string {
    const a = parseHex(left);
    const b = parseHex(right);
    if (a === undefined || b === undefined) {
        return left;
    }
    return toHex({
        r: midChannel(a.r, b.r),
        g: midChannel(a.g, b.g),
        b: midChannel(a.b, b.b),
        a: 1,
    });
}
