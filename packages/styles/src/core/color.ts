/**
 * Colour maths for the builders' own picker: parse what a user can type, and format values back into
 * its fields. The conversions between the models the picker edits live in `./color-conversions`;
 * `parseHslArguments` reads an `hsl()` string through that module's `hslToRgb`.
 *
 * Pure by design — strings and numbers in, strings and numbers out, no DOM and no style types — so
 * the picker component (`@repo/ui`) holds only DOM and every conversion stays unit-testable in the
 * plain `node` environment. Alpha is carried by the colour value *here*; in a model it is the
 * shape's `opacity` (see `fills.ts`), which is why nothing in this module ever writes an alpha into a
 * `#rrggbb` string: `isHexColor` in `@repo/builder` stays the single validator and the wire format
 * is unchanged.
 *
 * Two conventions the callers rely on:
 *  - `toHex` always emits lowercase `#rrggbb`, so a model field can be assigned straight from it.
 *  - fractions (`Hsla.s`, `Hsla.l`, `Hsva.s`, `Hsva.v`, every `.a`) are 0–1, never percentages. The
 *    picker does the ×100 — and `hsl()`/`hsla()` strings are read with or without a `%`.
 */

import { MAX_BYTE, clamp, wrapHue } from './color-conversions';
import { hslToRgb } from './color-conversions';

export interface Rgba {
    readonly r: number;
    readonly g: number;
    readonly b: number;
    readonly a: number;
}

export interface Hsla {
    readonly h: number;
    readonly s: number;
    readonly l: number;
    readonly a: number;
}

export interface Hsva {
    readonly h: number;
    readonly s: number;
    readonly v: number;
    readonly a: number;
}

const HEX_DIGITS = /^[0-9a-f]+$/iu;
const CHANNEL_SEPARATORS = /[\s,]+/u;

/**
A finite number from a channel token, or `undefined` for anything else (blank, `red`, `1px`).
*/
function toNumber(input: string | undefined): number | undefined {
    if (input === undefined) {
        return undefined;
    }
    const text = input.trim();
    if (text === '') {
        return undefined;
    }
    const value = Number(text);
    return Number.isFinite(value) ? value : undefined;
}

function isPercent(input: string | undefined): boolean {
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    return input?.endsWith('%') ?? false;
}

/**
Strip a trailing `%`, if any, before handing the token to `toNumber`.
*/
function withoutPercent(input: string | undefined): string | undefined {
    if (input === undefined) {
        return undefined;
    }
    return isPercent(input) ? input.slice(0, -1) : input;
}

function pair(nibble: number): string {
    return (nibble * 17).toString(16).padStart(2, '0');
}

/**
The digits of a hex colour with any shorthand expanded to six, or `undefined` when it is not hex.
Alpha digits are kept, so `#rrggbbaa` parses; `toHex` drops them again.
*/
function readHexDigits(input: string): string | undefined {
    const body = input.startsWith('#') ? input.slice(1) : input;
    if (!HEX_DIGITS.test(body)) {
        return undefined;
    }
    if (body.length === 3) {
        // Expand each nibble to a byte by arithmetic — `#f80` is `#ff8800`. The mask is decimal
        // because oxfmt lowercases hex literals while ESLint demands uppercase, and this module
        // must satisfy both gates.
        const value = Number.parseInt(body, 16);
        const nibbleMask = 15;
        return `${pair((value >> 8) & nibbleMask)}${pair((value >> 4) & nibbleMask)}${pair(
            value & nibbleMask
        )}`;
    }
    return body.length === 6 || body.length === 8 ? body : undefined;
}

/**
Parse `#rgb`, `#rrggbb` and `#rrggbbaa`. The `#` is optional.
*/
export function parseHex(input: string): Rgba | undefined {
    const digits = readHexDigits(input.trim());
    if (digits === undefined) {
        return undefined;
    }
    const alpha = digits.slice(6);
    return {
        r: Number.parseInt(digits.slice(0, 2), 16),
        g: Number.parseInt(digits.slice(2, 4), 16),
        b: Number.parseInt(digits.slice(4, 6), 16),
        a: alpha === '' ? 1 : Number.parseInt(alpha, 16) / MAX_BYTE,
    };
}

interface FunctionCall {
    readonly name: string;
    readonly body: string;
}

/**
Split `rgb(… )` into its lowercase name and the text between the parentheses.
*/
function readFunction(input: string): FunctionCall | undefined {
    const open = input.indexOf('(');
    const close = input.lastIndexOf(')');
    return open <= 0 || close !== input.length - 1
        ? undefined
        : { name: input.slice(0, open).toLowerCase(), body: input.slice(open + 1, close) };
}

interface FunctionArguments {
    readonly channels: readonly string[];
    /**
    The token after `/`, or the fourth comma-separated channel. `undefined` means opaque.
    */
    readonly alpha: string | undefined;
}

/**
Channels split on commas or whitespace, alpha split on `/` (the modern syntax) with the legacy
fourth-channel form handled by the callers. More than one `/` is not a colour.
*/
function readFunctionArguments(body: string): FunctionArguments | undefined {
    const parts = body.split('/');
    if (parts.length > 2) {
        return undefined;
    }
    const channelsPart = parts[0] ?? '';
    const alphaPart = parts.length === 2 ? parts[1] : undefined;
    const channels = channelsPart.split(CHANNEL_SEPARATORS).filter((part) => part !== '');
    const trimmed = alphaPart === undefined ? undefined : alphaPart.trim();
    return { channels, alpha: trimmed === '' ? undefined : trimmed };
}

function readAlpha(input: string | undefined): number {
    const value = toNumber(withoutPercent(input));
    return value === undefined ? 1 : clamp(isPercent(input) ? value / 100 : value, 1);
}

/**
A red/green/blue channel: `0–255`, or a percentage of 255.
*/
function readByteChannel(input: string | undefined): number | undefined {
    const value = toNumber(withoutPercent(input));
    if (value === undefined) {
        return undefined;
    }
    return Math.round(clamp(isPercent(input) ? (value * MAX_BYTE) / 100 : value, MAX_BYTE));
}

/**
A saturation/lightness fraction. `50%` and `50` both mean half; `0.5` means half too, so a value
at or below 1 is read as the fraction itself.
*/
function readFraction(input: string | undefined): number | undefined {
    const value = toNumber(withoutPercent(input));
    if (value === undefined) {
        return undefined;
    }
    return clamp(isPercent(input) || value > 1 ? value / 100 : value, 1);
}

function readHue(input: string | undefined): number | undefined {
    const value = toNumber(input);
    return value === undefined ? undefined : wrapHue(value);
}

function parseRgbArguments(arguments_: FunctionArguments): Rgba | undefined {
    const [red, green, blue, legacyAlpha] = arguments_.channels;
    const r = readByteChannel(red);
    const g = readByteChannel(green);
    const b = readByteChannel(blue);
    const alpha = readAlpha(arguments_.alpha ?? legacyAlpha);
    return r === undefined || g === undefined || b === undefined
        ? undefined
        : { r, g, b, a: alpha };
}

function parseHslArguments(arguments_: FunctionArguments): Rgba | undefined {
    const [hue, saturation, lightness, legacyAlpha] = arguments_.channels;
    const h = readHue(hue);
    const s = readFraction(saturation);
    const l = readFraction(lightness);
    if (h === undefined || s === undefined || l === undefined) {
        return undefined;
    }
    const rgb = hslToRgb({ h, s, l, a: 1 });
    return { r: rgb.r, g: rgb.g, b: rgb.b, a: readAlpha(arguments_.alpha ?? legacyAlpha) };
}

/**
Parse anything the picker's text field accepts: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`,
`hsl()` and `hsla()`, with comma or space separated channels and an optional `/ alpha`.
*/
export function parseColorString(input: string): Rgba | undefined {
    const text = input.trim();
    if (text === '') {
        return undefined;
    }
    const hex = parseHex(text);
    if (hex !== undefined) {
        return hex;
    }
    const call = readFunction(text);
    if (call === undefined) {
        return undefined;
    }
    const arguments_ = readFunctionArguments(call.body);
    if (arguments_ === undefined) {
        return undefined;
    }
    switch (call.name) {
        case 'rgb':
        case 'rgba': {
            return parseRgbArguments(arguments_);
        }
        case 'hsl':
        case 'hsla': {
            return parseHslArguments(arguments_);
        }
        default: {
            return undefined;
        }
    }
}

/**
One byte as two lowercase hex digits.
*/
function hexChannel(value: number): string {
    return Math.round(clamp(value, MAX_BYTE)).toString(16).padStart(2, '0');
}

/**
The model's one notation: lowercase `#rrggbb`, alpha dropped. Round-trips everything `parseHex` reads.
*/
export function toHex(color: Rgba): string {
    return `#${hexChannel(color.r)}${hexChannel(color.g)}${hexChannel(color.b)}`;
}

/**
Normalize any accepted notation into a model-safe `#rrggbb`, or `undefined` when it is not a colour.
This is what a hex field writes into a model, so `isHexColor` never sees anything else.
*/
export function normalizeHex(input: string): string | undefined {
    const parsed = parseColorString(input);
    return parsed === undefined ? undefined : toHex(parsed);
}

/**
Alpha as the picker shows it: two decimals at most, so a slider position reads the same in the field
and in `formatRgb`/`formatHsl`.
*/
function formatAlpha(value: number): string {
    return String(Math.round(clamp(value, 1) * 100) / 100);
}

/**
`rgb(1 2 3)`, or `rgba(1 2 3 / 0.4)` when translucent — the text the picker's RGB tab shows.
*/
export function formatRgb(color: Rgba): string {
    const channels = `${String(Math.round(color.r))} ${String(Math.round(color.g))} ${String(
        Math.round(color.b)
    )}`;
    const isTranslucent = color.a < 1;
    const name = isTranslucent ? 'rgba' : 'rgb';
    const suffix = isTranslucent ? ` / ${formatAlpha(color.a)}` : '';
    return `${name}(${channels}${suffix})`;
}

/**
`hsl(210 50% 40%)`, or `hsla(… / 0.4)` when translucent — the text the picker's HSL tab shows.
*/
export function formatHsl(color: Hsla): string {
    const channels = `${String(Math.round(wrapHue(color.h)))} ${String(
        Math.round(clamp(color.s, 1) * 100)
    )}% ${String(Math.round(clamp(color.l, 1) * 100))}%`;
    const isTranslucent = color.a < 1;
    const name = isTranslucent ? 'hsla' : 'hsl';
    const suffix = isTranslucent ? ` / ${formatAlpha(color.a)}` : '';
    return `${name}(${channels}${suffix})`;
}
