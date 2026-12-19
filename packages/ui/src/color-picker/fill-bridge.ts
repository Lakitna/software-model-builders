/**
What a fill choice does, and what the trigger and preview wear while it is being made.

Two rules live here, and they are the reason this is a module rather than five closures inside the
assembly:

1. **A fill choice never closes the popover.** Picking a hatch is the start of dressing it, so the
   choice mutates the app's fill data and repaints, and the popover's own close remains the single
   history entry.
2. **The swatches follow the data, not the colour model.** A hatched shape shows its hatch (including
   the one a style paints by itself), a gradient shows its live ramp, and a solid shows nothing — so
   tinting never flattens a pattern.

The panel this drives is built *from* these callbacks, so it arrives as `panel()` and is read at call
time; a value would be a use-before-initialise.
*/

import type { FillChipGroups } from '@repo/styles';

import { paintFillSwatch } from './dom';
import { withChips } from './fill-kind';
import { type FillPanel, type FillPanelState, hatchChipFor } from './fills-panel';
import { type ColorModel, didLoadColour } from './model';

/**
What the shape is filled with, as data the picker only renders. The app owns the vocabulary and the
mutation; the picker owns the tabs and the chips.
*/
export interface ColorPickerFills {
    /**
    The fill the shape shows now (`fillSelectionFor`) — decides the active chip and first tab.
    */
    readonly value: string;
    readonly chips: FillChipGroups;
    /**
    Apply a fill, in the colour the picker is showing (`currentHex` at the moment of the click).
    Returns the chips as they now are: choosing a gradient rewrites the shape's stops, and the
    Gradient tab must show those instead of the ones it was holding a moment ago. `undefined` means
    the app had nothing to apply (no selection), so the current chips stand.
    */
    select(value: string, colour: string): FillChipGroups | undefined;
    /**
    Per-shape hatch density — a multiplier on the style's tile spacing (0.5–3). Supplied by an app
    that can store it; the Pattern tab then shows a Scale row writing through `setScale`, which hands
    the chips back because the tile size is part of them. The row's **current** value is read from
    `chips.patternScale`, never from a copy taken when the picker was built: a fill choice can reset
    the density while the popover is open.
    */
    readonly pattern?: {
        setScale(scale: number): FillChipGroups | undefined;
    };
    /**
    Gradient authoring beside the shared editor: the direction and the stop count both live on the
    shape, so the app stores them and hands the chips back. Current values come from
    `chips.gradientAngle` / `chips.canAddStop` / `chips.canRemoveStop`, never from a copy taken when
    the picker was built.
    */
    readonly gradient?: {
        setAngle(angle: number): FillChipGroups | undefined;
        addStop(): FillChipGroups | undefined;
        removeStop(): FillChipGroups | undefined;
    };
    /**
    Which gradient stop the colour editor is editing, told to the app so `onInput` writes the colour
    to that stop. Called whenever the picker's own active stop changes — including on every fill
    change, so the app's idea of "the stop being edited" cannot drift from the picker's.
    */
    selectStop(index: number): void;
}

export interface FillBridgeDependencies {
    /**
    The picker's fill panel state (active stop and the stops it is showing).
    */
    readonly state: FillPanelState;
    /**
    The app's current fill data, or `undefined` when nothing is selected.
    */
    fills(): ColorPickerFills | undefined;
    /**
    Replace the fill data after a choice (the app mutated it and handed the chips back).
    */
    setFills(fills: ColorPickerFills): void;
    /**
    The panel — late-bound: it is constructed from this bridge's own callbacks.
    */
    panel(): FillPanel;
    /**
    The colour model: selecting a stop loads that stop's colour into it.
    */
    readonly colour: ColorModel;
    currentHex(): string;
    /**
    True while the popover is open; a fill choice is only ever applied to an open picker.
    */
    isOpen(): boolean;
    /**
    Repaint the picker's own swatches and rows (never the app's canvas).
    */
    repaint(): void;
    readonly previewSwatch: HTMLElement;
    readonly triggerSwatch: HTMLElement;
}

export interface FillBridge {
    /**
    True when the fill being edited is a gradient.
    */
    isGradient(): boolean;
    /**
    Paint both swatches with the current fill.
    */
    show(previewColour: string, triggerColour: string): void;
    /**
    Apply a fill kind and stay open.
    */
    choose(value: string): void;
    /**
    Point the colour editor at one gradient stop.
    */
    selectStop(index: number, shouldNotifyApp: boolean): void;
}

/**
Bind the fill rules to one picker's state, panel and swatches.
*/
export function createFillBridge(dependencies: FillBridgeDependencies): FillBridge {
    const { state, colour, previewSwatch, triggerSwatch } = dependencies;

    function isGradient(): boolean {
        const fills = dependencies.fills();
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        return fills?.value.startsWith('grad:') ?? false;
    }

    /**
    The fill as it paints right now: the hatch tile when the shape hatches (including the one a
    style paints by itself), the live ramp when it is a gradient, and nothing when it is solid.
    */
    function appearance(): {
        readonly background?: string;
        readonly mask?: string;
        readonly maskSize?: string;
    } {
        const fills = dependencies.fills();
        if (fills === undefined) {
            return {};
        }
        const hatchOfValue = hatchChipFor(fills, fills.value);
        // "Style default" carries no prefix, so the hatch the style paints *here* is the honest
        // preview — the same one its chip marks as active.
        const styleHatch =
            fills.value === fills.chips.styleDefault.value &&
            fills.chips.defaultPattern !== undefined
                ? hatchChipFor(fills, `pat:${fills.chips.defaultPattern}`)
                : undefined;
        const firstHatch = fills.chips.patterns.find((chip) => chip.mask !== undefined);
        let hatch = hatchOfValue ?? styleHatch;
        // The tab's own fallback is for shapes that are not hatched at all. A stored pattern value
        // with no chip (a legacy "no hatch") must not borrow one: it paints nothing.
        if (
            hatch === undefined &&
            dependencies.panel().activeTab() === 'pattern' &&
            !fills.value.startsWith('pat:')
        ) {
            hatch = firstHatch;
        }
        if (hatch !== undefined) {
            return { mask: hatch.mask, maskSize: hatch.maskSize };
        }
        // A gradient paints its live stops, at the angle the chips carry, so the swatch tracks both
        // a stop edit and a direction change.
        if (isGradient() && state.stopColours.length >= 2) {
            return {
                background: `linear-gradient(${String(fills.chips.gradientAngle)}deg, ${state.stopColours.join(', ')})`,
            };
        }
        const gradient = fills.chips.gradients.find((chip) => chip.value === fills.value);
        return gradient === undefined ? {} : { background: gradient.background };
    }

    /**
     * Apply a fill kind and stay open: picking a hatch is the start of dressing it, not the end.
     * The app mutates and repaints its canvas but must not commit — the popover's own close does
     * that, so exploring fills stays one undo step.
     */
    function choose(value: string): void {
        const fills = dependencies.fills();
        if (fills === undefined || !dependencies.isOpen()) {
            return;
        }
        const selectedChips = fills.select(value, dependencies.currentHex());
        dependencies.setFills(withChips(fills, selectedChips ?? fills.chips, value));
        dependencies.panel().render();
        // Show the stop the editor now claims to be editing, or the next input would write the
        // colour it was holding into a gradient that never had it.
        selectStop(state.activeStop, false);
        dependencies.repaint();
    }

    /**
     * Point the colour editor at one stop and keep the app's copy of the index in step — `onInput`
     * writes whatever stop the picker says it is editing.
     */
    function selectStop(index: number, shouldNotifyApp: boolean): void {
        state.activeStop = index;
        dependencies.panel().markActiveStop(index);
        dependencies.panel().refreshHeading();
        if (shouldNotifyApp) {
            const fills = dependencies.fills();
            if (fills !== undefined) {
                fills.selectStop(index);
            }
        }
        const stop = state.stopColours.at(index);
        if (stop !== undefined && isGradient()) {
            didLoadColour(colour, stop);
        }
    }

    return {
        isGradient,
        /**
        Paint one swatch with the fill (module-level so it cannot close over the picker).
        */
        show(previewColour: string, triggerColour: string): void {
            const fill = appearance();
            paintFillSwatch(previewSwatch, previewColour, fill);
            paintFillSwatch(triggerSwatch, triggerColour, fill);
        },
        choose,
        selectStop,
    };
}
