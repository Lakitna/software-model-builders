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
    Encode the model for the URL (`#p=`); must be URL-safe. May be async: a builder that hashes or
    compresses its payload awaits `crypto.subtle`, so callers must `await` either way.
    */
    encodeModel(model: TModel): string | Promise<string>;
    /**
    Decode the `#p=` payload; `undefined` for anything that does not parse and validate. Async for
    the same reason as `encodeModel`.
    */
    decodeModel(encoded: string): TModel | undefined | Promise<TModel | undefined>;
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
