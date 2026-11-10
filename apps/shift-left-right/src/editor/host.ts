/**
 * The graph editor's public interfaces: what the host must provide, and what the editor hands back.
 *
 * Kept out of `editor.ts` so the entry stays within its wiring budget; re-exported there so consumers
 * keep importing them from `./editor`.
 */

import type { GraphModel } from '../model';

export interface EditorHost {
    getModel(): GraphModel;
    /**
    Replace the whole model (preset application). The host pushes history + re-renders.
    */
    replaceModel(next: GraphModel): void;
    /**
    A finished change: push to history, re-render everything, sync URL.
    */
    onCommit(): void;
    /**
    An in-progress change (dragging, live color): sync the URL only.
    */
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface GraphEditor {
    render(): void;
    deleteSelected(): void;
    clearSelection(): void;
    /**
    Nudge the selected control point by (dx, dy) model units; true if a point was moved.
    */
    nudge(dx: number, dy: number): boolean;
}
