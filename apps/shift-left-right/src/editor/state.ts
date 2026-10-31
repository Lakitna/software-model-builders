/**
 * The editor's mutable state, as one object.
 *
 * `createEditor` owns this object and every extracted module shares it, so a write through `ctx` is
 * a write the editor sees — there is no second binding to keep in step. Nothing here is derived: it
 * is only what the next pointer event needs to know.
 */

import type { CurvePoint } from '../model';
import type { GraphGeom } from '../render';

export interface EditorContext {
    selectedCurve: number | undefined;
    selectedPoint: CurvePoint | undefined;
    isSnapEnabled: boolean;
    geom: GraphGeom | undefined;
    svg: SVGSVGElement | undefined;
    handlePoints: CurvePoint[];
}
