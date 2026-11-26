/**
 * The mindsets toolbar: history + preset, the marker controls, the colour trigger and the two view
 * toggles. Rebuilt once; `syncToolbar` follows the model and the selection on every render.
 *
 * Moved out of the editor monolith. The view toggles live in the payload, so a shared link
 * reproduces the sheet its author was reading, and an export can never disagree with the screen.
 */

import {
    type ColorPicker,
    type ShapeFillControls,
    createPresetPicker,
    createToolbar,
    makeElement,
} from '@repo/ui';
import type { PresetSwatch } from '@repo/styles';
import type { ColorPickerFills } from '@repo/ui';

import { PRESETS, type MindsetsModel, createPresetModel, setView, viewOf } from '../model';
import type { EditorHandlers } from '@repo/ui';
import type { MindsetsState } from './state';

export interface ToolbarDependencies {
    readonly toolbar: HTMLElement;
    readonly state: MindsetsState;
    readonly handlers: EditorHandlers<MindsetsModel>;
    readonly colorPicker: ColorPicker;
    readonly shapeFill: ShapeFillControls;
    model(): MindsetsModel;
    presetsForStyle(): PresetSwatch[];
    markerPickerFills(fills: ColorPickerFills | undefined): ColorPickerFills | undefined;
    armPlacement(): void;
    deleteSelected(): void;
    select(next: { marker?: string; region?: string }): void;
}

export interface Toolbar {
    readonly syncToolbar: () => void;
}

/**
A toolbar checkbox: the label is the click target, and the input is exposed so a repaint can follow
the model rather than the last click.
*/
interface ToggleControl {
    readonly element: HTMLLabelElement;
    readonly input: HTMLInputElement;
}

function checkbox(
    label: string,
    isChecked: boolean,
    onChange: (isNowChecked: boolean) => void
): ToggleControl {
    const wrapper = makeElement('label', 'field field-inline');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = isChecked;
    input.addEventListener('change', () => {
        onChange(input.checked);
    });
    const text = makeElement('span', '');
    text.textContent = label;
    wrapper.append(input, text);
    return { element: wrapper, input };
}

function divider(): HTMLSpanElement {
    const span = makeElement('span', 'divider');
    span.setAttribute('aria-hidden', 'true');
    return span;
}

export function createToolbarSection(dependencies: ToolbarDependencies): Toolbar {
    const { state, handlers, colorPicker, shapeFill } = dependencies;

    // The two view toggles live in the payload, so a shared link reproduces the sheet its author was
    // reading — and so an export can never disagree with the screen.
    const avoidToggle = checkbox(
        'Show avoid zones',
        viewOf(dependencies.model()).avoidZones,
        (isChecked) => {
            setView(dependencies.model(), { avoidZones: isChecked });
            handlers.onCommit();
        }
    );
    const labelToggle = checkbox(
        'Show region labels',
        viewOf(dependencies.model()).regionLabels,
        (isChecked) => {
            setView(dependencies.model(), { regionLabels: isChecked });
            handlers.onCommit();
        }
    );
    const placementButton = makeElement('button', {
        label: 'Add marker',
        title: 'Place a marker: the next press on the chart puts it there',
        onClick: () => {
            dependencies.armPlacement();
        },
    });
    const removalButton = makeElement('button', {
        label: 'Remove',
        title: 'Remove the selected marker',
        onClick: () => {
            dependencies.deleteSelected();
        },
    });
    removalButton.disabled = true;
    placementButton.classList.add('tool');
    removalButton.classList.add('tool');

    const presetPicker = createPresetPicker({
        presets: PRESETS.map((preset) => ({ name: preset.name })),
        title: 'Replace the whole model with a preset',
        placeholder: 'Use preset',
        onPick: (index) => {
            // The preset pick resets the selection through `select`: a preset replaces every marker,
            // so an armed arrow cannot survive the swap.
            dependencies.select({});
            handlers.replaceModel(createPresetModel(index));
        },
    });

    // Order: history | preset | marker controls (with the contextual colour trigger beside them) |
    // view toggles. The same groups, in the same order, in every builder.
    const toolbar = createToolbar({
        element: dependencies.toolbar,
        history: handlers,
        preset: presetPicker,
    });
    toolbar.append(
        divider(),
        placementButton,
        removalButton,
        colorPicker.element,
        divider(),
        avoidToggle.element,
        labelToggle.element
    );

    function syncToolbar(): void {
        toolbar.sync();
        // Undo can change the view, so the boxes follow the model rather than their last click.
        const view = viewOf(dependencies.model());
        avoidToggle.input.checked = view.avoidZones;
        labelToggle.input.checked = view.regionLabels;
        removalButton.disabled = state.selected.marker === undefined;
        placementButton.setAttribute('aria-pressed', String(state.isArmed));
        placementButton.classList.toggle('active', state.isArmed);
        if (state.draft === undefined) {
            colorPicker.element.hidden = true;
            colorPicker.close();
            return;
        }
        colorPicker.element.hidden = false;
        colorPicker.setFills(
            state.selected.marker === undefined
                ? shapeFill.fills()
                : dependencies.markerPickerFills(shapeFill.fills())
        );
        colorPicker.setValue(shapeFill.seed());
        colorPicker.setPresets(dependencies.presetsForStyle());
        colorPicker.element.setAttribute('aria-label', shapeFill.label());
    }

    return { syncToolbar };
}
