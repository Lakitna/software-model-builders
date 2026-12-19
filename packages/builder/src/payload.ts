/**
The URL envelope every builder shares: the `#p=` payload is URL-safe base64 of the DEFLATE'd JSON of
whatever the builder serialises.

Compression uses the platform's `CompressionStream` ('deflate-raw') — no dependency — and roughly
halves note-heavy payloads; tiny payloads may come out slightly larger, which is fine. Streams are
async, hence the Promise-based API.

`decodeHashPayload` owns the *one* legacy path: before this envelope was shared, the pyramid wrote
base64url JSON without compressing it (and the graph builder did the same pre-release), so decoding
tries the compressed form first and falls back. Encoding is compressed everywhere; nothing writes
the legacy form.
*/

/**
 * Bytes → latin1 string in fixed chunks. A single `String.fromCharCode(...bytes)` spread would
 * hit the engine's argument-count limit on large payloads, so the conversion is chunked.
 */
function toBinary(bytes: Uint8Array): string {
    let binary = '';
    const CHUNK = 8192;
    for (let index = 0; index < bytes.length; index += CHUNK) {
        binary += String.fromCodePoint(...bytes.subarray(index, index + CHUNK));
    }
    return binary;
}

/**
Raw bytes → URL-safe base64 (padding stripped).
*/
function toBase64Url(bytes: Uint8Array): string {
    return btoa(toBinary(bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/**
URL-safe base64 → raw bytes, re-padding before `atob`.
*/
function fromBase64Url(encoded: string): Uint8Array<ArrayBuffer> {
    let base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
    base64 += '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.codePointAt(index) ?? 0;
    }
    return bytes;
}

/**
 * Push bytes through a Compression/DecompressionStream and collect the output.
 *
 * The bytes are wrapped in a `Response` so the transform gets a proper stream body to pipe
 * through. `pipeThrough` marks its internal piping promise as handled and errors the output
 * stream, so a corrupt payload surfaces as a rejected `arrayBuffer()` — one handled rejection
 * on the normal `catch` path, and no unhandled one.
 */
async function pipeBytes(
    bytes: Uint8Array<ArrayBuffer>,
    stream: CompressionStream | DecompressionStream
): Promise<Uint8Array> {
    const source = new Response(bytes).body;
    if (source === null) {
        throw new Error('Response body stream is unavailable');
    }
    return new Uint8Array(await new Response(source.pipeThrough(stream)).arrayBuffer());
}

/**
 * The largest inflated `#p=` payload a link may carry: the shipped models are far below it. A
 * crafted link compresses a tiny DEFLATE stream that inflates to gigabytes, so the ceiling is
 * checked as the stream is read rather than after an `arrayBuffer()` has materialised it.
 */
const MAX_INFLATED_BYTES = 8 * 1024 * 1024;

/**
 * A compressed payload that inflates past `MAX_INFLATED_BYTES`. Distinct so `decodeHashPayload`
 * rethrows it instead of treating the breach as "not the compressed form" and retrying the raw
 * bytes as legacy JSON.
 */
class PayloadTooLargeError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'PayloadTooLargeError';
    }
}

/**
 * Decompress `bytes` in chunks, refusing to accumulate more than `MAX_INFLATED_BYTES`.
 *
 * The reader is cancelled the moment the total passes the ceiling, so a bomb is never held past
 * the cap. Reading the stream rather than `arrayBuffer()` is the whole point: the latter already
 * materialises the full inflated payload.
 */
async function inflateCapped(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
    const source = new Response(bytes).body;
    if (source === null) {
        throw new Error('Response body stream is unavailable');
    }
    const reader = source.pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            total += value.byteLength;
            if (total > MAX_INFLATED_BYTES) {
                throw new PayloadTooLargeError(
                    `Inflated payload exceeds ${MAX_INFLATED_BYTES} bytes`
                );
            }
            chunks.push(value);
        }
    } finally {
        try {
            await reader.cancel();
        } catch {
            // The stream is already errored when a read failed; cancellation is best-effort.
        }
    }
    const inflated = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        inflated.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return inflated;
}

/**
Encode a JSON-serialisable payload as URL-safe base64 of its DEFLATE'd UTF-8 JSON.
*/
export async function encodeHashPayload(payload: unknown): Promise<string> {
    const json = JSON.stringify(payload);
    const deflated = await pipeBytes(
        new TextEncoder().encode(json),
        new CompressionStream('deflate-raw')
    );
    return toBase64Url(deflated);
}

/**
Decode a `#p=` payload: the current DEFLATE'd form first, the pre-compression form second.

Throws when neither parses, leaving "is this my model, and in which shape?" to the caller's
validators. Both encodings live here so a builder never reimplements the fallback.
*/
export async function decodeHashPayload(encoded: string): Promise<unknown> {
    const decoded = fromBase64Url(encoded);
    try {
        const inflated = await inflateCapped(decoded);
        return JSON.parse(new TextDecoder().decode(inflated)) as unknown;
    } catch (error) {
        if (error instanceof PayloadTooLargeError) {
            // A real breach must reject, not be retried as legacy JSON below.
            throw error;
        }
        // Not the compressed form — try the pre-compression payload below.
    }
    return JSON.parse(new TextDecoder().decode(decoded)) as unknown;
}
