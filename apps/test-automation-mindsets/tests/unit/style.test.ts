/**
RISK-app-tam-43 — style ids are public API: they live in share links and stored preferences, so the
shipped list is pinned literally and an unknown id falls back to the default.
RISK-app-tam-44 — every style carries a region ramp that can serve a model with more mindsets than
colours, and passes the shared contrast check.
RISK-app-tam-20 — a grounded label seats its icon on the label's own ground; `plain-halo` has no
ground and keeps the icon on the plane.
RISK-app-tam-83 — the words on a region's chip reach 4.5:1 in both themes in every style.
RISK-app-tam-84 — the words on an avoid label's ground reach 4.5:1, and the unseated avoid glyph
reaches 3:1 on the plane.
RISK-app-tam-49 — a `chip` or `plate` label's edge reaches 3:1 against its own ground in both themes
in every style that uses that treatment.
*/
import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@repo/styles';

import { avoidTextColor, iconSeat } from '../../src/render/labels';
import {
    DEFAULT_STYLE_ID,
    STYLES,
    getStyle,
    isValidStyleId,
    regionColor,
    validateAllStyles,
} from '../../src/styles';

describe('style registry', () => {
    it('ships exactly these ids', () => {
        expect(STYLES.map((style) => style.id)).toEqual([
            'classic',
            'draftsman',
            'contrast',
            'toon',
            'de-stijl',
            'unicorn',
            'bartosz',
        ]);
        expect(DEFAULT_STYLE_ID).toBe('classic');
    });

    it('falls back to the default for an unknown or missing id', () => {
        expect(getStyle('nope').id).toBe(DEFAULT_STYLE_ID);
        const missingStyleId: string | undefined = undefined;
        expect(getStyle(missingStyleId).id).toBe(DEFAULT_STYLE_ID);
        expect(isValidStyleId('nope')).toBe(false);
        expect(isValidStyleId(missingStyleId)).toBe(false);
        expect(isValidStyleId('toon')).toBe(true);
    });

    it('gives every style a ramp of at least five colours in both themes', () => {
        for (const style of STYLES) {
            expect(style.regions.light.length).toBeGreaterThanOrEqual(5);
            expect(style.regions.dark.length).toBeGreaterThanOrEqual(5);
            // Past the ramp length the colour cycles, so a sixth mindset still gets one.
            expect(regionColor(style, 5, false)).toBe(style.regions.light[0]);
            expect(regionColor(style, 6, true)).toBe(style.regions.dark[1]);
        }
    });

    it('passes the shared contrast check in both themes', () => {
        expect(validateAllStyles()).toEqual([]);
    });

    it('keeps every region label legible on its chip, in both themes', () => {
        for (const style of STYLES) {
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                const ratio = contrastRatio(canvas.chipText, canvas.chip);
                expect(
                    ratio,
                    `${style.id} ${theme}: chipText ${canvas.chipText} on chip ${canvas.chip}`
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('RISK-app-tam-84 keeps every boxed avoid label legible on its ground, in both themes', () => {
        for (const style of STYLES.filter((entry) => entry.label.mode !== 'plain-halo')) {
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                const ink = avoidTextColor(style, canvas);
                const ratio = contrastRatio(ink, canvas.chip);
                expect(
                    ratio,
                    `${style.id} ${theme}: avoid words ${ink} on chip ${canvas.chip}`
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('RISK-app-tam-84 keeps every plain-halo avoid label legible on its halo, in both themes', () => {
        for (const style of STYLES.filter((entry) => entry.label.mode === 'plain-halo')) {
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                const ink = avoidTextColor(style, canvas);
                const ratio = contrastRatio(ink, canvas.chip);
                expect(
                    ratio,
                    `${style.id} ${theme}: avoid words ${ink} on halo ${canvas.chip}`
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('RISK-app-tam-20 seats every grounded icon on its label ground', () => {
        for (const style of STYLES) {
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                const seat = iconSeat(style, canvas);
                if (style.label.mode === 'plain-halo') {
                    expect(seat, `${style.id} ${theme}`).toBeUndefined();
                    continue;
                }
                expect(seat, `${style.id} ${theme}`).toEqual({
                    fill: canvas.chip,
                    stroke: style.label.mode === 'bubble' ? canvas.ink : canvas.chipStroke,
                });
            }
        }
    });

    it('RISK-app-tam-84 keeps the unseated avoid icon visible on the plane', () => {
        for (const style of STYLES) {
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                expect(
                    contrastRatio(canvas.avoid, canvas.background),
                    `${style.id} ${theme}: avoid ${canvas.avoid} on background ${canvas.background}`
                ).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('RISK-app-tam-49 keeps every boxed label edge visible on its plate, in both themes', () => {
        for (const style of STYLES) {
            if (style.label.mode !== 'chip' && style.label.mode !== 'plate') {
                continue;
            }
            for (const theme of ['light', 'dark'] as const) {
                const canvas = style.canvas[theme];
                const ratio = contrastRatio(canvas.chipStroke, canvas.chip);
                expect(
                    ratio,
                    `${style.id} ${theme}: chipStroke ${canvas.chipStroke} on chip ${canvas.chip}`
                ).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('never forces all-caps or wide tracking', () => {
        for (const style of STYLES) {
            const { roles } = style.typography;
            const all = [
                roles.title,
                roles.descriptor,
                roles.regionLabel,
                roles.axisTitle,
                roles.tickLabel,
                roles.markerLabel,
            ];
            for (const role of all) {
                expect(role.weight).toBeGreaterThanOrEqual(400);
            }
        }
    });
});
