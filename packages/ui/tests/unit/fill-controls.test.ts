/**
 * The Gradient tab's Add/Remove stop rules (`RISK-pkg-ui-11`): every press edits the ramp the row
 * shows, so the stored `gradientColors` stays within the 2–8 stop contract and the row, the canvas
 * and the model never disagree.
 *
 * Style-default shapes are the regression: a `?? []` seed stored `["#000000"]` on the first Add (a
 * silent no-op on screen) and `[]` on Remove, both outside the contract. A stored list under
 * `MIN_GRADIENT_STOPS` is ignored by `gradientForShape`, so the row is showing the style's ramp and
 * that is what the seed must be.
 *
 * `insertGradientStop` inserts after the selected stop, and `applyGradientAction` in `fill-stops.ts`
 * advances the selection to the new stop afterwards; the remove case repeats that pointer move so
 * "back to the stopped ramp" means removing the stop Add just added.
 */
import {
    MAX_GRADIENT_STOPS,
    MIN_GRADIENT_STOPS,
    type MutableShapeFill,
    RECIPES,
    type StyleFills,
} from '@repo/styles';
import { describe, expect, it, vi } from 'vitest';

import { type ShapeFillHost, createShapeFillControls } from '../../src/fill-controls';

const UNICORN: StyleFills = RECIPES.unicorn.fills;
const UNICORN_FIRST = ['#ff9a9e', '#fad0c4', '#fbc2eb'];
const UNICORN_SECOND = ['#a18cd1', '#fbc2eb', '#f6d5f7'];

function hostFor(shape: MutableShapeFill, index = 0): ShapeFillHost<MutableShapeFill> {
    return {
        shape: () => shape,
        fills: () => UNICORN,
        index: () => index,
        ink: () => '#000000',
        repaint: vi.fn<() => void>(),
        onLive: vi.fn<() => void>(),
        defaultOpacity: 1,
        opacityBounds: { min: 0.05, max: 1 },
        solidLabel: 'Layer colour',
        patch: {
            opacity: vi.fn<() => void>(),
            stop: vi.fn<() => void>(),
            hatch: vi.fn<() => void>(),
            solid: vi.fn<() => void>(),
        },
    };
}

function controlsFor(shape: MutableShapeFill, index = 0) {
    const controls = createShapeFillControls(hostFor(shape, index));
    const fills = controls.fills();
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    if (fills?.gradient === undefined) {
        throw new TypeError('the unicorn fill has no gradient');
    }
    return { controls, fills };
}

function addStop(shape: MutableShapeFill, index = 0): void {
    const { fills } = controlsFor(shape, index);
    if (fills.gradient !== undefined) {
        fills.gradient.addStop();
    }
}

/**
 * Add with the last stop selected — the state in which the new stop is the row's fourth, leaving
 * the three it showed in place.
 */
function addStopAtEnd(shape: MutableShapeFill): void {
    const { fills } = controlsFor(shape);
    fills.selectStop(fills.chips.gradientStops.length - 1);
    if (fills.gradient !== undefined) {
        fills.gradient.addStop();
    }
}

describe('RISK-pkg-ui-11 fill stop edits', () => {
    it('adds a stop to the ramp the row shows for a style-default shape', () => {
        const shape: MutableShapeFill = { color: '#3366cc' };
        addStopAtEnd(shape);
        const { controls } = controlsFor(shape);

        expect(shape.gradientColors).toHaveLength(UNICORN_FIRST.length + 1);
        expect(
            shape.gradientColors === undefined
                ? undefined
                : shape.gradientColors.slice(0, UNICORN_FIRST.length)
        ).toEqual(UNICORN_FIRST);
        const currentFills = controls.fills();
        expect(
            currentFills === undefined ? undefined : currentFills.chips.gradientStops
        ).toHaveLength(UNICORN_FIRST.length + 1);
    });

    it('removes a stop back to the ramp the shape showed', () => {
        const shape: MutableShapeFill = { color: '#3366cc' };
        addStopAtEnd(shape);
        expect(shape.gradientColors).toHaveLength(4);

        // `applyGradientAction` points the editor at the stop Add just inserted before Remove runs.
        const { fills } = controlsFor(shape);
        fills.selectStop(fills.chips.gradientStops.length - 1);
        if (fills.gradient !== undefined) {
            fills.gradient.removeStop();
        }

        expect(shape.gradientColors).toEqual(UNICORN_FIRST);
    });

    it('never stores a placeholder black or a list outside the stop bounds when added twice', () => {
        const shape: MutableShapeFill = { color: '#3366cc' };

        addStop(shape);
        addStop(shape);

        expect(shape.gradientColors).not.toContain('#000000');
        expect(
            shape.gradientColors === undefined ? undefined : shape.gradientColors.length
        ).toBeGreaterThanOrEqual(2);
        expect(
            shape.gradientColors === undefined ? undefined : shape.gradientColors.length
        ).toBeLessThanOrEqual(MAX_GRADIENT_STOPS);
    });

    it('edits a shape that already carries its own stops, leaving the others in place', () => {
        const own = ['#112233', '#445566', '#778899'];

        const added: MutableShapeFill = { color: '#3366cc', gradientColors: [...own] };
        addStop(added);
        expect(added.gradientColors).toHaveLength(own.length + 1);
        expect(added.gradientColors === undefined ? undefined : added.gradientColors.at(0)).toBe(
            own[0]
        );
        expect(added.gradientColors === undefined ? undefined : added.gradientColors.at(-1)).toBe(
            own.at(-1)
        );

        const removed: MutableShapeFill = { color: '#3366cc', gradientColors: [...own] };
        const { fills } = controlsFor(removed);
        fills.selectStop(0);
        if (fills.gradient !== undefined) {
            fills.gradient.removeStop();
        }
        expect(removed.gradientColors).toEqual(own.slice(1));
    });

    it('seeds the shown ramp for a one-stop list left by the bug', () => {
        const shape: MutableShapeFill = { color: '#3366cc', gradientColors: ['#000000'] };

        addStop(shape);

        expect(shape.gradientColors).toHaveLength(UNICORN_FIRST.length + 1);
        expect(shape.gradientColors).toEqual(
            expect.arrayContaining([...UNICORN_FIRST, expect.any(String)])
        );
    });

    it('extends the ramp at the shape’s index, not the style’s first ramp', () => {
        const shape: MutableShapeFill = { color: '#3366cc' };

        addStop(shape, 1);

        expect(shape.gradientColors).toHaveLength(UNICORN_SECOND.length + 1);
        expect(shape.gradientColors).toEqual(
            expect.arrayContaining([...UNICORN_SECOND, expect.any(String)])
        );
    });
});

describe('RISK-pkg-ui-34 style-default remove', () => {
    it('removes a stop from the shown ramp without storing an out-of-bounds list', () => {
        const shape: MutableShapeFill = { color: '#3366cc' };
        const { fills } = controlsFor(shape);

        fills.selectStop(0);
        if (fills.gradient !== undefined) {
            fills.gradient.removeStop();
        }

        expect(
            shape.gradientColors === undefined ? undefined : shape.gradientColors.length
        ).toBeGreaterThanOrEqual(MIN_GRADIENT_STOPS);
        expect(
            shape.gradientColors === undefined ? undefined : shape.gradientColors.length
        ).toBeLessThanOrEqual(MAX_GRADIENT_STOPS);
        expect(shape.gradientColors).toEqual(UNICORN_FIRST.slice(1));
    });
});
