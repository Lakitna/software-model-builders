/**
 * The Gradient tab's stop machinery, and the chip-preview painting the pattern and gradient rows
 * share.
 *
 * A stop row is a view over the app's data like the rest of the panel: the click only points the
 * shared editor at one stop, and a gradient mutation is stored by the app and handed back as chips.
 * The chip painter lives here too because a chip's preview (a hatch mask, a ramp, a solid) is the
 * same rule for both rows.
 *
 * Boundaries: no fill-kind state and no tabs — those live in `fill-kind.ts` and `fills-panel.ts`.
 */

import type { FillChip, FillChipGroups } from '@repo/styles';

import { activeChipValue, withChips } from './fill-kind';
import type { FillPanelDependencies } from './fills-panel';
import type { ColorPickerFills } from './index';

/**
The chip rows need the app's fills, the colour the editor is showing and a way to choose a chip —
the three things `FillPanelDependencies` already carries.
*/
export type FillChipRowHost = Pick<FillPanelDependencies, 'fills' | 'currentHex' | 'chooseFill'>;

/**
What the stop row offers to the panel that owns it.
*/
export interface FillStops {
    /**
    The stop chips, in painting order.
    */
    readonly row: HTMLElement;
    /**
    The add/remove-stop pair, hidden when the app cannot store a change.
    */
    readonly actions: HTMLElement;
    /**
    Rebuild the stop row from the app's data, and enable the actions its chips allow.
    */
    render(): void;
    /**
    Re-paint the stop chips from `host.state.stopColours` (the editor changed one while dragging).
    */
    sync(): void;
    /**
    Mark one stop chip active without rebuilding the row (a rebuilt button loses focus under the
    pointer).
    */
    markActive(index: number): void;
    /**
    A gradient mutation: the app stores it and hands the chips back, the row merges them in and
    repaints from the fresh data. `nextStop` says where the editor should point afterwards, because
    adding or removing a stop moves it — and the app is told, or `onInput` would write the wrong one.
    */
    apply(
        mutate: (gradient: NonNullable<ColorPickerFills['gradient']>) => FillChipGroups | undefined,
        nextStop: () => number
    ): void;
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
 * One row of chips: a hatch (its tick is a mask, its ink `currentColor`), a gradient ramp, or a
 * solid colour. `emptyNote` is shown when the style offers none.
 */
export function renderChipRow(
    container: HTMLElement,
    chips: readonly FillChip[],
    emptyNote: string,
    host: FillChipRowHost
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

export function createFillStops(host: FillPanelDependencies): FillStops {
    const stopButtons: HTMLButtonElement[] = [];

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

    /**
    A gradient mutation: the app stores it and hands the chips back, the panel merges them in and
    repaints from the fresh data.
    */
    function applyGradientAction(
        mutate: (gradient: NonNullable<ColorPickerFills['gradient']>) => FillChipGroups | undefined,
        nextStop: () => number
    ): void {
        const fills = host.fills();
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        if (fills?.gradient === undefined) {
            return;
        }
        const chips = mutate(fills.gradient);
        const current = host.fills() ?? fills;
        host.setFills(withChips(current, chips ?? current.chips));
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
    The Gradient tab's stop row: one chip per stop, in painting order, each showing its own colour.
    Clicking one points the shared editor at it, so the whole gradient is authored here.
    */
    function renderStops(): void {
        const fills = host.fills();
        const stops = fills === undefined ? [] : fills.chips.gradientStops;
        stopButtons.length = 0;
        gradientStops.textContent = '';
        gradientStops.hidden = stops.length === 0;
        // The bounds belong to the chips, not the picker: a stop is added or removed only where the
        // app can actually store the result.
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        stopAdd.disabled = fills?.chips.canAddStop !== true;
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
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

    /**
    The app's commit — `Enter` in a numeric field — is the popover's, not this panel's: it only
    repaints.
    */
    function repaint(): void {
        host.paint();
    }

    return {
        row: gradientStops,
        actions: stopActions,
        render: renderStops,
        apply: applyGradientAction,

        sync(): void {
            for (const [index, button] of stopButtons.entries()) {
                const colour = host.state.stopColours.at(index);
                if (colour !== undefined) {
                    button.style.background = colour;
                }
            }
        },

        markActive(index: number): void {
            for (const [position, button] of stopButtons.entries()) {
                button.classList.toggle('is-active', position === index);
            }
        },
    };
}
