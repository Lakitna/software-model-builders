/**
 * The legend swatch's colour picker.
 *
 * A swatch IS the curve's colour control: a transparent native `<input type="color">` is laid over
 * the swatch and clicked, so the OS popup anchors where the user is looking.
 *
 * Moved verbatim out of `editor.ts` — the only change is that the editor's closed-over state
 * (`svg`, `geom`, `model()`, `updateCurveColor`, the host callbacks) arrives through
 * `SwatchPickerOptions`.
 */

import type { GraphModel } from '../model';
import type { GraphGeom } from '../render';
import { effectiveCurveSwatchColor } from '../render';
import { itemAt } from './utility';

/**
Swallow the gesture that opened the picker (and any later canvas click) so the canvas handler never
fights the native popup; clicking elsewhere closes the picker via blur.
*/
function canvasGuard(event: PointerEvent): void {
    event.stopPropagation();
}

export interface SwatchPickerOptions {
    readonly canvas: HTMLElement;
    svg(): SVGSVGElement | undefined;
    geometry(): GraphGeom | undefined;
    model(): GraphModel;
    /**
    Repaint one curve's swatch and band after a live colour pick.
    */
    updateCurveColor(index: number): void;
    onCommit(): void;
    onLive(): void;
}

export interface SwatchPicker {
    open(index: number): void;
    hasActive(): boolean;
}

export function createSwatchPicker(options: SwatchPickerOptions): SwatchPicker {
    /**
    Open picker, if any, so a second click can close it (programmatic clicks don't toggle).
    */
    let activePicker: { input: HTMLInputElement; index: number } | undefined;

    /**
     * The legend swatch is the curve's color control. A transparent native `<input type="color">`
     * is laid over the swatch — sized generously so the OS popup anchors on the swatch itself —
     * and clicked. Live picks repaint the swatch/curve; closing commits once. Clicking the same
     * swatch again closes the stuck-open picker instead of dead-ending.
     */
    function open(index: number): void {
        const svg = options.svg();
        const geom = options.geometry();
        const swatch = svg?.querySelector(`rect[data-swatch-index="${CSS.escape(String(index))}"]`);
        if (geom === undefined || !(swatch instanceof SVGRectElement)) {
            return;
        }
        const curve = itemAt(options.model().curves, index);
        if (curve === undefined) {
            return;
        }

        // Opening any swatch closes a previously stuck-open picker (programmatic clicks don't
        // toggle); clicking the *same* swatch again just closes it rather than reopening.
        if (activePicker !== undefined) {
            const isSameSwatch = activePicker.index === index;
            const stale = activePicker.input;
            activePicker = undefined;
            stale.remove();
            if (isSameSwatch) {
                return;
            }
        }

        const canvasRect = options.canvas.getBoundingClientRect();
        const box = swatch.getBoundingClientRect();
        // Scale between the SVG's user units and its rendered size (the canvas can scroll/zoom).
        const scale = box.width / geom.style.layout.legendSwatch;
        const overlaySize = Math.max(48, 30 * scale);
        const input = document.createElement('input');
        input.type = 'color';
        input.className = 'inline-color';
        // Seed from the color the swatch actually SHOWS: palette styles override the stored
        // curve color, and picking should start from what the user sees, not from stale data.
        const seed =
            curve.colorCustom === true
                ? curve.color
                : effectiveCurveSwatchColor(geom.style, curve, index, geom.isDark);
        input.value = /^#[0-9a-f]{6}$/iu.test(seed) ? seed : '#000000';
        input.style.position = 'absolute';
        input.style.left = `${String(Math.max(0, box.left - canvasRect.left + options.canvas.scrollLeft - (overlaySize - box.width) / 2))}px`;
        input.style.top = `${String(Math.max(0, box.top - canvasRect.top + options.canvas.scrollTop - (overlaySize - box.height) / 2))}px`;
        input.style.width = `${String(overlaySize)}px`;
        input.style.height = `${String(overlaySize)}px`;
        options.canvas.append(input);

        let isDone = false;
        const finish = (): void => {
            if (isDone) {
                return;
            }
            isDone = true;
            options.canvas.removeEventListener('pointerdown', canvasGuard);
            if (activePicker?.input === input) {
                activePicker = undefined;
            }
            input.remove();
        };
        const commit = (): void => {
            if (isDone) {
                return;
            }
            finish();
            options.onCommit();
        };
        input.addEventListener('input', () => {
            curve.color = input.value;
            curve.colorCustom = true;
            options.updateCurveColor(index);
            swatch.setAttribute('fill', input.value);
            options.onLive();
        });
        input.addEventListener('change', commit);
        input.addEventListener('blur', commit);
        options.canvas.addEventListener('pointerdown', canvasGuard);
        activePicker = { input, index };
        input.click();
    }

    return {
        open,
        hasActive: () => activePicker !== undefined,
    };
}
