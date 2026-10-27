/**
The JSON guard vocabulary the builders' model parsers narrow untrusted payloads with.

These live here rather than in an app because the *rules* are the same in every builder — a record is
a record, a colour is `#rrggbb` — and because narrowing is how the parsers keep
`@typescript-eslint/no-unsafe-type-assertion` clean: a guard proves a shape for the rest of the
function, an assertion merely promises one. Per-builder rules (versions, bounds, which fields are
required) stay in that builder's own `parseModel`.
*/

/**
The one colour notation a model field may carry: `#rrggbb`, either case. Three-digit shorthand and
alpha suffixes are deliberately not accepted — the model's own writers never emit them.
*/
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/u;

/**
Narrow `unknown` to a plain object: arrays and `null` are not records.
*/
export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
Narrow `unknown` to a `#rrggbb` colour string.
*/
export function isHexColor(value: unknown): value is string {
    return typeof value === 'string' && COLOR_PATTERN.test(value);
}

/**
Narrow `unknown` to a list of 2–6 hex colours: the gradient-stops shape a model may carry.
*/
export function isHexColorList(value: unknown): value is string[] {
    return (
        Array.isArray(value) &&
        value.length >= 2 &&
        value.length <= 6 &&
        value.every((entry) => isHexColor(entry))
    );
}

/**
True for a string or `undefined`: the "optional text field" shape both models use.
*/
export function isOptionalString(value: unknown): value is string | undefined {
    return value === undefined || typeof value === 'string';
}
