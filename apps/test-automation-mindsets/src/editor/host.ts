/**
 * The mindsets editor's public interfaces, kept out of `editor.ts` so the entry stays a thin wiring
 * module; re-exported there so consumers keep importing them from `./editor`.
 */

import type { EditableApp } from '@repo/ui';

export interface EditorDom {
    readonly canvas: HTMLElement;
    readonly toolbar: HTMLElement;
}

export interface MindsetsEditor extends EditableApp {
    /**
    Arm the next canvas press as "place a marker here".
    */
    armPlacement(): void;
    /**
    Whether a marker is selected — the shell asks before it swallows an arrow key.
    */
    hasSelectedMarker(): boolean;
    /**
    Move the selected marker by one step, in percent across and log steps up.
    */
    nudge(deltaX: number, deltaY: number): void;
    /**
    Remove the selected marker.
    */
    deleteSelected(): void;
}

export type Warn = (message: string) => void;
