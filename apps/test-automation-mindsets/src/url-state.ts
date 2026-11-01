/**
The model lives in the page URL (`#p=<base64url>`), so a share link is also a save file. The
DEFLATE + base64url envelope is shared (`@repo/builder`); this file owns only the model's shape.
The functions are exported separately from the `location` helpers so they stay unit-testable.

`readHash` returns the shape the shell expects — the model, whether the hash carried one at all
(so an invalid link can be reported), and the style id from the sibling `#s=` parameter.
*/
import { decodeHashPayload, encodeHashPayload } from '@repo/builder';

import { parseModel, type MindsetsModel } from './model';
import { DEFAULT_STYLE_ID } from './styles';

const HASH_PARAM = 'p';
const STYLE_PARAM = 's';

export async function encodeModel(model: MindsetsModel): Promise<string> {
    return encodeHashPayload(model);
}

export async function decodeModel(encoded: string): Promise<MindsetsModel | undefined> {
    try {
        return parseModel(await decodeHashPayload(encoded));
    } catch {
        return undefined;
    }
}

export interface HashReadResult {
    /**
    The decoded model, or undefined when absent or invalid.
    */
    model: MindsetsModel | undefined;
    /**
    Whether the hash carried model data at all, even if it did not decode.
    */
    isPresent: boolean;
    /**
    The shared style id, or undefined when absent (the viewer's own preference applies).
    */
    styleId: string | undefined;
}

export async function readHash(): Promise<HashReadResult> {
    const parameters = new URLSearchParams(globalThis.location.hash.replace(/^#/u, ''));
    const value = parameters.get(HASH_PARAM);
    const styleId = parameters.get(STYLE_PARAM) ?? undefined;
    return value === null || value === ''
        ? { model: undefined, isPresent: false, styleId }
        : { model: await decodeModel(value), isPresent: true, styleId };
}

/**
Write the model into the URL without adding a history entry. The style rides along only when it is
not the default, so a plain link stays short.
*/
export async function writeStateToHash(model: MindsetsModel, styleId?: string): Promise<void> {
    const encoded = await encodeModel(model);
    const stylePart =
        styleId === undefined || styleId === DEFAULT_STYLE_ID ? '' : `&${STYLE_PARAM}=${styleId}`;
    const next = `#${HASH_PARAM}=${encoded}${stylePart}`;
    if (globalThis.location.hash !== next) {
        globalThis.history.replaceState(undefined, '', next);
    }
}
