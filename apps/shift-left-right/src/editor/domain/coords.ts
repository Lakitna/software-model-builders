/**
 * Map a client-space pointer position to model coordinates.
 *
 * The canvas is proportional but not 1:1, so the offset has to go through the SVG's own rect and the
 * layout's width/height. Shared by the gesture modules that need to place a point under the cursor.
 */

import type { CurvePoint } from '../../model';
import type { EditorContext } from '../state';

export function svgPointToModel(
    context: EditorContext,
    clientX: number,
    clientY: number
): CurvePoint | undefined {
    if (context.svg === undefined || context.geom === undefined) {
        return undefined;
    }
    const rect = context.svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
        return undefined;
    }
    const ux = (clientX - rect.left) * (context.geom.width / rect.width);
    const uy = (clientY - rect.top) * (context.geom.height / rect.height);
    return context.geom.fromPx(ux, uy);
}
