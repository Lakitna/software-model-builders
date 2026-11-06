/**
REQ-app-tam-05 — style ids are public API: they live in share links and stored preferences, so the
shipped list is pinned literally and an unknown id falls back to the default.
REQ-app-tam-12 — every style carries a region ramp that can serve a model with more mindsets than
colours, and passes the shared contrast check.
*/
import { describe, expect, it } from 'vitest';

import { DEFAULT_STYLE_ID, STYLES, getStyle, isValidStyleId, regionColor } from '../../src/styles';
import { validateAllStyles } from '../../src/styles/validate';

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
        expect(getStyle(undefined).id).toBe(DEFAULT_STYLE_ID);
        expect(isValidStyleId('nope')).toBe(false);
        expect(isValidStyleId(undefined)).toBe(false);
        expect(isValidStyleId('toon')).toBe(true);
    });

    it('gives every style a ramp of at least five colours in both themes', () => {
        for (const style of STYLES) {
            expect(style.regions.light.length).toBeGreaterThanOrEqual(5);
            expect(style.regions.dark.length).toBeGreaterThanOrEqual(5);
        }
    });

    it('cycles the ramp, so a sixth mindset still gets a colour', () => {
        for (const style of STYLES) {
            expect(regionColor(style, 5, false)).toBe(style.regions.light[0]);
            expect(regionColor(style, 6, true)).toBe(style.regions.dark[1]);
        }
    });

    it('passes the shared contrast check in both themes', () => {
        expect(validateAllStyles()).toEqual([]);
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
