/**
 * The pyramid editor's public interfaces: what the host must provide, and what the editor hands back.
 *
 * Kept out of `editor.ts` so the entry stays within its wiring budget; re-exported there so consumers
 * keep importing them from `./editor`.
 */

import type { PyramidModel } from '../model';

export interface EditorHost {
    getModel(): PyramidModel;
    /**
    A finished change: push to history, re-render everything, sync URL.
    */
    onCommit(): void;
    /**
    An in-progress change (dragging, live typing): sync the URL only.
    */
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface PyramidEditor {
    /**
    Rebuild canvas, selection UI and toolbar from the current model.
    */
    render(): void;
    didDeleteSelected(): boolean;
    clearSelection(): void;
}
