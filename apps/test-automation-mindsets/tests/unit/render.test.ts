/**
REQ-app-tam-11 — the sheet: a fixed drawing whose bands collapse when nobody wrote in them, drawn
from model units and mapped once.
REQ-app-tam-18 — the title and the description: the description breaks on newlines and wraps, and an
empty field keeps its band only while editing.
REQ-app-tam-19 — colour overrides resolve through the shared fill rule, so a region with no override
paints the style's ramp and a picked colour wins outright, while the picker's alpha rides the region's
`fill-opacity` (opaque when nobody set one).

DOM-free on purpose: what an element looks like is the browser tier's business (`tests/e2e`), and
what the numbers are is this file's.
*/
import { describe, expect, it } from 'vitest';

import type { Marker, MindsetsModel, RegionSpec } from '../../src/model';
import { createDefaultModel, createPresetModel, toScreenX, toScreenY } from '../../src/model';
import { layoutSheet } from '../../src/render/layout';
import { markerPaint, regionOpacity, regionPaint } from '../../src/render/paint';
import { polygonPath } from '../../src/render/regions';
import { getStyle } from '../../src/styles';

const classic = getStyle('classic');
const draftsman = getStyle('draftsman');
const PLOT = { x: 132, y: 92, width: 1000, height: 560 };

const regionAt = (model: MindsetsModel, index: number): RegionSpec => {
    const region = model.regions.at(index);
    if (region === undefined) {
        throw new Error('the default model is missing a region');
    }
    return region;
};

describe('layoutSheet', () => {
    it('reserves the title band for a written title and drops it for an empty one', () => {
        const model = createDefaultModel();
        const withTitle = layoutSheet(model, classic, { isEditing: false });
        expect(withTitle.hasTitle).toBe(true);
        expect(withTitle.plot.y).toBeGreaterThan(classic.layout.margin.top);

        model.title = '';
        const withoutTitle = layoutSheet(model, classic, { isEditing: false });
        expect(withoutTitle.hasTitle).toBe(false);
        // Without a title the plot keeps one padding of top clearance, not zero.
        expect(withoutTitle.plot.y).toBe(classic.layout.margin.top + classic.layout.padding);
        expect(withoutTitle.height).toBeLessThan(withTitle.height);
    });

    it('keeps an empty title’s band while editing', () => {
        const model = createDefaultModel();
        model.title = '';
        const editing = layoutSheet(model, classic, { isEditing: true });
        expect(editing.hasTitle).toBe(true);
        expect(editing.plot.y).toBe(classic.layout.margin.top + classic.layout.titleSpace);
    });

    it('drops the description band on an export and keeps it while editing', () => {
        const model = createDefaultModel();
        model.descriptor = '';
        const exported = layoutSheet(model, classic, { isEditing: false });
        const editing = layoutSheet(model, classic, { isEditing: true });
        expect(exported.hasDescriptor).toBe(false);
        expect(editing.hasDescriptor).toBe(true);
        expect(editing.height).toBeGreaterThan(exported.height);
    });

    it('breaks the description on explicit newlines and wraps a long line', () => {
        const model = createDefaultModel();
        model.descriptor = 'First line\nSecond line';
        const layout = layoutSheet(model, classic, { isEditing: false });
        expect(layout.descriptorLines).toEqual(['First line', 'Second line']);

        model.descriptor = 'word '.repeat(200);
        const wrapped = layoutSheet(model, classic, { isEditing: false });
        expect(wrapped.descriptorLines.length).toBeGreaterThan(2);
    });

    it('is a fixed drawing: the width does not depend on the model', () => {
        const full = layoutSheet(createPresetModel(0), classic, { isEditing: false });
        const simplified = layoutSheet(createPresetModel(1), classic, { isEditing: false });
        expect(full.width).toBe(simplified.width);
        expect(full.plot).toEqual(simplified.plot);
    });
});

describe('polygonPath', () => {
    it('maps a rectangle to its four corners and closes the ring', () => {
        const path = polygonPath(
            [
                { x: 0, y: 1 },
                { x: 100, y: 1 },
                { x: 100, y: 1000 },
                { x: 0, y: 1000 },
            ],
            PLOT
        );
        expect(path).toBe(
            [
                `M${String(toScreenX(0, PLOT))} ${String(toScreenY(1, PLOT))}`,
                `L${String(toScreenX(100, PLOT))} ${String(toScreenY(1, PLOT))}`,
                `L${String(toScreenX(100, PLOT))} ${String(toScreenY(1000, PLOT))}`,
                `L${String(toScreenX(0, PLOT))} ${String(toScreenY(1000, PLOT))}`,
                'Z',
            ].join(' ')
        );
        expect(path).not.toContain('NaN');
    });

    it('never emits a NaN or Infinity coordinate for any preset', () => {
        for (const preset of [0, 1]) {
            const model = createPresetModel(preset);
            for (const region of model.regions) {
                expect(polygonPath(region.boundary, PLOT)).not.toMatch(/NaN|Infinity/u);
            }
            for (const zone of model.avoid) {
                expect(polygonPath(zone.boundary, PLOT)).not.toMatch(/NaN|Infinity/u);
            }
        }
    });
});

describe('paint', () => {
    it('paints a region with the style’s ramp at its index', () => {
        const model = createDefaultModel();
        expect(regionPaint(model, classic, regionAt(model, 2), 2, false)).toBe(
            classic.regions.light[2]
        );
    });

    it('lets an author’s colour win outright', () => {
        const model = createDefaultModel();
        model.fills = { everything: { color: '#2f6f4f', colorCustom: true } };
        expect(regionPaint(model, classic, regionAt(model, 2), 2, false)).toBe('#2f6f4f');
    });

    it('paints a region with the style’s hatch when the style hatches', () => {
        const model = createDefaultModel();
        expect(regionPaint(model, draftsman, regionAt(model, 0), 0, false)).toBe('url(#tam-pat-0)');
    });

    it('gives a marker the colour of the region it sits in, and its own when it has one', () => {
        const model = createDefaultModel();
        const marker: Marker = { id: 'm1', text: 'x', at: { x: 8, y: 3 }, target: undefined };
        model.markers.push(marker);
        // (8, 3) is cherry pick, which is slot 1 in the ramp.
        expect(markerPaint(classic, marker, 0, false)).toBe(classic.canvas.light.chip);

        marker.fill = { color: '#1f4e79', colorCustom: true };
        expect(markerPaint(classic, marker, 0, false)).toBe('#1f4e79');
    });
});

describe('region fill-opacity (REQ-app-tam-19)', () => {
    it('resolves the alpha the region paints at, and 1 with no override', () => {
        const model = createDefaultModel();
        const region = regionAt(model, 1);
        // No override: the style's ramp paints, and the region stays fully opaque.
        expect(regionOpacity(model, classic, region, 1, false)).toBe(1);

        model.fills = { [region.id]: { color: '#1f4e79', colorCustom: true, opacity: 0.4 } };
        expect(regionOpacity(model, classic, region, 1, false)).toBe(0.4);

        // An override that carries no `opacity` keeps today's fully-opaque paint.
        model.fills = { [region.id]: { color: '#1f4e79', colorCustom: true } };
        expect(regionOpacity(model, classic, region, 1, false)).toBe(1);
    });
});
