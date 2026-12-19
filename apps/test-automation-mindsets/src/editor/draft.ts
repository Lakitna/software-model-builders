/**
 * The mindsets editor's fill "draft": the live object the colour picker edits, separate from the
 * model.
 *
 * The picker commits on the press that dismisses it, so the draft remembers what it was taken from
 * and the commit lands on that target — not on whatever is selected by then.
 */

import { isDarkMode } from '@repo/theme';

import type { MindsetsModel } from '../model';
import { regionColor } from '../styles';
import { markerDraft, toMutable } from './domain/marker';
import { markerDefault, style, type MindsetsState } from './state';

export interface Draft {
    readonly syncDraft: () => void;
    readonly syncChrome: (isPickerOpen?: boolean) => void;
    readonly writeDraft: () => void;
    readonly markDirty: () => void;
    readonly isDirty: () => boolean;
    readonly selectedIndex: () => number;
}

export function createDraft(state: MindsetsState, model: () => MindsetsModel): Draft {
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
    The picker edits a live object; a region with no override starts from the colour the style would
    have painted, so opening the picker never changes the sheet by itself.
    */
    function syncDraft(): void {
        state.draftTarget = state.selected;
        isDraftDirty = false;
        const current = model();
        state.draft = undefined;
        if (state.selected.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === state.selected.marker);
            if (marker === undefined) {
                state.draft = { color: markerDefault(current, marker) };
                return;
            }
            const { fill } = marker;
            state.draft =
                fill === undefined ? { color: markerDefault(current, marker) } : markerDraft(fill);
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
        const override = current.fills === undefined ? undefined : current.fills[region.id];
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
    function syncChrome(isPickerOpen = false): void {
        const styleId = style().id;
        const isDark = isDarkMode();
        if (styleId === renderedStyleId && isDark === isRenderedDark) {
            return;
        }
        renderedStyleId = styleId;
        isRenderedDark = isDark;
        if (isDraftDirty || isPickerOpen) {
            return;
        }
        syncDraft();
    }

    function writeDraft(): void {
        if (!isDraftDirty || state.draft === undefined) {
            return;
        }
        const current = model();
        // Written to the thing the draft was taken from, not to whatever is selected by the time the
        // picker commits — a dismissing press may have changed the selection.
        if (state.draftTarget.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === state.draftTarget.marker);
            if (marker !== undefined) {
                marker.fill = structuredClone(state.draft);
            }
            return;
        }
        if (state.draftTarget.region === undefined) {
            return;
        }
        const existing = current.fills;
        const draft = structuredClone(state.draft);
        current.fills =
            existing === undefined
                ? { [state.draftTarget.region]: draft }
                : Object.assign(structuredClone(existing), {
                      [state.draftTarget.region]: draft,
                  });
    }

    function markDirty(): void {
        isDraftDirty = true;
    }

    function isDirty(): boolean {
        return isDraftDirty;
    }

    function selectedIndex(): number {
        const current = model();
        if (state.selected.marker !== undefined) {
            return current.markers.findIndex((marker) => marker.id === state.selected.marker);
        }
        return state.selected.region === undefined
            ? 0
            : current.regions.findIndex((region) => region.id === state.selected.region);
    }

    return { syncDraft, syncChrome, writeDraft, markDirty, isDirty, selectedIndex };
}
