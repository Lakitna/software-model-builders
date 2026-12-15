/**
 * The graph editor's public interface: what the editor hands back.
 *
 * Kept out of `editor.ts` so the entry stays within its wiring budget; re-exported there so consumers
 * keep importing it from `./editor`.
 */

import type { EditableApp } from '@repo/ui';

export interface GraphEditor extends EditableApp {
    deleteSelected(): void;
    /**
    Nudge the selected control point by (dx, dy) model units; true if a point was moved.
    */
    nudge(dx: number, dy: number): boolean;
}
