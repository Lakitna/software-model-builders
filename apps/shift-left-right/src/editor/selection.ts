/**
 * The graph's selection: which curve (and control point) is selected, the public selection actions,
 * and the delete/nudge edits that operate on it.
 *
 * "Selection" is stored as a curve INDEX, but list mutations shift indices, so the arithmetic lives in
 * `editor/utility.ts` and every mutation site stays a one-liner. The selected-curve overlay itself is
 * drawn by `editor/domain/painting.ts`; this module owns what "selected" means and the commands that
 * read or clear it.
 */

import type { EditorHandlers } from '@repo/ui';

import {
    type GraphModel,
    canRemovePoint,
    didRemoveCurve,
    didRemovePoint,
    didSetPoint,
} from '../model';
import type { EditorContext } from './state';
import { itemAt } from './utility';

export interface SelectionDependencies {
    readonly context: EditorContext;
    readonly host: EditorHandlers<GraphModel>;
    model(): GraphModel;
    render(): void;
}

export interface Selection {
    /**
    Select the curve under a `[data-curve-index]` hit; returns whether the press was consumed.
    */
    didSelectCurve(target: Element): boolean;
    /**
    Drop the selection and repaint.
    */
    clear(): void;
    /**
    Delete the selected point (if any) else the selected curve.
    */
    deleteSelected(): void;
    /**
    Nudge the selected control point by (dx, dy) model units; true if a point was moved.
    */
    didNudge(dx: number, dy: number): boolean;
}

export function createSelection(dependencies: SelectionDependencies): Selection {
    const { context, host } = dependencies;

    /**
    Select the curve a press landed on, repainting only when the selection really changes.
    */
    function didSelectCurve(target: Element): boolean {
        const curveHit = target.closest<SVGElement>('[data-curve-index]');
        if (curveHit === null) {
            return false;
        }
        const index = Number(curveHit.dataset.curveIndex);
        // Repaint only when the selection really changes. `render` replaces the whole SVG, and
        // doing that on a pointerdown that changes nothing detaches the clicked element mid-click
        // and costs a full layout pass for no visible difference.
        if (index !== context.selectedCurve || context.selectedPoint !== undefined) {
            context.selectedCurve = index;
            context.selectedPoint = undefined;
            dependencies.render();
        }
        return true;
    }

    /**
    Empty canvas: drop the selection.
    */
    function clear(): void {
        if (context.selectedCurve === undefined) {
            return;
        }
        context.selectedCurve = undefined;
        context.selectedPoint = undefined;
        dependencies.render();
    }

    function deleteSelected(): void {
        const m = dependencies.model();
        const { selectedCurve, selectedPoint } = context;
        if (selectedPoint !== undefined && selectedCurve !== undefined) {
            const curve = itemAt(m.curves, selectedCurve);
            if (curve && canRemovePoint(curve)) {
                didRemovePoint(m, selectedCurve, curve.points.indexOf(selectedPoint));
                context.selectedPoint = undefined;
                host.onCommit();
                return;
            }
        }
        if (selectedCurve === undefined || !didRemoveCurve(m, selectedCurve)) {
            return;
        }

        context.selectedCurve = undefined;
        context.selectedPoint = undefined;
        host.onCommit();
    }

    function didNudge(dx: number, dy: number): boolean {
        const { selectedCurve, selectedPoint } = context;
        if (selectedPoint === undefined || selectedCurve === undefined) {
            return false;
        }
        const curve = itemAt(dependencies.model().curves, selectedCurve);
        if (curve?.points.includes(selectedPoint) !== true) {
            return false;
        }
        didSetPoint(dependencies.model(), selectedCurve, {
            point: selectedPoint,
            x: selectedPoint.x + dx,
            y: selectedPoint.y + dy,
        });
        host.onCommit();
        return true;
    }

    return { didSelectCurve, clear, deleteSelected, didNudge };
}
