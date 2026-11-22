/**
 * The picker's render pass: read the colour model and the fill data, write every element that shows
 * them.
 *
 * It is a module rather than five closures because painting has rules of its own — a field that has
 * focus is never rewritten under the cursor, a gradient stop is edited in place so the chip row and
 * the preview follow the editor, and every track holds the other channels still so it answers "what
 * happens if I move this?".
 *
 * Boundaries: no listeners and no state transitions. It reads `colour` and `tab` at paint time and
 * reaches the panel and the bridge through late-bound handles, so it cannot drift from the
 * assembly that owns them.
 */

import { syncRow, thumbFor, trackStrings } from './channels';
import type { PickerDom } from './dom';
import type { FillBridge } from './fill-bridge';
import type { FillPanel, FillPanelState } from './fills-panel';
import {
    type ColorModel,
    type ColorModelTab,
    applyHslPatch,
    applyRgbPatch,
    clampTo,
    hexOf,
    hslOf,
    rgbOf,
    textOf,
} from './model';

/**
What the painter needs from the picker that owns it.
*/
export interface PainterDependencies {
    /**
    The live colour state; the painter reads it, never replaces it.
    */
    readonly colour: ColorModel;
    /**
    Read at paint time, not captured: switching tabs rewrites the code field.
    */
    readonly tab: () => ColorModelTab;
    /**
    The fill panel's own state — the active stop and the stops it is showing.
    */
    readonly fillState: FillPanelState;
    /**
    Late-bound: the panel and the bridge are built from callbacks that repaint.
    */
    readonly fillPanel: () => FillPanel;
    readonly fillBridge: () => FillBridge;
    /**
    The live-edit cadence, late-bound to the assembly that owns it.
    */
    readonly afterEdit: () => void;
    readonly dom: PickerDom;
    readonly ariaLabel: string;
}

export interface Painter {
    currentHex(): string;
    editedRgb(patch: Parameters<typeof applyRgbPatch>[1]): void;
    editedHsl(patch: Parameters<typeof applyHslPatch>[1]): void;
    paint(): void;
}

export function createPainter(dependencies: PainterDependencies): Painter {
    const { colour, fillState, dom } = dependencies;
    const {
        trigger,
        triggerSwatch,
        popover,
        square,
        squareThumb,
        codeField,
        hexField,
        hueRow,
        redRow,
        greenRow,
        blueRow,
        saturationRow,
        lightnessRow,
        alphaRow,
    } = dom;

    function currentHex(): string {
        return hexOf(colour);
    }

    function editedRgb(patch: Parameters<typeof applyRgbPatch>[1]): void {
        applyRgbPatch(colour, patch);
        dependencies.afterEdit();
    }

    function editedHsl(patch: Parameters<typeof applyHslPatch>[1]): void {
        applyHslPatch(colour, patch);
        dependencies.afterEdit();
    }

    function isGradientValue(): boolean {
        return dependencies.fillBridge().isGradient();
    }

    function paint(): void {
        const fillPanel = dependencies.fillPanel();
        const fillBridge = dependencies.fillBridge();
        const rgba = rgbOf(colour);
        const hsla = hslOf(colour);
        const hex = currentHex();
        const tracks = trackStrings(colour);

        // Trigger and preview show the colour at its real alpha, so translucency is visible here
        // before it reaches the canvas. The trigger carries the fill itself (mask or ramp) through
        // the same variables the preview uses; only its base colour is the opaque hex, because the
        // element's own opacity already holds the alpha.
        triggerSwatch.style.opacity = String(clampTo(colour.alpha, 0.05, 1));
        // The tooltip is the accessible name, nothing more: the fill itself is already on the button.
        trigger.title = trigger.getAttribute('aria-label') ?? dependencies.ariaLabel;
        // A gradient stop is edited in place: the chip row and the preview follow the editor, so the
        // toolbar needs only the one swatch and nothing has to re-render to keep up.
        if (isGradientValue()) {
            fillState.stopColours = fillState.stopColours.map((stop, index) =>
                index === fillState.activeStop ? hex : stop
            );
            fillPanel.syncStops();
        }
        fillBridge.show(
            `rgb(${String(rgba.r)} ${String(rgba.g)} ${String(rgba.b)} / ${String(Math.round(colour.alpha * 100) / 100)})`,
            hex
        );
        // Hatch chips are drawn in `currentColor`, so they follow a live tint change.
        for (const chip of popover.querySelectorAll<HTMLElement>(
            '.color-fill-chip[data-pattern]'
        )) {
            chip.style.color = hex;
        }

        square.style.setProperty('--picker-hue', `${String(Math.round(colour.hue))}deg`);
        squareThumb.style.left = `${String(colour.saturation * 100)}%`;
        squareThumb.style.top = `${String((1 - colour.value) * 100)}%`;

        // Every track holds the OTHER channels still, so it answers "what happens if I move this?"
        // and recolours itself the moment one of those other channels changes.
        syncRow(hueRow, colour.hue, tracks.hue, thumbFor('hue', colour));
        syncRow(saturationRow, hsla.s * 100, tracks.saturation, hex);
        syncRow(lightnessRow, hsla.l * 100, tracks.lightness, hex);
        syncRow(redRow, rgba.r, tracks.red, hex);
        syncRow(greenRow, rgba.g, tracks.green, hex);
        syncRow(blueRow, rgba.b, tracks.blue, hex);
        syncRow(alphaRow, colour.alpha * 100, tracks.alpha, hex);
        // The hatch row and the angle row are not colour channels: they follow the chips.
        fillPanel.syncRows();

        // The two text forms always describe the same colour; neither is rewritten under the cursor
        // of the field being typed in.
        if (document.activeElement !== codeField) {
            codeField.value = textOf(colour, dependencies.tab());
        }
        if (document.activeElement !== hexField) {
            hexField.value = hex;
        }
    }

    return { currentHex, editedRgb, editedHsl, paint };
}
