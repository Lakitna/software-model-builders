/**
 * The model's URL wire form: the model verbatim, inside the shared `#p=` envelope.
 *
 * The DEFLATE + base64url envelope is shared (`@repo/builder`) and the `#p=`/`#s=` handling is the
 * shell's (`@repo/ui`); this file owns only the model's shape. It lives under `model/` because the
 * wire form is model knowledge — the manifest (and only the manifest) hands it to the shell.
 */
import { decodeHashPayload, encodeHashPayload } from '@repo/builder';

import { type MindsetsModel, parseModel } from './index';

export async function encodeModel(model: MindsetsModel): Promise<string> {
    const encoded = await encodeHashPayload(model);
    return encoded;
}

export async function decodeModel(encoded: string): Promise<MindsetsModel | undefined> {
    try {
        return parseModel(await decodeHashPayload(encoded));
    } catch {
        return undefined;
    }
}
