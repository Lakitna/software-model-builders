/**
 * The pyramid's URL wire form: the model verbatim, inside the shared `#p=` envelope.
 *
 * Both the DEFLATE + base64url envelope and the `#p=`/`#s=` handling are shared (`@repo/builder`,
 * `@repo/ui`); this file owns only the pyramid's JSON shape — which, unlike the graph's compact
 * form, is the model itself. It lives under `model/` because it is model knowledge: the manifest
 * (and only the manifest) hands it to the shell's hash state.
 *
 * Older links carry base64url JSON *without* the DEFLATE step (the pyramid encoded that way before
 * the envelope was shared). `decodeModel` tries the compressed form first and falls back, so those
 * links keep working; `encodeModel` only ever writes the compressed form.
 */

import { decodeHashPayload, encodeHashPayload } from '@repo/builder';

import { type PyramidModel, parseModel } from './index';

/**
Encode a model as URL-safe base64 of the DEFLATE'd JSON (UTF-8 safe).
*/
export async function encodeModel(model: PyramidModel): Promise<string> {
    const encoded = await encodeHashPayload(model);
    return encoded;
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
