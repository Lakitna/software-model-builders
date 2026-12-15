/**
 * The pyramid editor's public interface: what the editor hands back.
 *
 * Kept out of `editor.ts` so the entry stays within its wiring budget; re-exported there so consumers
 * keep importing it from `./editor`.
 */

import type { EditableApp } from '@repo/ui';

export interface PyramidEditor extends EditableApp {
    didDeleteSelected(): boolean;
}
