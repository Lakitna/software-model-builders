/**
 * The mindsets selection: what is selected and the selection commands (clear, delete, nudge).
 *
 * The picker edits a live draft object separate from the model (`./draft`), so a press that dismisses
 * it commits the in-flight choice to whatever the draft was taken from — not to whatever is selected
 * by then. The overlay itself is drawn by `renderSheet`; this module owns what "selected" means.
 */

import { MAX_OPACITY, MIN_OPACITY, type MutableShapeFill } from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import {
    createColorPicker,
    createShapeFillControls,
    type ColorPicker,
    type ShapeFillControls,
} from '@repo/ui';

import type { MindsetsModel } from '../model';
import { clampMarkerAt } from '../render/marker-layout';
import { markerFills, presetsForStyle } from './domain/marker';
import { createDraft } from './draft';
import { sheetOf, style, type MindsetsState } from './state';

export interface SelectionDependencies {
    readonly state: MindsetsState;
    model(): MindsetsModel;
    render(): void;
    onLive(): void;
    onCommit(): void;
}

export interface MindsetsSelection {
    readonly colorPicker: ColorPicker;
    readonly shapeFill: ShapeFillControls;
    readonly select: (next: { marker?: string; region?: string }) => void;
    readonly syncDraft: () => void;
    readonly syncChrome: () => void;
    readonly clearSelection: () => void;
    readonly hasSelectedMarker: () => boolean;
    readonly deleteSelected: () => void;
    readonly nudge: (deltaX: number, deltaY: number) => void;
}

export function createSelection(dependencies: SelectionDependencies): MindsetsSelection {
    const { state } = dependencies;
    const draft = createDraft(state, () => dependencies.model());

    function select(next: { marker?: string; region?: string }): void {
        // An armed arrow waits for the next press on the sheet, but it belongs to the selection it
        // was armed from: any selection change abandons it, so `Escape` (`clearSelection`) and a
        // press on the empty sheet both disarm it.
        state.armedLeader = undefined;
        if (state.selected.marker === next.marker && state.selected.region === next.region) {
            return;
        }
        state.selected = next;
        draft.syncDraft();
        dependencies.render();
    }

    const shapeFill = createShapeFillControls<MutableShapeFill>({
        shape: () => state.draft,
        fills: () => (state.draftTarget.marker === undefined ? style().fills : markerFills()),
        index: () => draft.selectedIndex(),
        ink: () => style().canvas[isDarkMode() ? 'dark' : 'light'].ink,
        repaint: () => {
            // The picker mutates the draft, so a canvas repaint has to write it first: rendering
            // from the model alone would keep painting the fill the author just replaced.
            draft.markDirty();
            draft.writeDraft();
            dependencies.render();
        },
        onLive: () => {
            dependencies.onLive();
        },
        defaultOpacity: 1,
        opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
        solidLabel: 'Colour',
        patch: {
            opacity: () => {
                draft.markDirty();
                draft.writeDraft();
                dependencies.render();
            },
            stop: () => {
                draft.markDirty();
                draft.writeDraft();
                dependencies.render();
            },
            hatch: () => {
                draft.markDirty();
                draft.writeDraft();
                dependencies.render();
            },
            solid: () => {
                draft.markDirty();
                draft.writeDraft();
                dependencies.render();
            },
        },
    });

    const colorPicker: ColorPicker = createColorPicker({
        ariaLabel: 'Colour',
        value: '#000000',
        alpha: {
            min: MIN_OPACITY,
            max: MAX_OPACITY,
            read: () => shapeFill.opacity(),
        },
        presets: presetsForStyle(),
        isEditableTarget: (target) =>
            target instanceof Element && target.closest('[data-edit-field]') !== null,
        onInput: (hex, alpha) => {
            // A preset reports through `afterEdit` even when it picks the shape's own seed. On a
            // pristine draft that re-apply would mark it dirty and write the seed as an authored
            // override, so it is ignored. The untouched `Enter` is already suppressed by the shared
            // `applyText`; this guard remains for `onPreset`.
            if (
                !draft.isDirty() &&
                state.draft !== undefined &&
                hex === shapeFill.seed() &&
                alpha === shapeFill.opacity()
            ) {
                return;
            }
            shapeFill.onInput(hex, alpha);
            draft.writeDraft();
            dependencies.render();
        },
        onChange: () => {
            shapeFill.onChange();
            draft.writeDraft();
            dependencies.onCommit();
        },
    });
    colorPicker.element.hidden = true;

    function syncDraft(): void {
        draft.syncDraft();
    }

    function syncChrome(): void {
        draft.syncChrome(colorPicker.isOpen());
    }

    function clearSelection(): void {
        if (state.selected.marker === undefined && state.selected.region === undefined) {
            return;
        }
        select({});
    }

    function hasSelectedMarker(): boolean {
        return state.selected.marker !== undefined;
    }

    function deleteSelected(): void {
        if (state.selected.marker === undefined) {
            return;
        }
        const { marker: id } = state.selected;
        const current = dependencies.model();
        if (current.markers.every((marker) => marker.id !== id)) {
            return;
        }
        current.markers = current.markers.filter((marker) => marker.id !== id);
        // Deletion clears the selection directly, so it must disarm the arrow too: an armed past the
        // deleted marker would otherwise commit a no-op on the next sheet press.
        state.armedLeader = undefined;
        state.selected = {};
        draft.syncDraft();
        dependencies.onCommit();
    }

    function nudge(deltaX: number, deltaY: number): void {
        if (state.selected.marker === undefined) {
            return;
        }
        const marker = dependencies
            .model()
            .markers.find((entry) => entry.id === state.selected.marker);
        if (marker === undefined) {
            return;
        }
        const current = dependencies.model();
        const index = current.markers.findIndex((entry) => entry.id === marker.id);
        const layout = sheetOf(current);
        marker.at = clampMarkerAt(
            {
                x: marker.at.x + deltaX,
                // The y axis is logarithmic, so a nudge is a factor, not a sum.
                y: marker.at.y * (deltaY >= 0 ? 1.1 : 1 / 1.1) ** Math.abs(deltaY),
            },
            marker,
            {
                model: current,
                style: style(),
                isDark: isDarkMode(),
                plot: layout.plot,
                bounds: layout,
                index,
            }
        );
        dependencies.render();
    }

    return {
        colorPicker,
        shapeFill,
        select,
        syncDraft,
        syncChrome,
        clearSelection,
        hasSelectedMarker,
        deleteSelected,
        nudge,
    };
}
