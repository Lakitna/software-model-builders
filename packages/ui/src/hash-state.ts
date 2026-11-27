/**
 * The URL hash every builder shares: `#p=` carries the model and `#s=` the visual style, written with
 * `history.replaceState` so a shared link never fills the back stack.
 *
 * Only the *envelope* lives here. What `#p=` means is the builder's business, so `encodeModel` and
 * `decodeModel` arrive as arguments and each app keeps its own wire format (the pyramid serialises
 * its model verbatim, the graph its compact wire shape). What is shared is the part that was
 * identical and easy to drift: the parameter names, the presence check, the style-id validation and
 * the default-style omission.
 *
 * `location` and `history` are read at call time, never captured, so a test can swap either global
 * without the factory having frozen a stale reference.
 */

export interface HashReadResult<TModel> {
    /**
    The decoded model, or undefined when absent/invalid.
    */
    model: TModel | undefined;
    /**
    Whether the hash contained model data at all (even if invalid).
    */
    isPresent: boolean;
    /**
    The shared style id, or undefined when absent/unknown (the viewer's own preference applies).
    */
    styleId: string | undefined;
}

/**
The parameter names, fixed by every link already in the wild. Never rename them.
*/
const MODEL_PARAM = 'p';
const STYLE_PARAM = 's';

export interface HashStateOptions<TModel> {
    encodeModel(model: TModel): Promise<string>;
    /**
    Total: a payload that is not this builder's model resolves `undefined` rather than throwing.
    */
    decodeModel(encoded: string): Promise<TModel | undefined>;
    /**
    The style registry's own validator. An `s` that names no registered style is dropped, so the
    shell falls back to the viewer's stored preference instead of rendering a broken style.
    */
    isValidStyleId(id: string | undefined): id is string;
    /**
    The style id whose links omit `s=`, so the default stays as short as it was before styles.
    */
    readonly defaultStyleId: string;
}

export interface HashState<TModel> {
    /**
    Read the URL for a model and a style. No payload at all gives `isPresent: false`; a payload that
    fails to decode gives `isPresent: true, model: undefined`, which is how the shell knows to warn
    rather than silently show a default.
    */
    read(): Promise<HashReadResult<TModel>>;
    /**
    Write the model and active style into the URL without adding a history entry. Callers that must
    read the fresh URL back (copy-link) await this; the debounced sync fires and forgets.
    */
    write(model: TModel, styleId: string): Promise<void>;
}

export function createHashState<TModel>(options: HashStateOptions<TModel>): HashState<TModel> {
    return {
        async read(): Promise<HashReadResult<TModel>> {
            const parameters = new URLSearchParams(globalThis.location.hash.replace(/^#/u, ''));
            const styleCandidate = parameters.get(STYLE_PARAM) ?? undefined;
            const styleId = options.isValidStyleId(styleCandidate) ? styleCandidate : undefined;
            const encoded = parameters.get(MODEL_PARAM) ?? undefined;
            return encoded === undefined || encoded === ''
                ? { model: undefined, isPresent: false, styleId }
                : { model: await options.decodeModel(encoded), isPresent: true, styleId };
        },
        async write(model: TModel, styleId: string): Promise<void> {
            const parameters = new URLSearchParams();
            parameters.set(MODEL_PARAM, await options.encodeModel(model));
            if (styleId !== options.defaultStyleId) {
                parameters.set(STYLE_PARAM, styleId);
            }
            globalThis.history.replaceState(undefined, '', `#${parameters.toString()}`);
        },
    };
}
