/**
 * The picker's fill tabs: `Colour` / `Pattern` / `Gradient`, their chips, the gradient stop row, the
 * hatch-density and gradient-direction rows, and the preview each chip paints.
 *
 * It is a *view over the app's data*: the app owns the fill vocabulary and performs every mutation
 * (`fills.select`, `pattern.setScale`, `gradient.*`), handing the chips back. This module never
 * touches a model — which is why it can be driven by tests with a fake `ColorPickerFills`.
 */

import type { FillChip, FillChipGroups } from '@repo/styles';

import { createChannelRow, syncRow } from './channels';
import type { ColorPickerFills } from './index';

/**
Kinds of fill the picker can offer. `colour` is the custom-colour tab; the other two come from the
style, so they only exist when the app supplies fill data.
*/
const FILL_TABS = ['color', 'pattern', 'gradient'] as const;
type FillTab = (typeof FILL_TABS)[number];

const FILL_TAB_LABELS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern',
    gradient: 'Gradient',
};

/**
What the shared editor below the tabs is editing — the heading that makes it obvious that the
channels tint a hatch rather than the shape behind it.
*/
const FILL_TAB_HEADINGS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern colour',
    gradient: 'Gradient colour',
};

/**
The fill panel's own state. The active stop is here (not in the colour model) because the app's
`onInput` writes *that* stop, and `stopColours` is what the chip row shows while it is edited.
*/
export interface FillPanelState {
    activeStop: number;
    stopColours: readonly string[];
}

/**
What the panel needs from the picker that owns it.
*/
export interface FillPanelDependencies {
    readonly state: FillPanelState;
    readonly fills: () => ColorPickerFills | undefined;
    readonly setFills: (next: ColorPickerFills) => void;
    /**
    The colour the shared editor is showing, used for chip ink and the `Custom color` chip.
    */
    readonly currentHex: () => string;
    readonly paint: () => void;
    /**
    Apply a fill kind and stay open (the app repaints; the popover's close commits).
    */
    readonly chooseFill: (value: string) => void;
    /**
    Point the shared editor at a stop; `shouldNotifyApp` keeps the app's index in step.
    */
    readonly selectStop: (index: number, shouldNotifyApp: boolean) => void;
    /**
    Name (or clear) the shared editor's heading.
    */
    readonly setHeading: (text: string | undefined) => void;
}

export interface FillPanel {
    /**
    The kind tabs. Hidden when the app supplies no fill data.
    */
    readonly tabs: HTMLElement;
    readonly patternPanel: HTMLElement;
    readonly gradientPanel: HTMLElement;
    /**
    `Use style default` — clears every override.
    */
    readonly defaultButton: HTMLButtonElement;
    /**
    Rebuild the chips and stops from the app's data, and open the tab that value implies.
    */
    render(): void;
    /**
    The tab currently showing.
    */
    activeTab(): 'color' | 'pattern' | 'gradient';
    /**
    The chip value to mark active. `Style default` has no chip of its own in the pattern row, so the
    hatch the style paints for this shape stands in for it.
    */
    activeValue(): string | undefined;
    /**
    Re-paint the stop chips from `state.stopColours` (the editor changed one while dragging).
    */
    syncStops(): void;
    /**
    Mark one stop chip active without rebuilding the row (a rebuilt button loses focus under the
    pointer).
    */
    markActiveStop(index: number): void;
    /**
    Recompute the editor heading after the active stop or the fill kind changed.
    */
    refreshHeading(): void;
    /**
    Keep the two flat rows (hatch density, gradient direction) in step with the chips.
    */
    syncRows(): void;
}

/**
A quiet button for a fill panel — the same shape as the style-default reset, so a stop action reads
as part of the panel rather than as another control row.
*/
function fillAction(label: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-fill-action';
    button.textContent = label;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.addEventListener('click', onClick);
    return button;
}

/**
 * The fill a tab stands for: its own kind's entry, skipping `none` for patterns so a tab click always
 * leaves something visible on the canvas.
 */
function fillForTab(tab: FillTab, fills: ColorPickerFills): string | undefined {
    if (tab === 'gradient') {
        return fills.chips.gradients.at(0)?.value;
    }
    if (tab !== 'pattern') {
        return fills.chips.color.value;
    }
    // Picking Pattern on a style-default shape keeps the hatch the style already paints, so the tab
    // changes nothing on screen. Only a style with no hatch of its own needs a guess.
    const { defaultPattern } = fills.chips;
    const styleHatch = defaultPattern === undefined ? undefined : `pat:${defaultPattern}`;
    return (
        fills.chips.patterns.find((chip) => chip.value === styleHatch)?.value ??
        fills.chips.patterns.at(0)?.value
    );
}

/**
The value to mark as active. `Style default` has no chip of its own in the pattern row, so the hatch
the style paints for this shape stands in for it — otherwise a style-default shape opens with no chip
selected and a preview of some other pattern.
*/
function activeChipValue(fills: ColorPickerFills | undefined): string | undefined {
    if (fills === undefined) {
        return undefined;
    }
    return fills.value === fills.chips.styleDefault.value &&
        fills.chips.defaultPattern !== undefined
        ? `pat:${fills.chips.defaultPattern}`
        : fills.value;
}

/**
The chip that paints `value` as a hatch, if there is one.
*/
export function hatchChipFor(fills: ColorPickerFills, value: string): FillChip | undefined {
    return fills.chips.patterns.find((chip) => chip.value === value && chip.mask !== undefined);
}

/**
The tab a style-default shape should open on: the kind the **style** paints.
Exported for the node tier (`tests/unit/fill-tab.test.ts`), which pins all three kinds; the browser
tier only has one fixture, so it checks the wiring instead.
*/
export function firstFillTab(fills: ColorPickerFills): FillTab {
    if (fills.value.startsWith('pat:')) {
        return 'pattern';
    }
    if (fills.value.startsWith('grad:')) {
        return 'gradient';
    }
    return fills.value === fills.chips.styleDefault.value ? fills.chips.defaultKind : 'color';
}

export function createFillPanel(host: FillPanelDependencies): FillPanel {
    let activeFillTab: FillTab = 'color';
    const stopButtons: HTMLButtonElement[] = [];

    // --- Fill-kind tabs ------------------------------------------------------
    const fillTabs = document.createElement('div');
    fillTabs.className = 'color-tabs color-fill-tabs';
    fillTabs.setAttribute('role', 'tablist');
    fillTabs.hidden = true;
    const fillTabButtons = new Map<FillTab, HTMLButtonElement>();
    for (const fillTab of FILL_TABS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', 'false');
        button.textContent = FILL_TAB_LABELS[fillTab];
        button.addEventListener('click', () => {
            chooseTab(fillTab);
        });
        fillTabButtons.set(fillTab, button);
        fillTabs.append(button);
    }

    // --- Pattern panel -------------------------------------------------------
    const patternChips = document.createElement('div');
    patternChips.className = 'color-fill-chips';
    patternChips.setAttribute('role', 'group');
    patternChips.setAttribute('aria-label', 'Patterns');
    const patternScaleRow = createChannelRow(
        { label: 'Scale', name: 'Pattern scale', min: 50, max: 300, step: 1, unit: '%' },
        (value) => {
            applyPatternScale(value / 100);
        },
        repaint
    );
    // Not a colour: no gradient track, no alpha checkerboard, a neutral thumb. Marked here rather
    // than by a class on the row so the styling stays one attribute wide.
    patternScaleRow.slider.dataset.flat = '';
    const patternPanel = document.createElement('div');
    patternPanel.className = 'color-fill-panel';
    patternPanel.setAttribute('role', 'tabpanel');
    patternPanel.hidden = true;
    patternPanel.append(patternChips, patternScaleRow.element);

    // --- Gradient panel ------------------------------------------------------
    const gradientChips = document.createElement('div');
    gradientChips.className = 'color-fill-chips';
    gradientChips.setAttribute('role', 'group');
    gradientChips.setAttribute('aria-label', 'Gradients');
    const gradientStops = document.createElement('div');
    gradientStops.className = 'color-fill-chips';
    gradientStops.setAttribute('role', 'group');
    gradientStops.setAttribute('aria-label', 'Gradient stops');
    const stopActions = document.createElement('div');
    stopActions.className = 'color-fill-chips';
    stopActions.setAttribute('role', 'group');
    stopActions.setAttribute('aria-label', 'Gradient stop actions');
    const stopAdd = fillAction('＋ Add stop', 'Add a stop after the selected one', () => {
        applyGradientAction(
            (gradient) => gradient.addStop(),
            () => host.state.activeStop + 1
        );
    });
    const stopRemove = fillAction('－ Remove stop', 'Remove the selected stop', () => {
        applyGradientAction(
            (gradient) => gradient.removeStop(),
            () => host.state.activeStop
        );
    });
    stopActions.append(stopAdd, stopRemove);
    const gradientAngleRow = createChannelRow(
        { label: 'Angle', name: 'Gradient angle', min: 0, max: 360, step: 1, unit: '°' },
        (value) => {
            applyGradientAction(
                (gradient) => gradient.setAngle(value),
                () => host.state.activeStop
            );
        },
        repaint
    );
    gradientAngleRow.slider.dataset.flat = '';
    const gradientPanel = document.createElement('div');
    gradientPanel.className = 'color-fill-panel';
    gradientPanel.setAttribute('role', 'tabpanel');
    gradientPanel.hidden = true;
    gradientPanel.append(gradientChips, gradientStops, stopActions, gradientAngleRow.element);

    const defaultButton = document.createElement('button');
    defaultButton.type = 'button';
    defaultButton.className = 'color-fill-default';
    defaultButton.textContent = 'Use style default';
    defaultButton.hidden = true;
    defaultButton.addEventListener('click', () => {
        const fills = host.fills();
        if (fills !== undefined) {
            host.chooseFill(fills.chips.styleDefault.value);
        }
    });

    // --- Behaviour -----------------------------------------------------------
    /**
    The app's commit — `Enter` in a numeric field — is the popover's, not this panel's: the panel
    only repaints.
    */
    function repaint(): void {
        host.paint();
    }

    /**
    Name what the editor is editing, so the Gradient tab always says which stop the channels belong
    to. The Colour tab has no heading: the tab already says it.
    */
    function updateHeading(): void {
        const fills = host.fills();
        if (fills === undefined || activeFillTab === 'color') {
            host.setHeading(undefined);
            return;
        }
        const stop = fills.chips.gradientStops.at(host.state.activeStop)?.label;
        host.setHeading(
            activeFillTab === 'gradient'
                ? (stop ?? FILL_TAB_HEADINGS.gradient)
                : FILL_TAB_HEADINGS.pattern
        );
    }

    /**
    Show one fill kind. The alpha row is never duplicated: it keeps its place in the shared channel
    group, so there is only ever one opacity control.
    */
    /**
    A kind with no chips has no tab, so a request for it falls back to Colour rather than opening a
    panel that promises options it does not have.
    */
    function isTabAvailable(tab: FillTab, fills: ColorPickerFills | undefined): boolean {
        return tab !== 'pattern' || (fills !== undefined && fills.chips.patterns.length > 0);
    }

    function applyFillTab(requested: FillTab): void {
        const tab = isTabAvailable(requested, host.fills()) ? requested : 'color';
        activeFillTab = tab;
        for (const [id, button] of fillTabButtons) {
            const isActive = id === tab;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
        }
        patternPanel.hidden = tab !== 'pattern';
        gradientPanel.hidden = tab !== 'gradient';
        updateHeading();
    }

    /**
     * A tab click is a promise: moving to Pattern always leaves a hatch applied, Colour a solid fill,
     * Gradient a gradient. Otherwise the tab would show no active chip and the canvas would not match.
     */
    function chooseTab(tab: FillTab): void {
        applyFillTab(tab);
        const fills = host.fills();
        if (fills === undefined) {
            return;
        }
        // Already that kind? Nothing to apply — the tab is just a view.
        let prefix = '';
        if (tab === 'pattern') {
            prefix = 'pat:';
        } else if (tab === 'gradient') {
            prefix = 'grad:';
        }
        const isAlready =
            prefix === ''
                ? fills.value === fills.chips.color.value
                : fills.value.startsWith(prefix);
        const next = isAlready ? undefined : fillForTab(tab, fills);
        if (next !== undefined) {
            host.chooseFill(next);
            return;
        }
        // Already that kind, so this is only a view change — but the editor follows it: on Gradient
        // it edits the selected stop rather than the shape's colour.
        if (tab !== 'gradient') {
            return;
        }
        host.selectStop(host.state.activeStop, false);
        repaint();
    }

    /**
    A gradient mutation: the app stores it and hands the chips back, the panel merges them in and
    repaints from the fresh data. `nextStop` says where the editor should point afterwards, because
    adding or removing a stop moves it — and the app is told, or `onInput` would write the wrong one.
    */
    function applyGradientAction(
        mutate: (gradient: NonNullable<ColorPickerFills['gradient']>) => FillChipGroups | undefined,
        nextStop: () => number
    ): void {
        const fills = host.fills();
        if (fills?.gradient === undefined) {
            return;
        }
        const chips = mutate(fills.gradient);
        const current = host.fills() ?? fills;
        host.setFills({ ...current, chips: chips ?? current.chips });
        const next = host.fills();
        if (next === undefined) {
            return;
        }
        host.state.stopColours = next.chips.gradientStops.map((chip) => chip.background);
        const lastStop = Math.max(0, host.state.stopColours.length - 1);
        host.state.activeStop = Math.min(Math.max(nextStop(), 0), lastStop);
        renderStops();
        host.selectStop(host.state.activeStop, true);
        repaint();
    }

    /**
    Hatch density, as a percentage of the style's own tile. The app stores the multiplier and hands
    the chips back, because the tile size is baked into each chip's mask — so the chips and the
    preview resize with the slider instead of lying about the density.
    */
    function applyPatternScale(scale: number): void {
        const fills = host.fills();
        if (fills?.pattern === undefined) {
            return;
        }
        // The app stores the value and hands the chips back. It may also re-sync the fill data on
        // the way through (the graph re-renders its toolbar synchronously), so merge into whatever
        // is there now rather than into the copy captured above.
        const chips = fills.pattern.setScale(scale);
        const current = host.fills() ?? fills;
        host.setFills({ ...current, chips: chips ?? current.chips });
        const next = host.fills();
        if (next !== undefined) {
            renderChips(patternChips, next.chips.patterns, 'This style offers no patterns.');
        }
        repaint();
    }

    /**
     * One row of chips: a hatch (its tick is a mask, its ink `currentColor`), a gradient ramp, or a
     * solid colour. `emptyNote` is shown when the style offers none.
     */
    function renderChips(
        container: HTMLElement,
        chips: readonly FillChip[],
        emptyNote: string
    ): void {
        container.textContent = '';
        if (chips.length === 0) {
            const note = document.createElement('span');
            note.className = 'color-note';
            note.textContent = emptyNote;
            container.append(note);
            return;
        }
        const active = activeChipValue(host.fills());
        for (const chip of chips) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'color-fill-chip';
            button.style.background = chip.background;
            button.title = chip.label;
            button.setAttribute('aria-label', chip.label);
            button.classList.toggle('is-active', chip.value === active);
            if (chip.mask !== undefined) {
                // Hatch: the tile is a mask, the ink is `currentColor` (kept in step by `paint()`).
                button.dataset.pattern = '';
                button.style.setProperty('--pattern-mask', chip.mask);
                button.style.setProperty('--pattern-size', chip.maskSize ?? 'auto');
                button.style.color = host.currentHex();
            }
            button.addEventListener('click', () => {
                host.chooseFill(chip.value);
            });
            container.append(button);
        }
    }

    /**
    The Gradient tab's stop row: one chip per stop, in painting order, each showing its own colour.
    Clicking one points the shared editor at it, so the whole gradient is authored here.
    */
    function renderStops(): void {
        const fills = host.fills();
        const stops = fills?.chips.gradientStops ?? [];
        stopButtons.length = 0;
        gradientStops.textContent = '';
        gradientStops.hidden = stops.length === 0;
        // The bounds belong to the chips, not the picker: a stop is added or removed only where the
        // app can actually store the result.
        stopAdd.disabled = fills?.chips.canAddStop !== true;
        stopRemove.disabled = fills?.chips.canRemoveStop !== true;
        for (const [index, stop] of stops.entries()) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'color-fill-chip color-stop-chip';
            button.style.background = host.state.stopColours.at(index) ?? stop.background;
            button.title = stop.label;
            button.setAttribute('aria-label', stop.label);
            button.classList.toggle('is-active', index === host.state.activeStop);
            button.addEventListener('click', () => {
                host.selectStop(index, true);
                repaint();
            });
            stopButtons.push(button);
            gradientStops.append(button);
        }
    }

    return {
        tabs: fillTabs,
        patternPanel,
        gradientPanel,
        defaultButton,
        activeTab: () => activeFillTab,
        activeValue: () => activeChipValue(host.fills()),

        syncStops(): void {
            for (const [index, button] of stopButtons.entries()) {
                const colour = host.state.stopColours.at(index);
                if (colour !== undefined) {
                    button.style.background = colour;
                }
            }
        },

        markActiveStop(index: number): void {
            for (const [position, button] of stopButtons.entries()) {
                button.classList.toggle('is-active', position === index);
            }
        },

        refreshHeading(): void {
            updateHeading();
        },

        syncRows(): void {
            const fills = host.fills();
            if (fills === undefined) {
                return;
            }
            // Flat tracks and neutral thumbs: these rows are numbers, not colours, and a fill change
            // can reset either while the popover is open.
            syncRow(patternScaleRow, fills.chips.patternScale * 100, 'none', 'var(--text-muted)');
            syncRow(gradientAngleRow, fills.chips.gradientAngle, 'none', 'var(--text-muted)');
        },

        render(): void {
            const fills = host.fills();
            fillTabs.hidden = fills === undefined;
            defaultButton.hidden = true;
            // The Scale row exists only where an app can store a density; a colour-only picker has
            // no business showing a disabled control. Same rule for the gradient's stop actions.
            patternScaleRow.element.hidden = fills?.pattern === undefined;
            stopActions.hidden = fills?.gradient === undefined;
            gradientAngleRow.element.hidden = fills?.gradient === undefined;
            if (fills === undefined) {
                host.state.stopColours = [];
                host.state.activeStop = 0;
                renderStops();
                applyFillTab('color');
                patternPanel.hidden = true;
                gradientPanel.hidden = true;
                return;
            }
            // A kind with no chips has no tab. The marker picker supplies no patterns, so Pattern
            // disappears there without a second picker mode.
            const patternTab = fillTabButtons.get('pattern');
            if (patternTab !== undefined) {
                patternTab.hidden = fills.chips.patterns.length === 0;
            }
            // The stops the Gradient tab edits, re-seeded from the app on every sync: a style switch,
            // an undo or a pick all arrive here, and the row must show the stops the shape really has.
            host.state.stopColours = fills.chips.gradientStops.map((chip) => chip.background);
            host.state.activeStop = Math.min(
                host.state.activeStop,
                Math.max(0, host.state.stopColours.length - 1)
            );
            renderStops();
            fills.selectStop(host.state.activeStop);
            renderChips(patternChips, fills.chips.patterns, 'This style offers no patterns.');
            renderChips(gradientChips, fills.chips.gradients, 'This style offers no gradients.');
            defaultButton.hidden = fills.value === fills.chips.styleDefault.value;
            applyFillTab(firstFillTab(fills));
        },
    };
}
