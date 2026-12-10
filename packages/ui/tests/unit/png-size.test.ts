/**
 * Contract tests for the PNG export sizing maths (backs the export dialogs' size hint).
 *
 * The hint used to be asserted in the browser ("updates the size hint as the width changes"), which
 * only ever proved that a number appeared in a paragraph. The number itself is the contract: the
 * dialog must promise exactly what `rasterizeSheet` will produce, including when the scale is
 * clamped.
 */
import { describe, expect, it } from 'vitest';

import { pngExportSize } from '../../src/index';

const sheet = { width: 1060, height: 900 };

describe('RISK-pkg-ui-02 pngExportSize', () => {
    it('reports the requested width when the scale is not capped', () => {
        expect(pngExportSize(sheet, 1500)).toEqual({ width: 1500, height: 1274 });
        expect(pngExportSize(sheet, 600)).toEqual({ width: 600, height: 509 });
    });

    it('reports the capped size rather than the request', () => {
        // A small sheet asked for a huge width hits the 10× ceiling; the hint must say so, because
        // that is what the file will be.
        const narrow = { width: 100, height: 50 };
        expect(pngExportSize(narrow, 8000)).toEqual({ width: 1000, height: 500 });
    });

    it('rounds each axis independently, the way the raster does', () => {
        const odd = { width: 333, height: 111 };
        const size = pngExportSize(odd, 500);
        expect(size).toEqual({
            width: Math.round(333 * (500 / 333)),
            height: Math.round(111 * (500 / 333)),
        });
    });
});
