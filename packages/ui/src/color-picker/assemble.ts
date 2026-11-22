/**
 * The colour picker's public contract, and the handle it hands back to the app.
 *
 * The option and handle shapes live beside the factory that returns one, because they *are* what the
 * picker is from the app's side: a trigger to append, an open/close pair, and three setters. Keeping
 * them out of the assembly keeps that file down to the wiring that actually runs.
 *
 * No behaviour lives here: every method delegates to the lifecycle or the render pass it is given.
 */

import type { PresetSwatch } from '@repo/styles';

import type { ColorPickerFills } from './fill-bridge';
import type { FillPanel } from './fills-panel';
import type { PopoverLifecycle } from './lifecycle';
import { type ColorModel, didLoadColour } from './model';
import type { Painter } from './paint';
import type { ColorPickerAnchor } from './placement';
import type { PresetRow } from './presets';

/**
The alpha channel's contract: where the shape's opacity lives, and the bounds it must stay inside.
Omitted entirely when the owner cannot carry alpha (a gradient stop) — the row then renders disabled
with the reason, rather than pretending to work.
*/
export interface ColorPickerAlpha {
    readonly min: number;
    readonly max: number;
    /**
    Read the live value at open time: the shape may have changed behind the picker (URL load, undo).
    */
    readonly read: () => number;
}

export interface ColorPickerOptions {
    /**
    Accessible name of the trigger, e.g. `Layer colour`.
    */
    readonly ariaLabel: string;
    /**
    Seed, `#rrggbb` (or anything `parseColorString` reads).
    */
    readonly value: string;
    readonly alpha?: ColorPickerAlpha;
    readonly presets: readonly PresetSwatch[];
    /**
    When supplied, the popover leads with `Colour` / `Pattern` / `Gradient` tabs. Without it the
    picker is colour-only.
    */
    readonly fills?: ColorPickerFills;
    /**
    Anchor the popover somewhere other than the trigger (the legend swatch). Read on every open.
    */
    readonly anchor?: () => ColorPickerAnchor | undefined;
    /**
    True when pressing this target will open one of the app's own editors (an inline text field).
    The picker then closes *without* committing: committing re-renders the canvas and would destroy
    the editor the press is opening. The app persists the colour with that editor's own commit.
    */
    readonly isEditableTarget?: (target: EventTarget | null) => boolean;
    /**
    Live edit, once per animation frame. `alpha` is `undefined` when this picker has no alpha row.
    */
    onInput(hex: string, alpha: number | undefined): void;
    /**
    One commit per interaction — an outside press, `Enter` in a field, or `Escape`. The app persists
    here. There is no Done button and no cancel: `Escape` applies the colour too, because people
    press it to dismiss the popover, not to throw the colour away (recents are the safety net).
    */
    onChange(): void;
}

export interface ColorPicker {
    /**
    The trigger button. The app appends it to its toolbar.
    */
    readonly element: HTMLButtonElement;
    setValue(hex: string, alpha?: number): void;
    setPresets(presets: readonly PresetSwatch[]): void;
    /**
    Refresh the fill tabs (the style or the selection changed behind an open popover), or clear them
    with `undefined` when nothing is selected.
    */
    setFills(fills: ColorPickerFills | undefined): void;
    /**
    Open it without a click on the trigger — the graph's legend swatch opens the picker itself.
    */
    open(): void;
    isOpen(): boolean;
    close(): void;
    /**
    Remove the popover and every listener. Required by callers that rebuild their controls (the
    pyramid does, on every render), otherwise hidden popovers pile up in `document.body`.
    */
    destroy(): void;
}

/**
The live app data the handle exposes, held in one mutable holder by the assembly.
*/
export interface PickerView {
    presets: readonly PresetSwatch[];
    fills: ColorPickerFills | undefined;
}

/**
What the handle needs from the assembly that built it.
*/
export interface PickerHandleDependencies {
    readonly colour: ColorModel;
    readonly trigger: HTMLButtonElement;
    readonly presetRow: PresetRow;
    readonly fillPanel: FillPanel;
    readonly view: PickerView;
    readonly painter: Painter;
    readonly lifecycle: PopoverLifecycle;
}

export function createPickerHandle(dependencies: PickerHandleDependencies): ColorPicker {
    const { colour, trigger, presetRow, fillPanel, view, painter, lifecycle } = dependencies;

    return {
        element: trigger,
        isOpen: lifecycle.isOpen,
        open: lifecycle.open,
        setValue(hex: string, alpha?: number): void {
            // A drag in progress wins: a sync must never move the colour under the user.
            if (lifecycle.isOpen()) {
                return;
            }
            didLoadColour(colour, hex, alpha);
            painter.paint();
        },
        setPresets(next: readonly PresetSwatch[]): void {
            view.presets = next;
            if (lifecycle.isOpen()) {
                presetRow.render(next);
            }
        },
        setFills(next: ColorPickerFills | undefined): void {
            view.fills = next;
            if (lifecycle.isOpen()) {
                fillPanel.render();
            }
        },
        close: lifecycle.close,
        destroy(): void {
            lifecycle.close({ restoreFocus: false });
            trigger.remove();
        },
    };
}
