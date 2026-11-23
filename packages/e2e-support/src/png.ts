/**
 * PNG export arithmetic a spec can assert without trusting the browser.
 *
 * A PNG dialog promises a size in its `#png-size-hint` and the file it hands the browser carries the
 * same two numbers in its `IHDR` chunk. Reading those back is the same handful of lines in every
 * builder's export suite, so the pair lives here rather than being copied per app.
 */

import { expect } from '@playwright/test';

/**
 * The two numbers a PNG dialog promises, e.g. from "Exports at about 1500 × 875 px".
 */
export interface PngSize {
    readonly width: number;
    readonly height: number;
}

/**
 * Read the promised width and height out of a size hint's rendered text.
 */
export function parseSizeHint(text: string): PngSize {
    const match = /(?<width>\d+)\s*×\s*(?<height>\d+)/u.exec(text);
    if (match === null) {
        throw new Error(`Could not read a size out of ${JSON.stringify(text)}`);
    }
    return { width: Number(match[1]), height: Number(match[2]) };
}

/**
 * PNG dimensions straight from the IHDR chunk: 8-byte signature, then the length + type, then the
 * image header.
 */
export function pngSize(bytes: Buffer): PngSize {
    expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
