/**
`tools/gate/src/verify-encoding.ts`: the `verify:encoding` gate names the first changed file a non-UTF-8
write corrupted, so a bad write is caught once by the gate instead of by each agent's hand scan.

The scanner is pure, so these cases pin the two patterns directly: an undecodable byte's U+FFFD
replacement character and the three-character cp1252 round-trip of an em dash. The literal characters
are written as escapes here so this spec is itself clean under the gate. RISK-tool-gate-10.
*/
import { describe, expect, it } from 'vitest';

import { scanEncoding } from '../../src/verify-encoding';

describe('scanEncoding (RISK-tool-gate-10)', () => {
    it('passes a clean file', () => {
        expect(scanEncoding('clean.txt', 'an ordinary line\nand another\n')).toBeUndefined();
    });

    it('reds a file carrying U+FFFD, naming its line', () => {
        const corrupt = `fine\nbad \u{FFFD} here\n`;

        expect(scanEncoding('corrupt.txt', corrupt)).toContain('corrupt.txt:2');
    });

    it('reds a cp1252 em dash, naming its line', () => {
        const mojibake = 'fine\nan em dash \u{E2}\u{20AC}\u{201D} now\n';

        const problem = scanEncoding('cp1252.txt', mojibake);

        expect(problem).toContain('cp1252.txt:2');
        expect(problem).toContain('cp1252 mojibake');
    });

    it('reports the first corrupted line, not a later one', () => {
        const corrupt = 'first \u{FFFD}\nsecond \u{E2}\u{20AC}\u{201D}\n';

        expect(scanEncoding('both.txt', corrupt)).toContain('both.txt:1');
    });
});
