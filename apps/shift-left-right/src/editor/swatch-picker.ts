/**
 * The legend swatch's colour picker.
 *
 * A swatch IS the curve's colour control: clicking it opens the app's picker (`@repo/ui`), anchored
 * on the swatch so the popover appears where the user is looking. Opening any swatch closes the one
 * before it, and clicking the same swatch again closes rather than reopening (a programmatic open
 * cannot toggle).
 *
 * This used to lay a transparent native `<input type="color">` over the swatch and click it, which
 * meant a canvas `pointerdown` guard and scroll-offset arithmetic. Both are gone: the popover lives
 * outside the canvas, so it needs neither.
 */

import { MAX_OPACITY, MIN_OPACITY, type PresetSwatch, shapeOpacity } from '@repo/styles';
import { type ColorPicker, createColorPicker } from '@repo/ui';

import { DEFAULT_OPACITY, type GraphModel, clampOpacity } from '../model';
import type { GraphGeom } from '../render';
import { effectiveCurveSwatchColor } from '../render';
import { itemAt } from './utility';

export interface SwatchPickerOptions {
    svg(): SVGSVGElement | undefined;
    geometry(): GraphGeom | undefined;
    model(): GraphModel;
    /**
    The active style's preset colours, re-read on every open (the style can change).
    */
    presets(): readonly PresetSwatch[];
    /**
    Repaint one curve's swatch and band after a live colour pick.
    */
    updateCurveColor(index: number): void;
    onCommit(): void;
    onLive(): void;
}

export interface SwatchPicker {
    open(index: number): void;
}

/**
 * The colour a swatch actually shows: palette styles override the stored curve colour, and picking
 * should start from what the user sees, not from stale data.
 */
function seedColor(geom: GraphGeom, curve: GraphModel['curves'][number], index: number): string {
    return curve.colorCustom === true
        ? curve.color
        : effectiveCurveSwatchColor(geom.style, curve, index, geom.isDark);
}

export function createSwatchPicker(options: SwatchPickerOptions): SwatchPicker {
    let activeIndex: number | undefined;
    let anchor: { left: number; top: number; bottom: number } | undefined;

    const picker: ColorPicker = createColorPicker({
        ariaLabel: 'Curve colour',
        value: '#000000',
        anchor: () => anchor,
        alpha: {
            min: MIN_OPACITY,
            max: MAX_OPACITY,
            read: () => {
                const curve =
                    activeIndex === undefined
                        ? undefined
                        : itemAt(options.model().curves, activeIndex);
                return curve === undefined ? DEFAULT_OPACITY : shapeOpacity(curve, DEFAULT_OPACITY);
            },
        },
        presets: options.presets(),
        isEditableTarget: (target) =>
            target instanceof Element && target.closest('[data-edit-field]') !== null,
        onInput: (hex, alpha) => {
            if (activeIndex === undefined) {
                return;
            }
            const curve = itemAt(options.model().curves, activeIndex);
            if (curve === undefined) {
                return;
            }
            if (alpha !== undefined) {
                curve.opacity = clampOpacity(alpha);
            }
            curve.color = hex;
            // A hand-picked colour is data now: it beats style defaults AND overrides.
            curve.colorCustom = true;
            delete curve.fillPattern;
            delete curve.gradientColors;
            options.updateCurveColor(activeIndex);
            options.onLive();
        },
        onChange: () => {
            activeIndex = undefined;
            options.onCommit();
        },
    });

    function open(index: number): void {
        const svg = options.svg();
        const geom = options.geometry();
        const swatch = svg?.querySelector(`rect[data-swatch-index="${CSS.escape(String(index))}"]`);
        const curve = itemAt(options.model().curves, index);

        // Clicking the same swatch again closes rather than reopening.
        if (activeIndex === index && picker.isOpen()) {
            picker.close();
            activeIndex = undefined;
            return;
        }
        if (curve === undefined || geom === undefined || !(swatch instanceof SVGRectElement)) {
            return;
        }
        // A second swatch replaces the first: the model already holds whatever was picked live.
        picker.close();
        activeIndex = index;
        const box = swatch.getBoundingClientRect();
        anchor = { left: box.left, top: box.top, bottom: box.bottom };
        picker.setPresets(options.presets());
        picker.setValue(seedColor(geom, curve, index), shapeOpacity(curve, DEFAULT_OPACITY));
        picker.open();
    }

    return { open };
}
