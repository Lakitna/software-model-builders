/**
 * The mindsets selection: what is selected, the fill "draft" the colour picker edits, and the
 * selection commands (clear, delete, nudge).
 *
 * The picker edits a live draft object separate from the model, so a press that dismisses it commits
 * the in-flight choice to whatever the draft was taken from — not to whatever is selected by then.
 * The overlay itself is drawn by `renderSheet`; this module owns what "selected" means.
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
import { regionColor } from '../styles';
import { markerDraft, markerFills, presetsForStyle, toMutable } from './domain/marker';
import { markerDefault, sheetOf, style, type MindsetsState } from './state';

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

    /**
    Whether the current draft carries an edit the author made. A draft rebuilt for a new target is
    pristine, and the dismissal commit that follows a press on another region must not persist it:
    the picker's live `onInput` already saved the edit that was actually made.
    */
    let isDraftDirty = false;

    /**
    The chrome the current draft was seeded from. A style or theme switch repaints the sheet without
    replacing the model, so the entry's identity check cannot see it; these two values let
    `syncChrome` notice the change the undo path cannot.
    */
    let renderedStyleId = style().id;
    let isRenderedDark = isDarkMode();

    /**
    Whether the picker's draft still has a target in the model. The false result is the reachable one
    today: `deleteSelected` removes the target before `syncDraft` runs, so the draft rebuilds rather
    than editing a gone target. A true result — a live target with the picker still open — has no
    live caller, so the preservation it enables is defensive and unpinned.
    */
    function hasDraftTarget(): boolean {
        const { draftTarget } = state;
        const current = dependencies.model();
        return draftTarget.marker === undefined
            ? draftTarget.region !== undefined &&
                  current.regions.some((region) => region.id === draftTarget.region)
            : current.markers.some((marker) => marker.id === draftTarget.marker);
    }

    /**
    The picker edits a live object; a region with no override starts from the colour the style would
    have painted, so opening the picker never changes the sheet by itself.
    */
    function syncDraft(): void {
        // The false half is the reachable one: `deleteSelected` deletes the target before calling
        // here, so the rebuild below runs and `syncToolbar` closes the picker. Every other caller
        // follows a pointer that already closed it (the document-capture `pointerdown`). The true
        // half — a live target with the picker open — has no live caller today, so it is defensive
        // and unpinned; the keep-or-delete decision is filed with the analyzer.
        if (state.draft !== undefined && colorPicker.isOpen() && hasDraftTarget()) {
            return;
        }
        state.draftTarget = state.selected;
        isDraftDirty = false;
        const current = dependencies.model();
        state.draft = undefined;
        if (state.selected.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === state.selected.marker);
            state.draft =
                marker?.fill === undefined
                    ? { color: markerDefault(current, marker) }
                    : markerDraft(marker.fill);
            return;
        }
        if (state.selected.region === undefined) {
            return;
        }
        const index = current.regions.findIndex((entry) => entry.id === state.selected.region);
        const region = current.regions.at(index);
        if (region === undefined || index === -1) {
            return;
        }
        const override = current.fills?.[region.id];
        state.draft =
            override === undefined
                ? { color: regionColor(style(), index, isDarkMode()) }
                : toMutable(override);
    }

    /**
    Resync a pristine draft when the chrome that seeds it changes. A style or theme switch keeps the
    model object, so it reaches `render` without tripping the entry's identity check; an in-flight
    edit (or an open picker) is left alone and only the chrome signature is recorded.
    */
    function syncChrome(): void {
        const styleId = style().id;
        const isDark = isDarkMode();
        if (styleId === renderedStyleId && isDark === isRenderedDark) {
            return;
        }
        renderedStyleId = styleId;
        isRenderedDark = isDark;
        if (isDraftDirty || colorPicker.isOpen()) {
            return;
        }
        syncDraft();
    }

    function writeDraft(): void {
        if (!isDraftDirty || state.draft === undefined) {
            return;
        }
        const current = dependencies.model();
        // Written to the thing the draft was taken from, not to whatever is selected by the time the
        // picker commits — a dismissing press may have changed the selection.
        if (state.draftTarget.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === state.draftTarget.marker);
            if (marker !== undefined) {
                marker.fill = { ...state.draft };
            }
            return;
        }
        if (state.draftTarget.region !== undefined) {
            current.fills = {
                ...current.fills,
                [state.draftTarget.region]: { ...state.draft },
            };
        }
    }

    function selectedIndex(): number {
        const current = dependencies.model();
        if (state.selected.marker !== undefined) {
            return current.markers.findIndex((marker) => marker.id === state.selected.marker);
        }
        return state.selected.region === undefined
            ? 0
            : current.regions.findIndex((region) => region.id === state.selected.region);
    }

    function select(next: { marker?: string; region?: string }): void {
        // An armed arrow waits for the next press on the sheet, but it belongs to the selection it
        // was armed from: any selection change abandons it, so `Escape` (`clearSelection`) and a
        // press on the empty sheet both disarm it.
        state.armedLeader = undefined;
        if (state.selected.marker === next.marker && state.selected.region === next.region) {
            return;
        }
        state.selected = next;
        syncDraft();
        dependencies.render();
    }

    const shapeFill = createShapeFillControls<MutableShapeFill>({
        shape: () => state.draft,
        fills: () => (state.draftTarget.marker === undefined ? style().fills : markerFills()),
        index: () => selectedIndex(),
        ink: () => style().canvas[isDarkMode() ? 'dark' : 'light'].ink,
        repaint: () => {
            // The picker mutates the draft, so a canvas repaint has to write it first: rendering
            // from the model alone would keep painting the fill the author just replaced.
            isDraftDirty = true;
            writeDraft();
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
                isDraftDirty = true;
                writeDraft();
                dependencies.render();
            },
            stop: () => {
                isDraftDirty = true;
                writeDraft();
                dependencies.render();
            },
            hatch: () => {
                isDraftDirty = true;
                writeDraft();
                dependencies.render();
            },
            solid: () => {
                isDraftDirty = true;
                writeDraft();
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
                !isDraftDirty &&
                state.draft !== undefined &&
                hex === shapeFill.seed() &&
                alpha === shapeFill.opacity()
            ) {
                return;
            }
            shapeFill.onInput(hex, alpha);
            writeDraft();
            dependencies.render();
        },
        onChange: () => {
            shapeFill.onChange();
            writeDraft();
            dependencies.onCommit();
        },
    });
    colorPicker.element.hidden = true;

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
        syncDraft();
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
