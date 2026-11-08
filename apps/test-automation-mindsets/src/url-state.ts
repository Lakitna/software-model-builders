/**
The model lives in the page URL (`#p=<base64url>`), so a share link is also a save file. The
DEFLATE + base64url envelope is shared (`@repo/builder`); this file owns only the model's shape.
The functions are exported separately from the `location` helpers so they stay unit-testable.

The `#p=`/`#s=` handling — the presence check, style-id validation and default-style omission — is
the shared `createHashState` every builder uses, so this file never touches the parameter names.
*/
import { decodeHashPayload, encodeHashPayload } from '@repo/builder';
import { createHashState, type HashReadResult } from '@repo/ui';

import { parseModel, type MindsetsModel } from './model';
import { DEFAULT_STYLE_ID, isValidStyleId } from './styles';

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

/**
The URL binding for this builder: `#p=` carries the model, `#s=` its style.
*/
const hashState = createHashState<MindsetsModel>({
    encodeModel,
    decodeModel,
    isValidStyleId,
    defaultStyleId: DEFAULT_STYLE_ID,
});

/**
Read `#p=`/`#s=` for boot and for `hashchange`.
*/
export async function readHash(): Promise<HashReadResult<MindsetsModel>> {
    return hashState.read();
}

/**
Write the model + active style into the URL without a history entry. The style rides along only when
it is not the default, so a plain link stays short.
*/
export async function writeStateToHash(model: MindsetsModel, styleId: string): Promise<void> {
    return hashState.write(model, styleId);
}
