/**
 * The builders' colour picker: a swatch trigger, a themed popover, HSV/RGB/HSL entry with alpha, the
 * fill tabs (`Colour` / `Pattern` / `Gradient`), and the active style's preset colours.
 *
 * Why it exists: the native `<input type="color">` has no alpha channel in any engine, cannot show
 * `hsla()` input, cannot show our swatches, and renders a popup the OS owns — the one piece of the UI
 * that cannot be themed or tested. This replaces every use of it, and is also the app's *only*
 * opacity control: the alpha row writes the shape's opacity (see `agent_memory/chrome-ui.md`).
 *
 * Boundaries: no app knowledge and no style data. The app supplies a seed colour, an optional alpha
 * source, the preset swatches, the fill data and three callbacks; the picker supplies DOM and
 * behaviour. All colour maths lives in `@repo/styles` (`color.ts`), so this module holds only DOM.
 *
 * Structure: this file is the *assembly* — it owns the state object, the DOM wiring and the
 * commit/dismiss lifecycle, and slots the pieces together. Everything with a rule of its own lives
 * beside it:
 *  - `dom.ts`        — every element the popover is made of (no state, no behaviour)
 *  - `model.ts`      — the colour state and its transitions (pure, unit-tested in node)
 *  - `paint.ts`      — the render pass: model and fill data in, every element out
 *  - `interaction.ts`— the handlers that mutate the model (channels, text, the square)
 *  - `channels.ts`   — channel rows and the `--track` strings (pure string building + widgets)
 *  - `placement.ts`  — anchoring and drag-to-move
 *  - `presets.ts`    — the preset row and the shared recent list
 *  - `fills-panel.ts`— the fill tabs, chips, stops and their rows
 *  - `fill-kind.ts`  — the fill-kind vocabulary and the tab a fill implies
 *  - `fill-stops.ts` — the gradient stop row, its actions and the chip-preview painting
 *  - `fill-bridge.ts`— what a fill choice does, and what the swatches wear while it happens
 *  - `lifecycle.ts`  — visibility, the listener set and the focus rules
 *  - `live-edit.ts`  — one `onInput` per frame, one `onChange` per interaction
 *
 * Two contract points that exist for the pyramid's benefit:
 *  - the popover is appended to `document.body`, never inside the toolbar, because the pyramid
 *    rebuilds its toolbar with `textContent = ''` and would otherwise delete an open popover;
 *  - `setValue` is ignored while the popover is open, so a background sync cannot fight a drag.
 *
 * The saturation/value square is pointer-only by design — every value it sets is also reachable from
 * a labelled slider or a numeric field, which is the keyboard and screen-reader path.
 */

import {
    type ColorPicker,
    type ColorPickerOptions,
    type PickerView,
    createPickerHandle,
} from './assemble';
import { createPickerDom } from './dom';
import { createFillBridge } from './fill-bridge';
import { type FillPanel, type FillPanelState, createFillPanel } from './fills-panel';
import { createInteractions } from './interaction';
import { createPopoverLifecycle } from './lifecycle';
import { createLiveEdit } from './live-edit';
import {
    type ColorModel,
    type ColorModelTab,
    didLoadColour,
    readStoredTab,
    setAlpha,
    storeTab,
} from './model';
import { createPainter } from './paint';
import { createPopoverDrag } from './placement';
import { rememberRecent } from './presets';

export type { ColorPicker, ColorPickerAlpha, ColorPickerOptions } from './assemble';
export type { ColorPickerFills } from './fill-bridge';
export type { ColorPickerAnchor } from './placement';

export function createColorPicker(options: ColorPickerOptions): ColorPicker {
    /**
    The picker's own state. `colour` and `tab` are the model's business; the rest is what the DOM
    shows.
    */
    const colour: ColorModel = { hue: 0, saturation: 0, value: 0, alpha: 1 };
    /**
    Read from storage once per picker, so the last choice sticks for every picker on the page and for
    the next visit.
    */
    let tab: ColorModelTab = readStoredTab();
    const fillState: FillPanelState = { activeStop: 0, stopColours: [] };

    /**
    Held in one mutable holder rather than a `let`, because `options` is readonly and
    `setPresets` has to swap the list in place.
    */
    const view: PickerView = {
        presets: options.presets,
        fills: options.fills,
    };

    const dom = createPickerDom({
        ariaLabel: options.ariaLabel,
        alphaBounds:
            options.alpha === undefined
                ? undefined
                : { min: options.alpha.min, max: options.alpha.max },
        tab,
        onTabPicked: (next) => {
            applyTab(next);
            storeTab(next);
        },
        onChannel: (id, value) => {
            interactions.applyChannel(id, value);
        },
        onText: (input) => {
            interactions.applyText(input);
        },
        onCommit: () => {
            commit();
        },
        onPreset: (picked) => {
            didLoadColour(colour, picked);
            interactions.afterEdit();
            // Deliberately no commit: a preset is a starting point, not a decision.
        },
    });
    const {
        trigger,
        triggerSwatch,
        popover,
        head,
        dragHandle,
        previewSwatch,
        square,
        hueRow,
        tabButtons,
        hslPanel,
        rgbPanel,
        hsvPanel,
        editorHeading,
        editor,
        presetRow,
    } = dom;

    // --- Render pass ---------------------------------------------------------
    /**
     * The render pass reads this picker's state and writes every element that shows it. The panel
     * and the bridge are late-bound because they are built from callbacks that repaint.
     */
    const painter = createPainter({
        colour,
        tab: () => tab,
        fillState,
        fillPanel: () => fillPanel,
        fillBridge: () => fillBridge,
        afterEdit: () => {
            interactions.afterEdit();
        },
        dom,
        ariaLabel: options.ariaLabel,
    });

    // --- Fill tabs -----------------------------------------------------------
    /**
     * `fills` / `setFills` are the app's data; the panel is built from this bridge's callbacks, so it
     * arrives as `panel()` and is read at call time.
     */
    const fillBridge = createFillBridge({
        state: fillState,
        fills: () => view.fills,
        setFills: (next) => {
            view.fills = next;
        },
        panel: () => fillPanel,
        colour,
        currentHex: () => painter.currentHex(),
        // Late-bound: the lifecycle is built after the panel, which is built from this bridge.
        isOpen: () => lifecycle.isOpen(),
        repaint: () => {
            painter.paint();
        },
        previewSwatch,
        triggerSwatch,
    });

    const fillPanel: FillPanel = createFillPanel({
        state: fillState,
        fills: () => view.fills,
        setFills: (next) => {
            view.fills = next;
        },
        currentHex: () => painter.currentHex(),
        paint: () => {
            painter.paint();
        },
        chooseFill: (value) => {
            fillBridge.choose(value);
        },
        selectStop: (index, shouldNotifyApp) => {
            fillBridge.selectStop(index, shouldNotifyApp);
        },
        setHeading: (text) => {
            editorHeading.textContent = text ?? '';
            editorHeading.hidden = text === undefined;
        },
    });
    // Sits in the header row, left of the handle, so the whole strip is one control line.
    head.prepend(fillPanel.defaultButton);

    // The fill panel's three pieces sit between the preview and the colour editor.
    editor.before(fillPanel.tabs, fillPanel.patternPanel, fillPanel.gradientPanel);

    const drag = createPopoverDrag(popover, dragHandle);

    // --- Live edits and commits ---------------------------------------------
    /**
     * The app is told about a live edit once per frame (a drag fires hundreds of events) and about
     * the finished one once, on commit. `currentHex`/`colour` are read at report time.
     */
    const live = createLiveEdit(() => {
        options.onInput(
            painter.currentHex(),
            options.alpha === undefined ? undefined : colour.alpha
        );
    });

    /**
     * The handlers that mutate the model, and the one edit cadence they share.
     */
    const interactions = createInteractions({
        colour,
        square,
        paint: () => {
            painter.paint();
        },
        editedRgb: (patch) => {
            painter.editedRgb(patch);
        },
        editedHsl: (patch) => {
            painter.editedHsl(patch);
        },
        tab: () => tab,
        schedule: () => {
            live.schedule();
        },
    });

    function commit(): void {
        if (!lifecycle.isOpen()) {
            return;
        }
        live.flush();
        rememberRecent(painter.currentHex());
        // No focus restore: this path is an `Enter` in a field, and focusing the trigger now would
        // let that same key press activate the button and immediately reopen the picker.
        lifecycle.close({ restoreFocus: false });
        options.onChange();
    }

    /**
     * Dismissal from an outside press. The popover closes immediately, but the app's commit — which
     * re-renders the canvas — is deferred by one task: the press that dismissed us is still being
     * handled, and replacing the canvas now would swap the label the user pressed out from under the
     * inline editor that press is about to open (the editor would anchor to a detached node).
     *
     * When the press lands on one of the app's own editable fields, no commit is made at all — the
     * editor it opens owns the next commit, and rendering now would close that editor.
     */
    function dismiss(target: EventTarget | null): void {
        if (!lifecycle.isOpen()) {
            return;
        }
        live.flush();
        rememberRecent(painter.currentHex());
        lifecycle.close();
        lifecycle.markDismissed();
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        if (options.isEditableTarget?.(target) === true) {
            return;
        }
        globalThis.setTimeout(() => {
            options.onChange();
        }, 0);
    }

    // --- Popover lifecycle ---------------------------------------------------
    /**
     * The picker's visibility, listener set and focus rules live in `lifecycle.ts`. What it needs from
     * here is the content to show, the paint, and the two ways an interaction ends.
     */
    const lifecycle = createPopoverLifecycle({
        popover,
        trigger,
        anchor: () => {
            if (options.anchor !== undefined) {
                const anchored = options.anchor();
                if (anchored !== undefined) {
                    return anchored;
                }
            }
            return trigger.getBoundingClientRect();
        },
        isDragMoved: () => drag.isMoved(),
        resetDrag: () => {
            drag.reset();
        },
        beforeOpen: () => {
            // Re-read the shape's opacity on every open: it can change behind the picker (undo, URL).
            if (options.alpha !== undefined) {
                setAlpha(colour, options.alpha.read());
            }
            presetRow.render(view.presets);
            fillPanel.render();
            // Point the editor at the stop it last edited: a gradient reopens where it was left, and
            // the app's copy of the stop index is refreshed before any input can arrive.
            fillBridge.selectStop(fillState.activeStop, true);
        },
        afterOpen: () => {
            painter.paint();
        },
        onEscape: () => {
            commit();
        },
        onOutsidePress: (target) => {
            dismiss(target);
        },
    });

    /**
     * Show one model's controls. The hue row is shared by HSL and HSV, so it is *moved* into the
     * visible panel instead of existing twice under the same accessible name.
     */
    function applyTab(next: ColorModelTab): void {
        tab = next;
        for (const [id, button] of tabButtons) {
            const isActive = id === next;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
        }
        hslPanel.hidden = next !== 'hsl';
        rgbPanel.hidden = next !== 'rgb';
        hsvPanel.hidden = next !== 'hsv';
        if (next === 'hsv') {
            hsvPanel.append(hueRow.element);
        } else {
            hslPanel.prepend(hueRow.element);
        }
        // The code field shows the active model, so switching tabs rewrites it.
        painter.paint();
    }

    // --- Square dragging ----------------------------------------------------
    square.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }
        square.setPointerCapture(event.pointerId);
        interactions.applySquarePointer(event);
    });
    square.addEventListener('pointermove', (event) => {
        if (!square.hasPointerCapture(event.pointerId)) {
            return;
        }
        interactions.applySquarePointer(event);
    });
    square.addEventListener('pointerup', (event) => {
        if (!square.hasPointerCapture(event.pointerId)) {
            return;
        }
        square.releasePointerCapture(event.pointerId);
        // Released, not committed: dragging the square must not dismiss the popover either.
    });

    trigger.addEventListener('click', () => {
        if (lifecycle.isOpen()) {
            commit();
            return;
        }
        lifecycle.open();
    });

    // --- Initial state ------------------------------------------------------
    didLoadColour(
        colour,
        options.value,
        options.alpha === undefined ? undefined : options.alpha.read()
    );
    applyTab(tab);
    painter.paint();

    return createPickerHandle({ colour, trigger, presetRow, fillPanel, view, painter, lifecycle });
}
