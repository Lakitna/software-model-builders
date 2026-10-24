import { parseModel, type PyramidModel } from './model';
import { DEFAULT_STYLE_ID, isValidStyleId } from './styles';

const HASH_PARAM = 'p';
const STYLE_PARAM = 's';

function toUndefined<T>(value: T | null): T | undefined {
    return value ?? undefined;
}

/**
Encode a model as URL-safe base64 of its JSON (UTF-8 safe).
*/
export function encodeModel(model: PyramidModel): string {
    const json = JSON.stringify(model);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (const byte of bytes) {
        binary += String.fromCodePoint(byte);
    }
    return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/**
Decode a base64url string back into a validated model, or undefined when invalid.
*/
export function decodeModel(encoded: string): PyramidModel | undefined {
    try {
        let base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
        while (base64.length % 4 !== 0) {
            base64 += '=';
        }
        const binary = atob(base64);
        const bytes = Uint8Array.from(binary, (character) => character.codePointAt(0) ?? 0);
        const json = new TextDecoder().decode(bytes);
        return parseModel(JSON.parse(json)) ?? undefined;
    } catch {
        return undefined;
    }
}

export interface HashReadResult {
    model: PyramidModel | undefined;
    isPresent: boolean;
    styleId: string | undefined;
}

export function readHash(): HashReadResult {
    const parameters = new URLSearchParams(globalThis.location.hash.replace(/^#/, ''));
    const value = toUndefined(parameters.get(HASH_PARAM));
    const styleParameter = toUndefined(parameters.get(STYLE_PARAM));
    const styleId = isValidStyleId(styleParameter) ? styleParameter : undefined;
    return value === undefined || value === ''
        ? { model: undefined, isPresent: false, styleId }
        : { model: decodeModel(value), isPresent: true, styleId };
}

/**
 * Returns the encoded model string. The `s` param is omitted for the default style so
 * classic links stay as short as they were before styles existed.
 */
export function writeStateToHash(model: PyramidModel, styleId: string): string {
    const encoded = encodeModel(model);
    const parameters = new URLSearchParams();
    parameters.set(HASH_PARAM, encoded);
    if (styleId !== DEFAULT_STYLE_ID) {
        parameters.set(STYLE_PARAM, styleId);
    }
    globalThis.history.replaceState(undefined, '', `#${parameters.toString()}`);
    return encoded;
}
