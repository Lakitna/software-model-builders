/**
RISK-app-tam-09 / RISK-app-tam-10 / RISK-app-tam-25 / RISK-app-tam-48 — the sheet: a fixed drawing whose bands collapse when nobody wrote in them, drawn
from model units and mapped once.
RISK-app-tam-58 — the rotated y name is set one measured clearance left of the widest tick word, not
at a fixed offset.
RISK-app-tam-25 / RISK-app-tam-48 — the title and the description: the description breaks on newlines and wraps, and an
empty field keeps its band only while editing.
RISK-app-tam-11 — colour overrides resolve through the shared fill rule, so a region with no override
paints the style's ramp and a picked colour wins outright.

DOM-free on purpose: what an element looks like is the browser tier's business (`tests/e2e`), and
what the numbers are is this file's.
*/
import { describe, expect, it } from 'vitest';

import { patched } from '@repo/e2e-support';
import { fontSpec, textWidth, titleClearance } from '@repo/svg';

import type { Marker, MindsetsModel, RegionSpec } from '../../src/model';
import {
    AXIS_Y,
    createDefaultModel,
    createPresetModel,
    toScreenX,
    toScreenY,
    yTickLabel,
} from '../../src/model';
import { yAxisTitleX } from '../../src/render/axes';
import { INK_ASCENT, TITLE_INK_TOP, layoutSheet } from '../../src/render/layout';
import { markerOpacity, regionPaint } from '../../src/render/paint';
import { polygonPath } from '../../src/render/regions';
import { STYLES, getStyle } from '../../src/styles';

import { SIXTH_MINDSET } from '../fixtures/six-region';

const classic = getStyle('classic');
const PLOT = { x: 132, y: 92, width: 1000, height: 560 };

const widestWord = (style: typeof classic): number => {
    const spec = fontSpec(style.typography.roles.tickLabel, style.typography.fallback);
    const widths = AXIS_Y.ticks.map((tick) => textWidth(yTickLabel(tick), spec));
    return Math.max(...widths);
};

const padOf = (style: typeof classic): number => titleClearance(style.typography.roles.axisTitle);

const expectedX = (style: typeof classic): number =>
    PLOT.x - style.layout.tickGap - widestWord(style) - padOf(style);

const paintedRegion = (model: MindsetsModel): RegionSpec => {
    const region = model.regions.at(2);
    if (region === undefined) {
        throw new Error('the default model is missing its third region');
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

    it('puts the top blank at the sheet’s padding for every role size', () => {
        const model = createDefaultModel();
        const at22 = layoutSheet(model, classic, { isEditing: false });
        const titleRole = patched(classic.typography.roles.title, { size: 34 });
        const roles = patched(classic.typography.roles, { title: titleRole });
        const typography = patched(classic.typography, { roles });
        const largerStyle = patched(classic, { typography });
        const at34 = layoutSheet(model, largerStyle, { isEditing: false });
        // The ink top is the blank the author sees: each baseline minus its own ascent is padding.
        expect(Math.round(at22.titleY - 22 * INK_ASCENT)).toBe(classic.layout.padding);
        expect(Math.round(at34.titleY - 34 * INK_ASCENT)).toBe(classic.layout.padding);
        // The two terms that make it: the reduced margin plus the band's ink-top share.
        expect(classic.layout.margin.top + classic.layout.titleSpace * TITLE_INK_TOP).toBe(
            classic.layout.padding
        );
    });

    it('no style overrides the margin or the band', () => {
        for (const style of STYLES) {
            expect(style.layout.margin).toEqual(classic.layout.margin);
            expect(style.layout.titleSpace).toBe(classic.layout.titleSpace);
        }
        // The plot box is one fixed number, so a style switch cannot move it.
        const model = createDefaultModel();
        for (const style of STYLES) {
            expect(layoutSheet(model, style, { isEditing: false }).plot).toEqual(
                layoutSheet(model, classic, { isEditing: false }).plot
            );
        }
    });

    it('drops an empty description band on an export', () => {
        const model = createDefaultModel();
        model.descriptor = '';
        const exported = layoutSheet(model, classic, { isEditing: false });
        expect(exported.hasDescriptor).toBe(false);
    });

    it('keeps an empty description band while editing', () => {
        const model = createDefaultModel();
        model.descriptor = '';
        const exported = layoutSheet(model, classic, { isEditing: false });
        const editing = layoutSheet(model, classic, { isEditing: true });
        expect(editing.hasDescriptor).toBe(true);
        expect(editing.height).toBeGreaterThan(exported.height);
    });

    it('reserves an 18 px strip for the attribution and leaves the frame height alone', () => {
        const model = createDefaultModel();
        const withStrip = layoutSheet(model, classic, {
            isEditing: false,
            shouldDrawAttribution: true,
        });
        const withoutStrip = layoutSheet(model, classic, { isEditing: false });
        // The export's strip is the only difference: the framed sheet is the same in both calls.
        expect(withStrip.height - withStrip.frameHeight).toBe(18);
        expect(withStrip.height).toBe(withoutStrip.height + 18);
        expect(withStrip.frameHeight).toBe(withoutStrip.frameHeight);
        expect(withoutStrip.height).toBe(withoutStrip.frameHeight);
    });

    it('breaks the description on explicit newlines', () => {
        const model = createDefaultModel();
        model.descriptor = 'First line\nSecond line';
        const layout = layoutSheet(model, classic, { isEditing: false });
        expect(layout.descriptorLines).toEqual(['First line', 'Second line']);
    });

    it('wraps a long description line', () => {
        const model = createDefaultModel();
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

    it('is a fixed drawing: a six-region model does not widen the sheet', () => {
        const defaultModel = createPresetModel(0);
        const wider = createPresetModel(0);
        wider.regions = [SIXTH_MINDSET, ...wider.regions];
        const base = layoutSheet(defaultModel, classic, { isEditing: false });
        const sixRegion = layoutSheet(wider, classic, { isEditing: false });
        expect(sixRegion.width).toBe(base.width);
        expect(sixRegion.plot).toEqual(base.plot);
    });
});

describe('yAxisTitleX (RISK-app-tam-58)', () => {
    it('hugs the widest tick word, one measured clearance left of it', () => {
        const x = yAxisTitleX(classic, PLOT);
        expect(x).toBe(expectedX(classic));
        // The widest tick word's left ink edge sits exactly `pad` right of the descriptor's
        // baseline, and that pad is wider than half the rotated title's own band, so its ink
        // cannot reach a word.
        const tickEdge = PLOT.x - classic.layout.tickGap - widestWord(classic);
        expect(tickEdge - x).toBe(padOf(classic));
        expect(padOf(classic)).toBeGreaterThan(classic.typography.roles.axisTitle.size / 2);
        // The move is to the right of the old fixed 136 px offset, never to the left.
        expect(x).toBeGreaterThan(PLOT.x - 136);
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
        expect(regionPaint(model, classic, paintedRegion(model), 2, false)).toBe(
            classic.regions.light[2]
        );
    });

    it('lets an author’s colour win outright', () => {
        const model = createDefaultModel();
        model.fills = { everything: { color: '#2f6f4f', colorCustom: true } };
        expect(regionPaint(model, classic, paintedRegion(model), 2, false)).toBe('#2f6f4f');
    });

    it('clamps a marker’s stored fill opacity to the shared bounds (RISK-app-tam-37)', () => {
        const marker: Marker = { id: 'm1', text: 'x', at: { x: 8, y: 3 }, target: undefined };
        // No fill of its own: the plate is fully opaque.
        expect(markerOpacity(marker)).toBe(1);

        // A stored or foreign value lands inside the same 0.05–1 range as a region's.
        marker.fill = { color: '#000000', opacity: 0 };
        expect(markerOpacity(marker)).toBe(0.05);
        marker.fill = { color: '#000000', opacity: 5 };
        expect(markerOpacity(marker)).toBe(1);
        marker.fill = { color: '#000000', opacity: 0.4 };
        expect(markerOpacity(marker)).toBe(0.4);
    });
});
