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
Narrow `unknown` to a list of hex colours within `bounds`. The bounds are the caller's rule — a
model's own limit for one field — so they travel in: the numbers live beside the rule that defines
them (`GRADIENT_STOP_BOUNDS` in `@repo/styles`, this package's one dependency).
*/
export function isHexColorList(
    value: unknown,
    bounds: { readonly min: number; readonly max: number }
): value is string[] {
    return (
        Array.isArray(value) &&
        value.length >= bounds.min &&
        value.length <= bounds.max &&
        value.every((entry) => isHexColor(entry))
    );
}

/**
Narrow `unknown` to a finite number — the shape of a stored angle, opacity or width. Range wrapping and
clamping stay with the caller, because an out-of-range number is data to normalise, not a malformed
field to reject.
*/
export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
Narrow `unknown` to a non-empty string — the shape every id, label and title field needs.
*/
export function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim() !== '';
}

/**
True for a string or `undefined`: the "optional text field" shape both models use.
*/
export function isOptionalString(value: unknown): value is string | undefined {
    return value === undefined || typeof value === 'string';
}
