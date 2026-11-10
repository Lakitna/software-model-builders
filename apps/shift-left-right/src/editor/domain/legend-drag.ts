/**
 * Dragging a legend row to reorder the curves.
 *
 * The row under the pointer follows it, the rows it passes slide out of the way, and releasing in a
 * new slot splices the model. Display slots run front-to-back while the model array runs
 * back-to-front, so the insert is expressed in reversed coordinates. A release that never moved is
 * not a reorder — the row's drag handle shares the row with its ✕ and its editable text.
 *
 * Moved out of `editor/pointer.ts`, which keeps every hit test: this file is handed a curve index
 * that a hit test already resolved.
 */

import { startGesture } from '@repo/ui';
import type { EditorHost } from '../../editor';
import { type GraphModel, didReorderCurve } from '../../model';
import type { EditorContext } from '../state';
import { afterMove, itemAt } from '../utility';

export interface LegendDragOptions {
    readonly context: EditorContext;
    readonly host: EditorHost;
    model(): GraphModel;
}

export interface LegendDrag {
    start(curveIndex: number, event: PointerEvent): void;
}

export function createLegendDrag(options: LegendDragOptions): LegendDrag {
    const { context, host } = options;

    return { start };

    function start(curveIndex: number, event: PointerEvent): void {
        if (context.svg === undefined || context.geom === undefined) {
            return;
        }
        const currentSvg = context.svg;
        const blocks = [...currentSvg.querySelectorAll<SVGGElement>('.legend-block')];
        // Display slot of the dragged curve (blocks are rendered front-most first).
        const index = blocks.findIndex((b) => Number(b.dataset.curveIndex) === curveIndex);
        const dragged = itemAt(blocks, index);
        if (dragged === undefined) {
            return;
        }
        // Only the row being dragged keeps its hover affordances; others stop reacting mid-drag.
        currentSvg.classList.add('legend-dragging');

        // SVG renders 1:1 inside the canvas, so layout units equal CSS pixels here.
        const tops = context.geom.legendRows.map((row) => row.top);
        // Preview shift for neighbours equals the dragged row's own slot size.
        const shiftPx = Math.max(1, context.geom.legendRows[index].height);

        const startY = event.clientY;
        let currentTarget = index;

        // Cumulative pointer distance against each crossed boundary of the original stack: to land
        // k slots away the dragged row must travel the summed pitch between those slots.
        const targetFor = (clientY: number): number => {
            const dy = clientY - startY;
            let t = index;
            if (dy > 0) {
                while (t < tops.length - 1 && dy >= tops[t + 1] - tops[index]) {
                    t += 1;
                }
            } else if (dy < 0) {
                while (t > 0 && -dy >= tops[index] - tops[t - 1]) {
                    t -= 1;
                }
            }
            return t;
        };

        // Shift the untouched rows out of the dragged row's slot while the pointer is over it.
        const applyPreview = (targetIndex: number): void => {
            if (targetIndex === currentTarget) {
                return;
            }
            currentTarget = targetIndex;
            for (const [index_, block] of blocks.entries()) {
                if (index_ === index) {
                    continue;
                }
                let shift = 0;
                if (index < targetIndex && index_ > index && index_ <= targetIndex) {
                    shift = -1;
                }
                if (index > targetIndex && index_ >= targetIndex && index_ < index) {
                    shift = 1;
                }
                block.style.transform =
                    shift === 0 ? '' : `translateY(${String(shift * shiftPx)}px)`;
            }
        };

        const resetPreview = (): void => {
            dragged.style.transform = '';
            dragged.classList.remove('dragging');
            for (const block of blocks) {
                if (block !== dragged) {
                    block.style.transform = '';
                }
            }
            currentSvg.classList.remove('legend-dragging');
        };

        startGesture(event, {
            threshold: 4,
            onMove: (state) => {
                dragged.style.transform = `translateY(${String(state.dy)}px)`;
                dragged.classList.add('dragging');
                applyPreview(targetFor(state.event.clientY));
            },
            onEnd: (state) => {
                resetPreview();
                if (!state.hasMoved) {
                    return;
                }
                const targetSlot = targetFor(state.event.clientY);
                if (targetSlot === index) {
                    return;
                }
                // Display slots run front-to-back; the model array runs back-to-front, so moving a
                // curve to display slot `targetSlot` is an insert-before in reversed coordinates.
                const n = blocks.length;
                const from = n - 1 - index;
                const to = n - 1 - targetSlot;
                if (!didReorderCurve(options.model(), from, to)) {
                    return;
                }

                // Keep selection glued to the same curve after the splice.
                context.selectedCurve = afterMove(context.selectedCurve, from, to);
                host.onCommit();
            },
        });
        event.preventDefault();
    }
}
