/**
 * Pins the one decision in `createSheetExporter` that is pure logic and easy to regress: measuring a
 * sheet must not build one when the builder supplies a `measure` hook.
 *
 * That matters in the graph builder, whose PNG size hint is recomputed on every keystroke of the
 * width field: `computeLayout` is cheap, building and serializing an SVG is not. The rest of this
 * module is blob/anchor/canvas plumbing, which a browser uniquely proves and the export specs cover.
 */
import { describe, expect, it, vi } from 'vitest';

import { createSheetExporter } from '../../src/index';

// No DOM exists in this tier, and `measureSheet` never touches the element it is handed — the stub
// only has to satisfy the type, so it takes one explicit cast.
// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
const placeholderSvg = undefined as unknown as SVGSVGElement;

describe('RISK-pkg-ui-17 createSheetExporter.measureSheet', () => {
    it('uses the measure hook instead of rendering', () => {
        const render = vi.fn(() => ({ svg: placeholderSvg, width: 100, height: 50 }));
        const measure = vi.fn(() => ({ width: 100, height: 50 }));
        const exporter = createSheetExporter({
            render,
            measure,
            style: fakeStyle,
            subject: 'test',
        });

        expect(exporter.measureSheet(42, request())).toStrictEqual({ width: 100, height: 50 });
        expect(measure).toHaveBeenCalledOnce();
        expect(render).not.toHaveBeenCalled();
    });

    it('falls back to rendering when no measure hook is given', () => {
        const render = vi.fn(() => ({ svg: placeholderSvg, width: 220, height: 140 }));
        const exporter = createSheetExporter({
            render,
            style: fakeStyle,
            subject: 'test',
        });

        expect(exporter.measureSheet(42, request())).toStrictEqual({ width: 220, height: 140 });
        expect(render).toHaveBeenCalledOnce();
    });
});

function request() {
    return {
        isDark: false,
        isTransparent: false,
        shouldIncludeTitle: true,
        shouldIncludeDescription: true,
        shouldIncludeLegend: true,
    };
}

/**
The exporter's only style input: the faces to embed and the canvas ground. A real style satisfies
this structurally; the export e2e specs prove the values reach the file.
*/
const fakeStyle = () => ({
    typography: { fonts: [] as (readonly [string, number])[] },
    canvas: { light: { background: '#fafafa' }, dark: { background: '#111111' } },
});
