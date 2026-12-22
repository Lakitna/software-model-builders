/**
 * The model's URL wire form: the model inside the shared `#p=` envelope, with every stored fill's
 * shared override fields normalised by the codec (`color` and `opacity` stay app-side).
 *
 * The DEFLATE + base64url envelope is shared (`@repo/builder`) and the `#p=`/`#s=` handling is the
 * shell's (`@repo/ui`); this file owns only the model's shape. It lives under `model/` because the
 * wire form is model knowledge — the manifest (and only the manifest) hands it to the shell.
 */
import { decodeHashPayload, encodeHashPayload } from '@repo/builder';
import type { ShapeFill } from '@repo/styles';

import { type MindsetsModel, parseModel } from './index';
import { parseShapeFill } from './parse';

function normalizeFill(fill: ShapeFill): ShapeFill {
    const normalized = parseShapeFill(fill);
    if (normalized === undefined) {
        // A stored model's fill comes from parseModel or the editor, so its shared fields are valid.
        throw new Error('a stored fill carries a malformed shared field');
    }
    return normalized;
}

function normalizeModel(model: MindsetsModel): MindsetsModel {
    const copy = structuredClone(model);
    if (copy.fills !== undefined) {
        copy.fills = Object.fromEntries(
            Object.entries(copy.fills).map(([id, fill]) => [id, normalizeFill(fill)])
        );
    }
    copy.markers = copy.markers.map((marker) => {
        if (marker.fill !== undefined) {
            marker.fill = normalizeFill(marker.fill);
        }
        return marker;
    });
    return copy;
}

export async function encodeModel(model: MindsetsModel): Promise<string> {
    const encoded = await encodeHashPayload(normalizeModel(model));
    return encoded;
}

export async function decodeModel(encoded: string): Promise<MindsetsModel | undefined> {
    try {
        return parseModel(await decodeHashPayload(encoded));
    } catch {
        return undefined;
    }
}
