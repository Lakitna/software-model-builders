/**
 * URL state: the whole pyramid model travels in the page URL as base64url DEFLATE of its JSON in
 * the `#p=` hash parameter, so any model can be shared by copying the link.
 *
 * Both the DEFLATE + base64url envelope and the `#p=`/`#s=` handling are shared (`@repo/builder`,
 * `@repo/ui`); this file owns only the pyramid's JSON shape, which is the model verbatim — unlike
 * the graph, the pyramid has no compact wire form.
 *
 * Older links carry base64url JSON *without* the DEFLATE step (the pyramid encoded that way before
 * the envelope was shared). `decodeModel` tries the compressed form first and falls back, so those
 * links keep working; `encodeModel` only ever writes the compressed form.
 *
 * The visual style is chrome, not model data: it travels as a sibling `#s=` hash parameter
 * (omitted for the default 'classic'), never inside the `#p=` payload.
 */

import { decodeHashPayload, encodeHashPayload } from '@repo/builder';
import { type HashReadResult, createHashState } from '@repo/ui';

import { type PyramidModel, parseModel } from './model';
import { DEFAULT_STYLE_ID, isValidStyleId } from './styles';

/**
Encode a model as URL-safe base64 of the DEFLATE'd JSON (UTF-8 safe).
*/
export async function encodeModel(model: PyramidModel): Promise<string> {
    return encodeHashPayload(model);
}

/**
Decode a `#p=` payload back into a validated model, or undefined when invalid.

The encoding fallback (compressed, then the pre-compression form) lives in `decodeHashPayload`, so
this only validates the body — which is the model verbatim in both encodings.
*/
export async function decodeModel(encoded: string): Promise<PyramidModel | undefined> {
    try {
        return parseModel(await decodeHashPayload(encoded)) ?? undefined;
    } catch {
        return undefined;
    }
}

/**
The URL binding for this builder: `#p=` carries the pyramid, `#s=` its style. `createHashState` owns
the presence check, the style validation and the default-style omission.
*/
const hashState = createHashState<PyramidModel>({
    encodeModel,
    decodeModel,
    isValidStyleId,
    defaultStyleId: DEFAULT_STYLE_ID,
});

/**
Read `#p=`/`#s=` for boot and for `hashchange`.
*/
export async function readHash(): Promise<HashReadResult<PyramidModel>> {
    return hashState.read();
}

/**
Write the model + active style into the URL without a history entry.
*/
export async function writeStateToHash(model: PyramidModel, styleId: string): Promise<void> {
    return hashState.write(model, styleId);
}
