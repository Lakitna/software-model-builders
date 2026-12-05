/**
RISK-app-tam-15 / RISK-app-tam-16 / RISK-app-tam-17 / RISK-app-tam-19 — the marker plate's geometry and colours: measured wrapping, the three-line
ellipsis, the SVG clamp, the solid/gradient text ground, and the hit test the editor shares with the
renderer.

RISK-app-tam-37 — a marker's stored fill opacity is clamped through the shared bounds when the solid
plate is composited.

DOM-free on purpose: `textWidth` falls back to `length * 8` under the canvas stub, so the assertions
are about relationships (min size, bounded width, three lines) rather than one browser's metrics.
*/
import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@repo/styles';

import { createDefaultModel, mindsetAt, type Marker } from '../../src/model';
import {
    MARKER_ARROW_BUTTON_GAP,
    MARKER_ARROW_BUTTON_RADIUS,
    MARKER_GRIP_RADIUS,
    MARKER_MAX_LINES,
    MARKER_MIN_HEIGHT,
    MARKER_MIN_WIDTH,
    arrowAffordanceAt,
    arrowButtonOf,
    clampMarkerAt,
    markerHit,
    measureMarker,
} from '../../src/render/marker-layout';
import { blendHex, isGradientMarker, markerColors, markerPaint } from '../../src/render/paint';
import { STYLES, getStyle, regionColor } from '../../src/styles';

const classic = getStyle('classic');
const PLOT = { x: 157, y: 76, width: 1000, height: 560 };
const BOUNDS = { width: 1205, height: 800 };

const DEFAULT_AT = { x: 20, y: 5 };

const marker = (text: string, at: Marker['at'] = DEFAULT_AT): Marker => ({
    id: 'm1',
    text,
    at,
    target: undefined,
});

const measure = (subject: Marker) =>
    measureMarker({
        marker: subject,
        model: createDefaultModel(),
        style: classic,
        isDark: false,
        plot: PLOT,
        bounds: BOUNDS,
        index: 0,
    });

describe('measureMarker', () => {
    it('gives a short label the minimum plate, not a fixed disc', () => {
        const layout = measure(marker('CI'));
        expect(layout.box.width).toBe(MARKER_MIN_WIDTH);
        expect(layout.box.height).toBe(MARKER_MIN_HEIGHT);
        expect(layout.lines).toHaveLength(1);
        expect(layout.placeholder).toBe(false);
    });

    it('keeps a single long line under the maximum text width', () => {
        const layout = measure(marker('a'.repeat(20)));
        expect(layout.lines).toHaveLength(1);
        expect(layout.box.width).toBe(20 * 8 + 24);
    });

    it('wraps to three lines and ellipsises the overflow', () => {
        const layout = measure(marker('Smoke suite '.repeat(20)));
        expect(layout.lines).toHaveLength(MARKER_MAX_LINES);
        expect(layout.lines.at(-1)?.text).toMatch(/…$/u);
    });

    it('hard-breaks one overlong word without overflowing the plate', () => {
        const layout = measure(marker('a'.repeat(400)));
        expect(layout.lines.length).toBeLessThanOrEqual(MARKER_MAX_LINES);
        expect(layout.lines.at(-1)?.text).toMatch(/…$/u);
    });

    it('is a dashed placeholder while the text is empty', () => {
        const layout = measure(marker(''));
        expect(layout.placeholder).toBe(true);
        expect(layout.lines).toHaveLength(1);
        expect(layout.box.width).toBeGreaterThanOrEqual(MARKER_MIN_WIDTH);
    });

    it('clamps the plate inside the SVG, not the plot', () => {
        const layout = measure(marker('CI', { x: 100, y: 1 }));
        expect(layout.box.x + layout.box.width).toBeLessThanOrEqual(BOUNDS.width - 4);
        expect(layout.box.y + layout.box.height).toBeLessThanOrEqual(BOUNDS.height - 4);
    });

    it('clamps the plate inside the SVG at the bottom edge, not the plot', () => {
        // `y: 1` is the plot's bottom (636 px). A three-line plate is 64 px tall, so its unclamped
        // bottom would be 668 — past a 660-high sheet's 656 limit — and `clampBox` must lift it.
        const bounds = { width: BOUNDS.width, height: 660 };
        const layout = measureMarker({
            marker: marker('Smoke suite '.repeat(20), { x: 20, y: 1 }),
            model: createDefaultModel(),
            style: classic,
            isDark: false,
            plot: PLOT,
            bounds,
            index: 0,
        });

        expect(layout.lines).toHaveLength(MARKER_MAX_LINES);
        expect(layout.box.y + layout.box.height).toBeLessThanOrEqual(bounds.height - 4);
        // It is pinned to the bottom inset, not merely inside a bound the input already met.
        expect(layout.box.y).toBe(bounds.height - layout.box.height - 4);
        // And the plate shifted up from its unclamped centre, which is the plot's bottom.
        expect(layout.box.y + layout.box.height / 2).toBeLessThan(PLOT.y + PLOT.height);
    });

    it('puts a solid marker on its own colour', () => {
        const subject = marker('CI');
        subject.fill = { color: '#1f4e79', colorCustom: true };
        expect(isGradientMarker(subject)).toBe(false);
        const model = createDefaultModel();
        expect(markerPaint(model, classic, subject, 0, false)).toBe('#1f4e79');
    });

    it('treats a legacy hatch as a solid colour (Pattern is not offered)', () => {
        const subject = marker('CI');
        subject.fill = { color: '#ff0000', colorCustom: true, fillPattern: 'cross' };
        expect(isGradientMarker(subject)).toBe(false);
        const model = createDefaultModel();
        expect(markerPaint(model, classic, subject, 0, false)).toBe('#ff0000');
    });
});

describe('markerColors', () => {
    it("paints a marker with no fill on its region's colour", () => {
        const subject = marker('CI');
        const model = createDefaultModel();
        const index = model.regions.findIndex(
            (region) => region.id === mindsetAt(model.regions, DEFAULT_AT)?.id
        );
        const region = regionColor(classic, index, false);
        const colors = markerColors(model, classic, subject, false);
        const layout = measure(subject);
        expect(colors.isGradient).toBe(false);
        expect(colors.ground).toBe(region);
        expect(colors.textGround).toBe(region);
        expect(layout.ground).toBe(region);
        // The body is the region colour, so the region ring is 1:1 against it: the guard picks ink.
        expect(colors.accent).toBe(classic.canvas.light.markerInk);
        expect(contrastRatio(colors.ink, colors.textGround)).toBeGreaterThanOrEqual(4.5);
    });

    it("gives every style's default plate a ≥ 4.5:1 pair in both themes", () => {
        const model = createDefaultModel();
        const subject = marker('CI');
        const index = model.regions.findIndex(
            (region) => region.id === mindsetAt(model.regions, DEFAULT_AT)?.id
        );
        for (const style of STYLES) {
            for (const isDark of [false, true]) {
                const colors = markerColors(model, style, subject, isDark);
                expect(colors.ground).toBe(regionColor(style, index, isDark));
                expect(contrastRatio(colors.ink, colors.textGround)).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('paints the ink for a marker inside an avoid zone', () => {
        const model = createDefaultModel();
        // (70, 4.5) is the person avoid zone's own anchor, outside every region.
        const subject = marker('CI', { x: 70, y: 4.5 });
        const colors = markerColors(model, classic, subject, false);
        expect(colors.ground).toBe(classic.canvas.light.markerInk);
        expect(colors.textGround).toBe(classic.canvas.light.markerInk);
        expect(contrastRatio(colors.ink, colors.textGround)).toBeGreaterThanOrEqual(4.5);
    });

    it("picks black or white for an author's colour", () => {
        const model = createDefaultModel();
        const index = model.regions.findIndex(
            (region) => region.id === mindsetAt(model.regions, DEFAULT_AT)?.id
        );
        const region = regionColor(classic, index, false);
        const custom = (color: string): ReturnType<typeof markerColors> => {
            const subject = marker('CI');
            subject.fill = { color, colorCustom: true };
            return markerColors(model, classic, subject, false);
        };

        expect(custom('#808080').ink).toBe('#000000');
        expect(custom('#e8e8e8').ink).toBe('#000000');
        expect(custom('#202020').ink).toBe('#ffffff');
        // An author's light body lets the region ring clear 3:1, so the region identity survives.
        expect(custom('#e8e8e8').accent).toBe(region);

        // A mid-tone pick is stored and painted as given, not clamped toward more contrast.
        const mid = custom('#808080');
        expect(mid.ground).toBe('#808080');
        expect(mid.textGround).toBe('#808080');
    });

    it('flips the ink for a dark picked fill', () => {
        const subject = marker('CI');
        subject.fill = { color: '#101010', colorCustom: true };
        const colors = markerColors(createDefaultModel(), classic, subject, false);
        expect(colors.ink).not.toBe('#101010');
        expect(contrastRatio(colors.ink, colors.textGround)).toBeGreaterThanOrEqual(4.5);
    });

    it('gives a gradient marker a paper text pad', () => {
        const subject = marker('CI');
        subject.fill = { color: '#ffffff', gradientColors: ['#000000', '#ffffff'] };
        const colors = markerColors(createDefaultModel(), classic, subject, false);
        expect(colors.isGradient).toBe(true);
        expect(colors.textGround).toBe(classic.canvas.light.markerGround);
        const layout = measure(subject);
        expect(layout.textPad).toBeDefined();
    });

    it('composites a low-opacity fill against the paper', () => {
        expect(blendHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    });

    it('clamps a stored zero opacity before compositing the solid plate', () => {
        const subject = marker('CI');
        subject.fill = { color: '#000000', opacity: 0 };
        const colors = markerColors(createDefaultModel(), classic, subject, false);
        // The stored `0` is held at the shared floor, so the body keeps some ground instead of
        // dissolving into the paper.
        expect(colors.ground).toBe(blendHex('#000000', classic.canvas.light.markerGround, 0.05));
        expect(colors.ground).not.toBe(classic.canvas.light.markerGround);
    });

    it('falls back to ink when the region colour would disappear on the plate', () => {
        const subject = marker('CI', { x: 1, y: 5 });
        // A default plate paints the region colour as its body, so the region ring is 1:1 against it
        // and the guard always falls back to the ink; this variant makes that ramp explicit.
        const washed = {
            ...classic,
            regions: { ...classic.regions, light: ['#ffffff'], dark: ['#000000'] },
        };
        const colors = markerColors(createDefaultModel(), washed, subject, false);
        expect(colors.accent).toBe(classic.canvas.light.markerInk);
        expect(contrastRatio(colors.accent, colors.textGround)).toBeGreaterThanOrEqual(3);
    });
});

describe('markerHit', () => {
    it('separates the body from the border and the arrowhead', () => {
        const subject = marker('CI');
        subject.target = { x: 10, y: 2 };
        const layout = measure(subject);
        const center = {
            x: layout.box.x + layout.box.width / 2,
            y: layout.box.y + layout.box.height / 2,
        };
        expect(markerHit(layout, center)).toBe('body');
        expect(markerHit(layout, { x: layout.box.x + 1, y: center.y })).toBe('leader');
        expect(markerHit(layout, layout.leader?.to ?? { x: 0, y: 0 })).toBe('leader');
        expect(markerHit(layout, { x: -100, y: -100 })).toBeUndefined();
    });

    it('pulls a leader from the painted outer half of the border', () => {
        const subject = marker('CI');
        subject.target = { x: 10, y: 2 };
        const layout = measure(subject);
        const center = {
            x: layout.box.x + layout.box.width / 2,
            y: layout.box.y + layout.box.height / 2,
        };
        // `box.x - 1` is inside the 3 px stroke's outer half, outside the plate path.
        expect(layout.borderWidth).toBe(classic.stroke.markerRing);
        expect(markerHit(layout, { x: layout.box.x - 1, y: center.y })).toBe('leader');
        // The band ends where the painted stroke ends, not a pixel sooner or later.
        const paintedEdge = layout.box.x - layout.borderWidth / 2;
        expect(markerHit(layout, { x: paintedEdge + 0.1, y: center.y })).toBe('leader');
        expect(markerHit(layout, { x: paintedEdge - 0.1, y: center.y })).toBeUndefined();
    });

    it('clips the painted band at the rounded corner', () => {
        const layout = measure(marker('CI'));
        // Inside the painted bounds but past the painted corner arc: the diagonal of the corner
        // square is farther out than `rx + borderWidth / 2`.
        expect(markerHit(layout, { x: layout.box.x - 1, y: layout.box.y - 1 })).toBeUndefined();
    });

    it('reports the arrow control only on a selected marker', () => {
        const layout = measure(marker('CI'));
        const button = layout.arrowButton;
        if (button === undefined) {
            throw new Error('the layout has no arrow button');
        }
        const center = { x: button.x, y: button.y };
        expect(markerHit(layout, center, true)).toBe('arrow-arm');
        expect(markerHit(layout, center, false)).not.toBe('arrow-arm');

        const plateCenter = {
            x: layout.box.x + layout.box.width / 2,
            y: layout.box.y + layout.box.height / 2,
        };
        expect(markerHit(layout, plateCenter, true)).toBe('body');
        expect(markerHit(layout, plateCenter, false)).toBe('body');
        expect(markerHit(layout, { x: layout.box.x + 1, y: plateCenter.y }, true)).toBe('leader');
    });

    it('reports each arrow affordance only on a selected marker', () => {
        const subject = marker('CI');
        subject.target = { x: 60, y: 1 };
        const layout = measure(subject);
        const { arrowButton: button, leader } = layout;
        if (button === undefined || leader === undefined) {
            throw new Error('the layout has no arrow affordance');
        }

        expect(arrowAffordanceAt(layout, { x: button.x, y: button.y }, true)).toBe('arrow-arm');
        expect(arrowAffordanceAt(layout, leader.to, true)).toBe('leader-grip');

        // Just outside each disc is neither affordance.
        expect(
            arrowAffordanceAt(layout, { x: button.x + button.radius + 1, y: button.y }, true)
        ).toBeUndefined();
        expect(
            arrowAffordanceAt(
                layout,
                { x: leader.to.x, y: leader.to.y + MARKER_GRIP_RADIUS + 1 },
                true
            )
        ).toBeUndefined();

        // An unselected marker draws neither affordance, so neither answers.
        expect(arrowAffordanceAt(layout, { x: button.x, y: button.y }, false)).toBeUndefined();
        expect(arrowAffordanceAt(layout, leader.to, false)).toBeUndefined();
    });
});

describe('arrowButtonOf', () => {
    it('sits just right of the plate and inside the sheet', () => {
        const layout = measure(marker('CI', { x: 20, y: 5 }));
        const button = arrowButtonOf(layout.box, BOUNDS);
        expect(button.radius).toBe(MARKER_ARROW_BUTTON_RADIUS);
        expect(button.x).toBe(
            layout.box.x + layout.box.width + MARKER_ARROW_BUTTON_GAP + MARKER_ARROW_BUTTON_RADIUS
        );
        expect(button.y).toBe(layout.box.y + layout.box.height / 2);
        expect(button.x - button.radius).toBeGreaterThanOrEqual(2);
        expect(button.x + button.radius).toBeLessThanOrEqual(BOUNDS.width - 2);
    });

    it('mirrors to the left of a plate clamped at the right edge', () => {
        const box = { x: BOUNDS.width - 60, y: 100, width: 56, height: 40, rx: 6 };
        const button = arrowButtonOf(box, BOUNDS);
        expect(button.x).toBeLessThan(box.x);
        expect(button.x - button.radius).toBeGreaterThanOrEqual(2);
        expect(button.x + button.radius).toBeLessThanOrEqual(BOUNDS.width - 2);
    });

    it('clamps inside the sheet when the plate spans both edges', () => {
        const box = { x: 4, y: 100, width: BOUNDS.width - 8, height: 40, rx: 6 };
        const button = arrowButtonOf(box, BOUNDS);
        expect(button.x - button.radius).toBeGreaterThanOrEqual(2);
        expect(button.x + button.radius).toBeLessThanOrEqual(BOUNDS.width - 2);
    });
});

describe('clampMarkerAt', () => {
    it('moves a marker at the far right back inside the sheet', () => {
        const subject = marker('a'.repeat(30));
        const clamped = clampMarkerAt({ x: 100, y: 5 }, subject, {
            model: createDefaultModel(),
            style: classic,
            isDark: false,
            plot: PLOT,
            bounds: BOUNDS,
            index: 0,
        });
        expect(clamped.x).toBeLessThan(100);
    });

    it('keeps a short marker past the plot while its plate still fits the sheet', () => {
        // A plate may sit over the margin, so the sheet (`clampBox`) is the only bound: a point just
        // past `AXIS_X.max` stays there instead of being pulled back onto the plot's edge.
        const clamped = clampMarkerAt({ x: 103, y: 5 }, marker('CI'), {
            model: createDefaultModel(),
            style: classic,
            isDark: false,
            plot: PLOT,
            bounds: BOUNDS,
            index: 0,
        });
        expect(clamped.x).toBeGreaterThan(100);
    });
});
