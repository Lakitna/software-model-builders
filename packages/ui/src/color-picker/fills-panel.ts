/**
 * The picker's fill tabs: `Colour` / `Pattern` / `Gradient`, the pattern and gradient panels, the
 * hatch-density and gradient-direction rows, and the style-default reset.
 *
 * It is a *view over the app's data*: the app owns the fill vocabulary and performs every mutation
 * (`fills.select`, `pattern.setScale`, `gradient.*`), handing the chips back. This module never
 * touches a model — which is why it can be driven by tests with a fake `ColorPickerFills`.
 *
 * The tab vocabulary lives in `fill-kind.ts`, and the stop row with the chip painter in
 * `fill-stops.ts`; this module slots them into the panel.
 */

import { createChannelRow, syncRow } from './channels';
import {
    activeChipValue,
    FILL_TAB_HEADINGS,
    FILL_TAB_LABELS,
    FILL_TABS,
    fillForTab,
    firstFillTab,
    type FillTab,
    withChips,
} from './fill-kind';
import { createFillStops, renderChipRow } from './fill-stops';
import type { ColorPickerFills } from './index';

export { hatchChipFor } from './fill-kind';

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
A kind with no chips has no tab, so a request for it falls back to Colour rather than opening a
panel that promises options it does not have.
*/
function isTabAvailable(tab: FillTab, fills: ColorPickerFills | undefined): boolean {
    return tab !== 'pattern' || (fills !== undefined && fills.chips.patterns.length > 0);
}

/**
The fill panel: the kind tabs, the two panels they show, the style-default reset, and the rows that
follow the chips.
*/
export function createFillPanel(host: FillPanelDependencies): FillPanel {
    let activeFillTab: FillTab = 'color';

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
    const stops = createFillStops(host);
    const gradientAngleRow = createChannelRow(
        { label: 'Angle', name: 'Gradient angle', min: 0, max: 360, step: 1, unit: '°' },
        (value) => {
            stops.apply(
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
    gradientPanel.append(gradientChips, stops.row, stops.actions, gradientAngleRow.element);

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
        const activeStop = fills.chips.gradientStops.at(host.state.activeStop);
        const stop = activeStop === undefined ? undefined : activeStop.label;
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
    Hatch density, as a percentage of the style's own tile. The app stores the multiplier and hands
    the chips back, because the tile size is baked into each chip's mask — so the chips and the
    preview resize with the slider instead of lying about the density.
    */
    function applyPatternScale(scale: number): void {
        const fills = host.fills();
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        if (fills?.pattern === undefined) {
            return;
        }
        // The app stores the value and hands the chips back. It may also re-sync the fill data on
        // the way through (the graph re-renders its toolbar synchronously), so merge into whatever
        // is there now rather than into the copy captured above.
        const chips = fills.pattern.setScale(scale);
        const current = host.fills() ?? fills;
        host.setFills(withChips(current, chips ?? current.chips));
        const next = host.fills();
        if (next !== undefined) {
            renderChipRow(
                patternChips,
                next.chips.patterns,
                'This style offers no patterns.',
                host
            );
        }
        repaint();
    }

    return {
        tabs: fillTabs,
        patternPanel,
        gradientPanel,
        defaultButton,
        activeTab: () => activeFillTab,
        activeValue: () => activeChipValue(host.fills()),

        syncStops(): void {
            stops.sync();
        },

        markActiveStop(index: number): void {
            stops.markActive(index);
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
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            patternScaleRow.element.hidden = fills?.pattern === undefined;
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            stops.actions.hidden = fills?.gradient === undefined;
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            gradientAngleRow.element.hidden = fills?.gradient === undefined;
            if (fills === undefined) {
                host.state.stopColours = [];
                host.state.activeStop = 0;
                stops.render();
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
            stops.render();
            fills.selectStop(host.state.activeStop);
            renderChipRow(
                patternChips,
                fills.chips.patterns,
                'This style offers no patterns.',
                host
            );
            renderChipRow(
                gradientChips,
                fills.chips.gradients,
                'This style offers no gradients.',
                host
            );
            defaultButton.hidden = fills.value === fills.chips.styleDefault.value;
            applyFillTab(firstFillTab(fills));
        },
    };
}
