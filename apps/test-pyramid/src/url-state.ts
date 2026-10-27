/**
 * URL state: the whole pyramid model travels in the page URL as base64url DEFLATE of its JSON in
 * the `#p=` hash parameter, so any model can be shared by copying the link. Written with
 * `history.replaceState` (no history entries) and read back + validated on load.
 *
 * The DEFLATE + base64url envelope is shared with the graph builder (`@repo/builder`); this file
 * owns only the pyramid's JSON shape, which is the model verbatim — unlike the graph, the pyramid
 * has no compact wire form.
 *
 * Older links carry base64url JSON *without* the DEFLATE step (the pyramid encoded that way before
 * the envelope was shared). `decodeModel` tries the compressed form first and falls back, so those
 * links keep working; `encodeModel` only ever writes the compressed form.
 *
 * The visual style is chrome, not model data: it travels as a sibling `#s=` hash parameter
 * (omitted for the default 'classic'), never inside the `#p=` payload.
 */

import { decodeHashPayload, encodeHashPayload } from '@repo/builder';

import { type PyramidModel, parseModel } from './model';
import { DEFAULT_STYLE_ID, isValidStyleId } from './styles';

const HASH_PARAM = 'p';
const STYLE_PARAM = 's';

function toUndefined<T>(value: T | null): T | undefined {
    return value ?? undefined;
}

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

export interface HashReadResult {
    model: PyramidModel | undefined;
    isPresent: boolean;
    styleId: string | undefined;
}

export async function readHash(): Promise<HashReadResult> {
    const parameters = new URLSearchParams(globalThis.location.hash.replace(/^#/u, ''));
    const value = toUndefined(parameters.get(HASH_PARAM));
    const styleParameter = toUndefined(parameters.get(STYLE_PARAM));
    const styleId = isValidStyleId(styleParameter) ? styleParameter : undefined;
    return value === undefined || value === ''
        ? { model: undefined, isPresent: false, styleId }
        : { model: await decodeModel(value), isPresent: true, styleId };
}

/**
 * Write the model + active style into the URL hash without adding a history entry. The `s` param
 * is omitted for the default style so classic links stay as short as they were before styles
 * existed. Callers that must read the fresh URL back (copy-link) await this; the debounced sync
 * fires and forgets.
 */
export async function writeStateToHash(model: PyramidModel, styleId: string): Promise<void> {
    const encoded = await encodeModel(model);
    const parameters = new URLSearchParams();
    parameters.set(HASH_PARAM, encoded);
    if (styleId !== DEFAULT_STYLE_ID) {
        parameters.set(STYLE_PARAM, styleId);
    }
    globalThis.history.replaceState(undefined, '', `#${parameters.toString()}`);
}
