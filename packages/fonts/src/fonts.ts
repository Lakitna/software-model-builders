import { FONT_FACES } from './fonts.generated';

/**
 * Font loading and export embedding. @font-face rules point at static woff2 files
 * (content-hashed names, cacheable independently of the JS bundle) and are injected
 * per style on demand: browsers eagerly fetch the src of every rule in the document,
 * so only the styles actually in use download their faces. Exports fetch the same
 * files on demand and inline them as data URIs, so SVG/PNG leave the page with the
 * style's real typefaces, offline and untainted.
 *
 * Deliberately decoupled from any style type: callers pass the face key list, which keeps this
 * independent of both domains. The `../fonts/` URL prefix resolves to the site's ONE shared font
 * folder: from a builder page (`/test-pyramid/`) it is `/fonts/`, and from a lone app served at an
 * origin root it clamps to `/fonts/` as well. `packages/build-config/dist/assemble-site.js` empties the per-app copy
 * out of the shipped site and emits the folder once — never ship a copy per builder.
 */

export { FONT_FACES } from './fonts.generated';
export type { FontFaceData } from './fonts.generated';

function faceRule(family: string, weight: number, source: string): string {
    return (
        `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${String(weight)}; ` +
        `src: url(${source}) format('woff2'); }`
    );
}

function findFace(family: string, weight: number): FontFaceEntry | undefined {
    return FONT_FACES.find((f) => f.family === family && f.weight === weight);
}
type FontFaceEntry = (typeof FONT_FACES)[number];

const injectedFaces = new Set<string>();

/**
 * Add @font-face rules for the given faces (each face exactly once). Call this before
 * `document.fonts.load` for a style — without a rule the load resolves empty and
 * canvas measurement would silently use the fallback stack.
 */
export function ensureFontFaces(keys: readonly (readonly [string, number])[]): void {
    let element = document.querySelector<HTMLStyleElement>('#bundled-fonts');
    if (element === null) {
        element = document.createElement('style');
        element.id = 'bundled-fonts';
        document.head.append(element);
    }
    for (const [family, weight] of keys) {
        const face = findFace(family, weight);
        if (face === undefined) {
            continue;
        }
        const key = `${family}:${String(weight)}`;
        if (injectedFaces.has(key)) {
            continue;
        }
        injectedFaces.add(key);
        element.textContent +=
            (element.textContent === '' ? '' : '\n') + faceRule(family, weight, `'${face.url}'`);
    }
}

/**
 * base64 data URIs per font URL, cached in memory per page load. The browser's HTTP
 * cache covers the network side (content-hashed file names), so exports after the
 * first neither refetch nor re-encode.
 */
const dataUriCache = new Map<string, Promise<string>>();

function bytesToBase64(bytes: Uint8Array): string {
    let binary = '';
    const chunk = 0x80_00; // keep String.fromCodePoint's argument count safe
    for (let index = 0; index < bytes.length; index += chunk) {
        binary += String.fromCodePoint(...bytes.subarray(index, index + chunk));
    }
    return btoa(binary);
}

async function fontDataUri(url: string): Promise<string> {
    const cached = dataUriCache.get(url);
    if (cached !== undefined) {
        return cached;
    }
    const pending = (async (): Promise<string> => {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Could not load font '${url}' (${String(response.status)})`);
        }
        const buffer = await response.arrayBuffer();
        return `data:font/woff2;base64,${bytesToBase64(new Uint8Array(buffer))}`;
    })();
    dataUriCache.set(url, pending);
    try {
        return await pending;
    } catch (error) {
        // Drop the failed entry so a later export retries the fetch.
        dataUriCache.delete(url);
        throw error;
    }
}

/**
 * The same rules as `faceRule`, but with the font bytes inlined as data URIs — for
 * embedding in exported SVG/PNG, which must render offline. Rejects in two cases, so
 * callers can warn instead of exporting a fontless sheet: a face that is not in the
 * manifest (the style names a face the builder never generated), and a bundled face
 * whose bytes cannot be fetched. An empty key list is a no-op (Classic ships none).
 */
export async function embeddedFontFaceCss(
    keys: readonly (readonly [string, number])[]
): Promise<string> {
    const parts: string[] = [];
    for (const [family, weight] of keys) {
        const face = findFace(family, weight);
        if (face === undefined) {
            throw new Error(
                `Font '${family}' ${String(weight)} is not bundled in src/fonts.generated.ts, ` +
                    `so the export would paint it in the reader's fallback stack`
            );
        }
        parts.push(faceRule(family, weight, `"${await fontDataUri(face.url)}"`));
    }
    return parts.join('\n');
}

/**
 * Wait for a face list's fonts to be ready. `textWidth()` measures with canvas metrics, so
 * wrapping and chip sizing must not run before the real typefaces are available.
 * Injects the @font-face rules first — that is what triggers (and limits) the
 * woff2 download to the styles actually used.
 */
export async function loadStyleFonts(keys: readonly (readonly [string, number])[]): Promise<void> {
    ensureFontFaces(keys);
    const sample = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?()&/%-—’';
    await Promise.all(
        keys.map(async ([family, weight]) => {
            try {
                await document.fonts.load(`${String(weight)} 16px "${family}"`, sample);
            } catch {
                // offline/failed: the fallback stack still renders
            }
        })
    );
}
