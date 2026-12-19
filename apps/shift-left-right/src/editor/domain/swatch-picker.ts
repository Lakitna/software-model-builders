/**
 * The legend swatch, as another way into the app's **one** curve picker.
 *
 * A swatch used to own a second, colour-only picker: no fill tabs, no patterns, no gradients, and an
 * `onInput` that flattened every fill to a solid colour. So the legend "worked", but could not do
 * anything the toolbar picker could — two controls for one curve that disagreed. Now a swatch selects
 * that curve and re-anchors the toolbar's own popover on the swatch, so both entry points are
 * literally the same control.
 */

import type { ColorPicker, ColorPickerAnchor } from '@repo/ui';

export interface SwatchPickerOptions {
    svg(): SVGSVGElement | undefined;
    /**
    The one curve picker, shared with the toolbar — never a copy of it.
    */
    readonly picker: Pick<ColorPicker, 'isOpen' | 'open' | 'close'>;
    /**
    Where the next open should point. The app clears it when the popover closes, so the toolbar's own
    trigger goes back to anchoring on itself.
    */
    setAnchor(anchor: ColorPickerAnchor | undefined): void;
    /**
    Make this curve the selected one: the picker edits whatever the toolbar is showing.
    */
    select(index: number): void;
}

export interface SwatchPicker {
    open(index: number): void;
}

export function createSwatchPicker(options: SwatchPickerOptions): SwatchPicker {
    let activeIndex: number | undefined;

    return {
        open(index: number): void {
            // A popover closed some other way (Escape, an outside press) is no longer "on" a swatch,
            // so pressing that swatch again opens it rather than toggling it shut.
            if (!options.picker.isOpen()) {
                activeIndex = undefined;
            }
            // Clicking the same swatch again closes rather than reopening.
            if (activeIndex === index && options.picker.isOpen()) {
                options.picker.close();
                activeIndex = undefined;
                return;
            }
            // An open popover belongs to another curve: replace it, as clicking a second swatch did
            // before this became one picker.
            if (options.picker.isOpen()) {
                options.picker.close();
            }
            // Selecting re-renders, so the swatch is measured afterwards — it is a fresh node by then.
            options.select(index);
            const svg = options.svg();
            const swatch =
                svg === undefined
                    ? undefined
                    : svg.querySelector(`rect[data-swatch-index="${CSS.escape(String(index))}"]`);
            if (!(swatch instanceof SVGRectElement)) {
                return;
            }
            activeIndex = index;
            const box = swatch.getBoundingClientRect();
            options.setAnchor({ left: box.left, top: box.top, bottom: box.bottom });
            options.picker.open();
        },
    };
}
