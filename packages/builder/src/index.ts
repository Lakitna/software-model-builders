/**
 * The builder adapter contract: a builder is exactly these pieces, so a new one
 * is a fill-in-the-blanks exercise and the shell/tooling can rely on the shape. The scaffolded app
 * (`pnpm create builder <name>`) implements it from day one; the two shipped builders can adopt it
 * by exporting a descriptor built from the modules they already have — see
 * `scripts/template-builder/src/builder.ts.tmpl`.
 *
 * Deliberately absent: editor internals, presets and export dialogs. They differ sharply per
 * builder and would force the contract to model every shape. They attach *around* a Builder, not
 * inside it.
 */
export interface RenderResult {
    svg: SVGSVGElement;
    width: number;
    height: number;
}

/**
The shared URL envelope: `#p=` is URL-safe base64 of DEFLATE'd JSON. Builders serialise to their
own wire shape and hand it to `encodeHashPayload`; `decodeHashPayload` reads that form and falls
back to the pre-compression one, so no builder reimplements the legacy path.

The module is `payload.ts`, not `hash.ts`: `@repo/svg` has a seed hash of its own, and one name for
two different things is what produced a stale comment once already.
*/
export { decodeHashPayload, encodeHashPayload } from './payload';

/**
The JSON guard vocabulary both model parsers narrow untrusted payloads with. Shared so a builder never
re-derives "is this a record" or "is this a colour" for itself, and so the `unknown` -> typed-model
narrowing that `no-unsafe-type-assertion` demands has one implementation.
*/
export {
    isFiniteNumber,
    isHexColor,
    isHexColorList,
    isNonEmptyString,
    isOptionalString,
    isRecord,
} from './guards';

/**
The optional fill overrides a layer or a curve may carry: validated once, then encoded with the
elisions that keep a URL short. The vocabulary is `@repo/styles`'; only the wire handling lives here.
*/
export { readShapeFillFields, shapeFillOverrides } from './shape-fields';
export type { ShapeFillFields } from './shape-fields';

export interface Builder<TModel> {
    /**
    Stable builder id: the URL path segment (`/<id>/`) and the site's identity for it.
    */
    readonly id: string;
    /**
    Human-readable name for the landing page and the document title.
    */
    readonly title: string;
    createDefaultModel(): TModel;
    cloneModel(model: TModel): TModel;
    /**
    Validate an untrusted payload; `undefined` when it is not this builder's model.
    */
    parseModel(raw: unknown): TModel | undefined;
    /**
    Encode the model for the URL (`#p=`): URL-safe base64 of DEFLATE'd JSON, via
    `encodeHashPayload`. Async because the compression stream is.
    */
    encodeModel(model: TModel): Promise<string>;
    /**
    Decode the `#p=` payload; `undefined` for anything that does not parse and validate. A builder
    may additionally accept payloads from an older encoding — see `decodeLegacyHashPayload`.
    */
    decodeModel(encoded: string): Promise<TModel | undefined>;
    /**
    Render the model as a standalone SVG sheet — the same element is shown and exported.
    */
    render(model: TModel, options: { isDark: boolean }): RenderResult;
}

/**
Identity helper: keeps a descriptor's type checked against `Builder<TModel>` without widening it.
*/
export function defineBuilder<TModel>(builder: Builder<TModel>): Builder<TModel> {
    return builder;
}
