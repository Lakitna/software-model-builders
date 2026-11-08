/**
 * REQ-pkg-styles-09 — one canvas vocabulary, with role accessors so shared code never assumes a
 * painter's token name.
 *
 * The pyramid calls the line between two fields `separator`; the mindsets builder calls the line
 * between two regions `regionBorder`. Both are the same role. These objects are minimal but complete
 * so a missing shared token fails to compile here before it fails in an app.
 */
import { describe, expect, it } from 'vitest';

import {
    groundOf,
    inkOf,
    secondaryTextOf,
    separatorOf,
    type MindsetsCanvasTokens,
    type PageCanvasTokens,
    type PlotCanvasTokens,
} from '../../src/index';

const BASE = {
    background: '#ffffff',
    title: '#000000',
    ink: '#111111',
    chip: '#eeeeee',
    chipStroke: '#cccccc',
    chipText: '#222222',
    hint: '#999999',
} as const;

const page: PageCanvasTokens = { ...BASE, separator: '#dddddd', notes: '#444444' };

const plot: PlotCanvasTokens = {
    ...BASE,
    axis: '#000000',
    grid: '#eeeeee',
    phaseTick: '#aaaaaa',
    phaseLabel: '#000000',
    eventLine: '#000000',
    eventLabel: '#000000',
    tickLabel: '#000000',
    axisTitle: '#000000',
    curveLabel: '#000000',
    curveLabelHalo: '#ffffff',
    legendText: '#000000',
    legendMuted: '#555555',
    legendSwatchStroke: '#000000',
};

const mindsets: MindsetsCanvasTokens = {
    ...BASE,
    descriptor: '#333333',
    axis: '#000000',
    grid: '#eeeeee',
    tickLabel: '#000000',
    axisTitle: '#000000',
    regionLabel: '#000000',
    regionBorder: '#bbbbbb',
    markerInk: '#000000',
    markerGround: '#ffffff',
    markerText: '#000000',
    avoid: '#ff0000',
};

describe('REQ-pkg-styles-09 canvas roles', () => {
    it('reads the ground and ink every painter shares', () => {
        expect(groundOf(page)).toBe('#ffffff');
        expect(inkOf(plot)).toBe('#111111');
        expect(inkOf(mindsets)).toBe('#111111');
    });

    it('maps each painter’s separator token onto the shared role', () => {
        expect(separatorOf(page)).toBe('#dddddd');
        expect(separatorOf(mindsets)).toBe('#bbbbbb');
    });

    it('maps each painter’s secondary text token onto the shared role', () => {
        expect(secondaryTextOf(page)).toBe('#444444');
        expect(secondaryTextOf(plot)).toBe('#555555');
        expect(secondaryTextOf(mindsets)).toBe('#333333');
    });
});
