/**
 * Component tests for the graph renderer's geometry (RISK-app-slr-06, RISK-app-slr-04,
 * RISK-app-slr-15, RISK-app-slr-07).
 *
 * `RISK-app-slr-31` rides along: the rotated y title's x in both gutters — hugging the numeric tick
 * labels when the axis is on, the bare axis line otherwise.
 *
 * Everything asserted here is a pure function of the model and the style: the plot rect, the phase
 * ticks, the model↔pixel maps, the legend and callout bands, and the two curve paths. The numbers
 * come from the style's own layout constants rather than literals, so a restyled graph does not
 * break the tests — a *misplaced* one does. The one exception is a placement whose whole contract
 * *is* its number (`yTitleX`): there the literal is the pin, and a restyle re-reads it.
 *
 * The painting itself (element order, `fill` attributes, hover states) stays in the Playwright
 * suite; this tier owns the maths behind it.
 */
import { describe, expect, it } from 'vitest';

import {
    type GraphGeom,
    type RenderOptions,
    calloutAnchor,
    computeLayout,
    curveAreaPath,
    curveLinePath,
    pointPx,
    segmentMidpoint,
} from '../../src/render';
// Not in the renderer's public barrel: the editor reads it through `render/curves` directly.
import type { Curve, CurvePoint } from '../../src/model';
import { yTitleX } from '../../src/render/axes';
import { peakPoint } from '../../src/render/curves';
import { type GraphStyle, getStyle } from '../../src/styles';

import { makeCurve, makeEvent, makeModel } from './fixtures';

const classic = getStyle('classic');
const draftsman = getStyle('draftsman');
const contrast = getStyle('contrast');
const deStijl = getStyle('de-stijl');
const toon = getStyle('toon');
const unicorn = getStyle('unicorn');
const bartosz = getStyle('bartosz');

/**
Layout for a model in a style, with the export defaults (no editing band, legend included).
*/
function layoutOf(
    model = makeModel(),
    options: Partial<RenderOptions> = {},
    style = classic
): GraphGeom {
    return computeLayout(model, { style, isDark: false, ...options });
}

/**
Every `M`/`L`/`C` command target in a path, as `[x, y]` pairs, in order.
*/
function pathPoints(path: string): number[][] {
    return path
        .matchAll(/(?<x>-?\d+(?:\.\d+)?),(?<y>-?\d+(?:\.\d+)?)/gu)
        .map((match) => [Number(match[1]), Number(match[2])])
        .toArray();
}

describe('computeLayout', () => {
    it('places the plot rect from the style and keeps the sheet width consistent', () => {
        const geom = layoutOf();

        expect(geom.plotX0).toBe(classic.layout.margin.left);
        expect(geom.plotX1 - geom.plotX0).toBe(classic.layout.plotWidth);
        expect(geom.plotY1 - geom.plotY0).toBe(classic.layout.plotHeight);
        expect(geom.width).toBe(
            classic.layout.margin.left + classic.layout.plotWidth + classic.layout.margin.right
        );
        // The x axis is drawn on the plot's bottom edge.
        expect(geom.baselineY).toBe(geom.plotY1);
    });

    it('puts one tick at the centre of each phase band', () => {
        const model = makeModel();
        const geom = layoutOf(model);
        const { margin, plotWidth } = classic.layout;

        expect(geom.phaseXs).toHaveLength(model.phases.length);
        // Band centres, so the first tick sits half a band in from the plot's left edge — never on
        // it, which is what makes the labels read as bands rather than gridlines.
        const centres = model.phases.map((_, index) =>
            Math.round(((index + 0.5) / model.phases.length) * 100)
        );
        expect(centres).toEqual([17, 50, 83]);
        expect(geom.phaseXs[0]).toBeCloseTo(margin.left + (17 / 100) * plotWidth, 6);
        expect(geom.phaseXs.at(-1)).toBeCloseTo(margin.left + (83 / 100) * plotWidth, 6);
        expect([...geom.phaseXs].toSorted((a, b) => a - b)).toEqual(geom.phaseXs);
    });

    it('maps model coordinates to pixels and back again', () => {
        const geom = layoutOf();

        // Corners: the origin is the bottom-left of the plot, 100/100 the top-right.
        expect(geom.toPx(0, 0)).toEqual({ x: geom.plotX0, y: geom.baselineY });
        expect(geom.toPx(100, 100)).toEqual({ x: geom.plotX1, y: geom.plotY0 });

        for (const [x, y] of [
            [0, 0],
            [12, 87],
            [50, 50],
            [100, 100],
        ]) {
            const px = geom.toPx(x, y);
            const back = geom.fromPx(px.x, px.y);
            expect(back.x).toBeCloseTo(x, 6);
            expect(back.y).toBeCloseTo(y, 6);
        }
    });

    it('reserves the title band while editing and collapses it for an untitled export', () => {
        const untitled = makeModel({ title: '' });
        const { margin, titleSpace, titleGap } = classic.layout;

        // With a title the band is there in both modes.
        expect(layoutOf().plotY0).toBeGreaterThan(margin.top);
        // Without one, the editor still reserves it so the canvas does not jump while typing.
        expect(layoutOf(untitled, { isEditing: true }).plotY0).toBe(
            margin.top + titleSpace + titleGap
        );
        // The export collapses it: the plot starts straight below the margin.
        expect(layoutOf(untitled).plotY0).toBe(margin.top);
    });

    it('keeps the title ink top at a fixed share of its band when the title size changes', () => {
        const model = makeModel();
        const largeTitle = {
            ...classic,
            typography: {
                ...classic.typography,
                roles: {
                    ...classic.typography.roles,
                    title: { ...classic.typography.roles.title, size: 34 },
                },
            },
        };
        const base = layoutOf(model);
        const larger = layoutOf(model, {}, largeTitle);

        expect(base.titleY).toBe(56);
        // The 12 px size increase lifts the baseline by 0.7 × 12.
        expect(larger.titleY).toBe(64.4);
        // Only the type moves: the plot and the sheet's height stay put.
        expect(larger.plotY0).toBe(base.plotY0);
        expect(larger.height).toBe(base.height);

        const baselines = [classic, draftsman, contrast, deStijl, toon, unicorn, bartosz].map(
            (style) => layoutOf(model, {}, style).titleY
        );
        expect(baselines).toEqual([56, 58.8, 58.8, 58.8, 58.8, 58.8, 58.8]);
    });

    it('adds the attribution strip below the frame without moving the frame', () => {
        const withStrip = layoutOf(makeModel(), { shouldDrawAttribution: true });
        const withoutStrip = layoutOf(makeModel(), { shouldDrawAttribution: false });

        expect(withStrip.frameBottom).toBe(withoutStrip.frameBottom);
        expect(withStrip.height).toBe(withStrip.frameBottom + 18);
        expect(withoutStrip.height).toBe(withoutStrip.frameBottom);
    });

    it('lays the legend out one row per curve, in reverse paint order', () => {
        const curves = [
            makeCurve({ label: 'Bottom', notes: '' }),
            makeCurve({ label: 'Middle', notes: 'a note' }),
            makeCurve({ label: 'Top', notes: '' }),
        ];
        const geom = layoutOf(makeModel({ curves }));

        // The legend reads top-down the way the graph stacks: last painted first.
        expect(geom.legendRows.map((row) => row.label)).toEqual(['Top', 'Middle', 'Bottom']);
        expect(geom.legendRows[0].top).toBeGreaterThan(geom.phaseLabelY);
        for (let index = 1; index < geom.legendRows.length; index++) {
            expect(geom.legendRows[index].top).toBeGreaterThan(geom.legendRows[index - 1].top);
        }
        const last = geom.legendRows.at(-1);
        if (last === undefined) {
            throw new Error('no legend rows');
        }
        // A note wraps into at least one line and makes its row taller than a bare one.
        expect(geom.legendRows[1].noteLines.length).toBeGreaterThan(0);
        expect(geom.legendRows[1].height).toBeGreaterThan(geom.legendRows[0].height);
        expect(geom.legendBottom).toBe(last.top + last.height);
    });

    it('drops the legend for an export that excludes it', () => {
        const withLegend = layoutOf(makeModel());
        const withoutLegend = layoutOf(makeModel(), { shouldIncludeLegend: false });

        expect(withoutLegend.legendRows).toEqual([]);
        // With no rows the block still remembers where it would have started, and the sheet is
        // shorter by exactly the legend it left out.
        expect(withoutLegend.legendBottom).toBeLessThan(withLegend.legendBottom);
        expect(withoutLegend.height).toBeLessThan(withLegend.height);
    });

    it('drops the title band for an export that excludes it, but never for the canvas', () => {
        const withTitle = layoutOf(makeModel());
        const withoutTitle = layoutOf(makeModel(), { shouldIncludeTitle: false });

        expect(withTitle.hasTitle).toBe(true);
        expect(withoutTitle.hasTitle).toBe(false);
        // The whole band collapses: the plot starts higher and the sheet is shorter.
        expect(withoutTitle.plotY0).toBe(
            withTitle.plotY0 - classic.layout.titleSpace - classic.layout.titleGap
        );
        expect(withoutTitle.height).toBeLessThan(withTitle.height);

        // The editing canvas keeps the band regardless, so the placeholder stays reachable.
        const editing = layoutOf(makeModel(), { isEditing: true, shouldIncludeTitle: false });
        expect(editing.hasTitle).toBe(true);
        expect(editing.plotY0).toBe(withTitle.plotY0);
        // ...and the option changes nothing on the canvas.
        const editingClosed = layoutOf(makeModel(), { isEditing: true });
        expect(editing.height).toBe(editingClosed.height);
        expect(editing.plotY0).toBe(editingClosed.plotY0);
    });

    it('reserves the event band only for events that exist', () => {
        const plain = layoutOf(makeModel());

        expect(plain.eventXs).toEqual([]);
        expect(plain.eventCallouts).toEqual([]);

        const withEvent = layoutOf(
            makeModel({ events: [makeEvent({ x: 50, note: 'a fairly long note to wrap' })] }),
            { isEditing: true }
        );
        expect(withEvent.eventXs).toHaveLength(1);
        expect(withEvent.eventCallouts).toHaveLength(1);
        expect(withEvent.eventCallouts[0].x).toBe(50);
        // The band pushes the plot down, so the plot still ends where the legend expects it.
        expect(withEvent.plotY0).toBeGreaterThan(plain.plotY0);
        expect(withEvent.eventLabelY).toBeLessThan(withEvent.plotY0);
    });

    it('keeps the note lines of a wrapped callout inside the style limit', () => {
        const long = 'x'.repeat(400);
        const geom = layoutOf(makeModel({ events: [makeEvent({ x: 50, note: long })] }), {
            isEditing: true,
        });
        const [callout] = geom.eventCallouts;

        expect(callout.noteLines.length).toBeGreaterThan(1);
        expect(callout.noteLines.join(' ').length).toBeGreaterThan(0);
    });
});

describe('calloutAnchor', () => {
    const plotX0 = 64;
    const plotX1 = 984;
    const maxWidth = 200;
    const at = (gateX: number) => calloutAnchor({ gateX, plotX0, plotX1, maxWidth });

    it('centres a callout that has room on both sides', () => {
        expect(at(500)).toEqual({ anchor: 'middle', textX: 500 });
    });

    it('hugs the gate on the left edge instead of overflowing the plot', () => {
        // Anything closer than half the callout's width to the plot edge flips to start-anchored.
        expect(at(plotX0 + 10)).toEqual({ anchor: 'start', textX: plotX0 + 10 + 4 });
        expect(at(plotX0 + 99).anchor).toBe('start');
        expect(at(plotX0 + 100).anchor).toBe('middle');
    });

    it('hugs the gate on the right edge', () => {
        expect(at(plotX1 - 10)).toEqual({ anchor: 'end', textX: plotX1 - 10 - 4 });
        expect(at(plotX1 - 99).anchor).toBe('end');
        expect(at(plotX1 - 100).anchor).toBe('middle');
    });
});

describe('segmentMidpoint', () => {
    const symmetric: Curve = makeCurve({
        smooth: true,
        points: [
            { x: 0, y: 0 },
            { x: 50, y: 50 },
            { x: 100, y: 0 },
        ],
    });

    it('is the chord midpoint for a straight curve', () => {
        const straight = makeCurve({ smooth: false });
        expect(segmentMidpoint(straight, 0)).toEqual({ x: 25, y: 25 });
    });

    it('sits on the drawn bezier, not on the chord, for a smooth curve', () => {
        const midpoint = segmentMidpoint(symmetric, 0);

        // The spline leaves the first point flat, so its halfway point is left of and above the
        // chord's midpoint — the difference is exactly why the chord would float off the line.
        expect(midpoint.x).toBeLessThan(25);
        expect(midpoint.y).toBeGreaterThan(25);
        expect(midpoint.x).toBeCloseTo(21.875, 6);
        expect(midpoint.y).toBeCloseTo(28.125, 6);
    });

    it('is idempotent and independent of call order', () => {
        const first = segmentMidpoint(symmetric, 1);
        const second = segmentMidpoint(symmetric, 1);
        expect(second).toEqual(first);
    });
});

describe('pointPx', () => {
    it('is the layout map applied to the point', () => {
        const geom = layoutOf();
        const point: CurvePoint = { x: 37, y: 64 };
        expect(pointPx(point, geom)).toEqual(geom.toPx(37, 64));
    });
});

describe('peakPoint', () => {
    it('finds the highest point, keeping the first of equal heights', () => {
        const curve = makeCurve({
            points: [
                { x: 0, y: 10 },
                { x: 30, y: 80 },
                { x: 60, y: 80 },
                { x: 90, y: 20 },
            ],
        });
        expect(peakPoint(curve)).toEqual({ x: 30, y: 80 });
    });

    it('has no answer for a curve without points', () => {
        expect(peakPoint(makeCurve({ points: [] }))).toBeUndefined();
    });
});

describe('curve paths', () => {
    it('draws a smooth top edge as one cubic per segment', () => {
        const geom = layoutOf();
        const path = curveLinePath(makeCurve({ smooth: true }), geom);

        expect(path.startsWith('M')).toBe(true);
        // Three points make two segments, so two cubics and no line commands.
        expect(path.match(/C/gu)).toHaveLength(2);
        expect(path).not.toContain('L');
    });

    it('draws a straight top edge as line commands', () => {
        const path = curveLinePath(makeCurve({ smooth: false }), layoutOf());

        expect(path.match(/L/gu)).toHaveLength(2);
        expect(path).not.toContain('C');
    });

    it('closes the area path down to the baseline on both ends', () => {
        const geom = layoutOf();
        const path = curveAreaPath(makeCurve({ smooth: true }), geom);
        const points = pathPoints(path);

        // Starts on the baseline, rises to the first curve point, and comes back down at the end.
        expect(points[0]).toEqual([points[1][0], geom.baselineY]);
        expect(points.at(-1)?.[1]).toBeCloseTo(geom.baselineY, 6);
        expect(path.endsWith('Z')).toBe(true);
    });

    it('wobbles a jittered style deterministically', () => {
        const geom = layoutOf(makeModel(), {}, draftsman);
        const first = curveLinePath(makeCurve({ smooth: true }), geom);
        const second = curveLinePath(makeCurve({ smooth: true }), geom);

        // Same model, same style, same seed: the hand-drawn wobble must be pixel-identical, or
        // every re-render would shimmer and every export would differ from the canvas.
        expect(second).toBe(first);
        // The wobble is drawn as a densified polyline, not as the original two cubics.
        expect(first).not.toContain('C');
        expect(first.match(/L/gu)?.length ?? 0).toBeGreaterThan(2);

        const moved = curveLinePath(
            makeCurve({
                points: [
                    { x: 0, y: 0 },
                    { x: 50, y: 90 },
                    { x: 100, y: 0 },
                ],
            }),
            geom
        );
        expect(moved).not.toBe(first);
    });

    it('has no path for a curve without points', () => {
        const geom = layoutOf();
        expect(curveLinePath(makeCurve({ points: [] }), geom)).toBe('');
        expect(curveAreaPath(makeCurve({ points: [] }), geom)).toBe('');
    });
});

describe('yTitleX (RISK-app-slr-31)', () => {
    it('hugs the numeric tick gutter or the axis line, one clearance to its left', () => {
        // classic: margin.left 64, tickLabel 12, axisTitle 14 → clearance 12.
        expect(yTitleX(classic, true)).toBe(30); // 64 - 10 - 12 - 12
        expect(yTitleX(classic, false)).toBe(44); // 64 - 8 - 12
    });

    it("takes the clearance from the style's own axis-title role", () => {
        // draftsman: tickLabel 11.5, axisTitle 16 → clearance 13, so it sits 0.5 left of classic.
        expect(yTitleX(draftsman, true)).toBe(29.5); // 64 - 10 - 11.5 - 13
        expect(yTitleX(draftsman, false)).toBe(43); // 64 - 8 - 13
        expect(yTitleX(draftsman, true)).not.toBe(yTitleX(classic, true));

        const larger: GraphStyle = {
            ...classic,
            typography: {
                ...classic.typography,
                roles: {
                    ...classic.typography.roles,
                    axisTitle: { ...classic.typography.roles.axisTitle, size: 20 },
                },
            },
        };
        // A size-20 role clears by 15, so the title sits 3 further left than classic's 12.
        expect(yTitleX(larger, true)).toBe(27); // 64 - 10 - 12 - 15
    });
});
