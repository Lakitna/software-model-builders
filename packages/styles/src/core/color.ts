/**
 * Colour maths for the builders' own picker: parse what a user can type, convert between the models
 * the picker edits, and format values back into its fields.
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

/**
Byte range and one full turn, named so the clamps below read as intent rather than numbers.
*/
const MAX_BYTE = 255;
const FULL_TURN = 360;

const HEX_DIGITS = /^[0-9a-f]+$/iu;
const CHANNEL_SEPARATORS = /[\s,]+/u;

/**
Clamp to `[0, max]`. Every caller in this module clamps from zero, so the lower bound is not a
parameter (`unicorn/no-unnecessary-parameters` enforces it).
*/
function clamp(value: number, max: number): number {
    return Math.min(max, Math.max(0, value));
}

/**
Wrap any hue into `[0, 360)`; `360` and `-10` are both legal user input.
*/
function wrapHue(value: number): number {
    const wrapped = value % FULL_TURN;
    return wrapped < 0 ? wrapped + FULL_TURN : wrapped;
}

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
        // because Prettier lowercases hex literals while ESLint demands uppercase, and this module
        // must satisfy both gates.
        const value = Number.parseInt(body, 16);
        const nibbleMask = 15;
        const pair = (nibble: number): string => (nibble * 17).toString(16).padStart(2, '0');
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

interface RgbFractions {
    readonly r: number;
    readonly g: number;
    readonly b: number;
}

/**
Shared by `rgbToHsl` and `rgbToHsv`: the hue of a colour whose max/min are known.
*/
function hueOf(max: number, delta: number, { r, g, b }: RgbFractions): number {
    let hue: number;
    if (max === r) {
        hue = ((g - b) / delta) % 6;
    } else if (max === g) {
        hue = (b - r) / delta + 2;
    } else {
        hue = (r - g) / delta + 4;
    }
    return wrapHue(hue * 60);
}

/**
The three channels of one 60° sector, before the lightness/value offset is applied.
*/
function sectorChannels(
    hue: number,
    chroma: number,
    second: number
): readonly [number, number, number] {
    switch (Math.floor(hue / 60) % 6) {
        case 0: {
            return [chroma, second, 0];
        }
        case 1: {
            return [second, chroma, 0];
        }
        case 2: {
            return [0, chroma, second];
        }
        case 3: {
            return [0, second, chroma];
        }
        case 4: {
            return [second, 0, chroma];
        }
        default: {
            return [chroma, 0, second];
        }
    }
}

export function rgbToHsl(color: Rgba): Hsla {
    const r = color.r / MAX_BYTE;
    const g = color.g / MAX_BYTE;
    const b = color.b / MAX_BYTE;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) {
        return { h: 0, s: 0, l, a: color.a };
    }
    const delta = max - min;
    const s = delta / (l > 0.5 ? 2 - max - min : max + min);
    return { h: hueOf(max, delta, { r, g, b }), s, l, a: color.a };
}

export function hslToRgb(color: Hsla): Rgba {
    const hue = wrapHue(color.h);
    const s = clamp(color.s, 1);
    const l = clamp(color.l, 1);
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const offset = l - chroma / 2;
    const [r, g, b] = sectorChannels(hue, chroma, second);
    return {
        r: Math.round((r + offset) * MAX_BYTE),
        g: Math.round((g + offset) * MAX_BYTE),
        b: Math.round((b + offset) * MAX_BYTE),
        a: clamp(color.a, 1),
    };
}

export function rgbToHsv(color: Rgba): Hsva {
    const r = color.r / MAX_BYTE;
    const g = color.g / MAX_BYTE;
    const b = color.b / MAX_BYTE;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    return {
        h: delta === 0 ? 0 : hueOf(max, delta, { r, g, b }),
        s: max === 0 ? 0 : delta / max,
        v: max,
        a: color.a,
    };
}

export function hsvToRgb(color: Hsva): Rgba {
    const hue = wrapHue(color.h);
    const s = clamp(color.s, 1);
    const v = clamp(color.v, 1);
    const chroma = v * s;
    const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const offset = v - chroma;
    const [r, g, b] = sectorChannels(hue, chroma, second);
    return {
        r: Math.round((r + offset) * MAX_BYTE),
        g: Math.round((g + offset) * MAX_BYTE),
        b: Math.round((b + offset) * MAX_BYTE),
        a: clamp(color.a, 1),
    };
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
