/**
 * Contract tests for the picker's colour model — the half of the colour picker that is pure maths and
 * therefore testable in node. The DOM half (popover, tabs, chips, drags) is proven by the apps'
 * Playwright suites, which is why `@repo/ui` has no DOM test environment.
 */
import { describe, expect, it } from 'vitest';

import { HUE_TRACK, thumbFor, trackStrings } from '../../src/color-picker/channels';
import {
    applyHslPatch,
    applyRgbPatch,
    applySquareFraction,
    didLoadColour,
    hexOf,
    readStoredTab,
    setAlpha,
    textOf,
} from '../../src/color-picker/model';

function colour(overrides: Partial<Parameters<typeof hexOf>[0]> = {}) {
    return { hue: 0, saturation: 0, value: 0, alpha: 1, ...overrides };
}

describe('RISK-pkg-ui-10 didLoadColour', () => {
    it('reads any CSS colour the parser accepts', () => {
        const model = colour();

        expect(didLoadColour(model, '#ff0000', undefined)).toBe(true);
        expect(hexOf(model)).toBe('#ff0000');
        expect(didLoadColour(model, 'rgb(0 0 255)', undefined)).toBe(true);
        expect(hexOf(model)).toBe('#0000ff');
        expect(didLoadColour(model, 'hsl(120 100% 50%)', undefined)).toBe(true);
        expect(hexOf(model)).toBe('#00ff00');
    });

    it('reports text that is not a colour instead of silently keeping the old one', () => {
        const model = colour({ hue: 200, saturation: 0.5, value: 0.5 });

        expect(didLoadColour(model, 'not a colour', undefined)).toBe(false);
        expect(model.hue).toBe(200);
    });

    it('keeps the previous hue through a grey, so the square does not snap to red', () => {
        const model = colour();

        didLoadColour(model, 'hsl(210 100% 50%)', undefined);
        const { hue } = model;
        expect(hue).toBeCloseTo(210, 0);
        didLoadColour(model, '#808080', undefined);
        expect(model.hue).toBe(hue);
        expect(model.saturation).toBe(0);
    });

    it('takes the alpha it is given and clamps it', () => {
        const model = colour();

        didLoadColour(model, '#000000', 0.25);
        expect(model.alpha).toBe(0.25);
        didLoadColour(model, '#000000', 4);
        expect(model.alpha).toBe(1);
    });
});

describe('RISK-pkg-ui-10 channel patches', () => {
    it('moves one RGB channel and leaves the others alone', () => {
        const model = colour();
        didLoadColour(model, '#112233', undefined);

        applyRgbPatch(model, { g: 255 });

        expect(hexOf(model)).toBe('#11ff33');
    });

    it('moves one HSL channel', () => {
        const model = colour();
        didLoadColour(model, '#ff0000', undefined);

        applyHslPatch(model, { l: 0.5 });

        // Red at 50% lightness is the same red; lightness only moves with saturation.
        expect(hexOf(model)).toBe('#ff0000');
        applyHslPatch(model, { l: 0.25 });
        expect(hexOf(model)).toBe('#800000');
    });

    it('reads the square as saturation and brightness, clamped to the box', () => {
        const model = colour();

        applySquareFraction(model, 0.5, 0.25);
        expect(model.saturation).toBe(0.5);
        expect(model.value).toBe(0.75);
        applySquareFraction(model, 2, -1);
        expect(model.saturation).toBe(1);
        expect(model.value).toBe(1);
    });

    it('sets alpha without touching the colour', () => {
        const model = colour();
        didLoadColour(model, '#123456', undefined);

        setAlpha(model, 0.4);

        expect(model.alpha).toBe(0.4);
        expect(hexOf(model)).toBe('#123456');
    });
});

describe('RISK-pkg-ui-10 textOf', () => {
    it('writes rgb() for the HSV and RGB tabs, hsl() for HSL', () => {
        const model = colour();
        didLoadColour(model, 'rgb(10 20 30)', 0.5);

        expect(textOf(model, 'hsv')).toMatch(/^rgba?\(/u);
        expect(textOf(model, 'rgb')).toMatch(/^rgba?\(/u);
        expect(textOf(model, 'hsl')).toMatch(/^hsla?\(/u);
    });
});

describe('RISK-pkg-ui-10 trackStrings', () => {
    it('holds the other channels still in every track', () => {
        const model = colour();
        didLoadColour(model, 'hsl(32 100% 50%)', undefined);
        const tracks = trackStrings(model);

        // Saturation and lightness tracks are built from the CURRENT hue, which is what makes a row
        // answer "what happens if I move this?" before it is moved.
        expect(tracks.saturation).toContain('32deg');
        expect(tracks.lightness).toContain('32deg');
        // The hue track never changes: every position on it is a pure hue anyway.
        expect(tracks.hue).toBe(HUE_TRACK);
        expect(tracks.red).toContain('rgb(0');
        expect(tracks.alpha).toContain('/ 0)');
    });

    it('fills the thumb with the colour the shape has, except on the hue row', () => {
        const model = colour();
        didLoadColour(model, '#336699', undefined);

        expect(thumbFor('hue', model)).toContain('deg 100% 50%');
        expect(thumbFor('red', model)).toBe('#336699');
    });
});

describe('RISK-pkg-ui-10 readStoredTab', () => {
    it('falls back to HSV when storage is unavailable', () => {
        // The node test environment has no `localStorage`: the picker must still work.
        expect(readStoredTab()).toBe('hsv');
    });
});
