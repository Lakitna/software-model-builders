/**
 * The editor's mutable state, as one object.
 *
 * `createEditor` keeps its state in `let` bindings (a module-level reassignment from a function
 * would trip `unicorn/no-top-level-assignment-in-function`); the extracted modules need to read AND
 * write that same state, so the editor hands them these accessors. One object, no copies — a write
 * through `ctx` is a write to the editor's own binding.
 */

import type { GraphGeom } from '../render';
import type { CurvePoint } from '../model';

export interface EditorContext {
    selectedCurve: number | undefined;
    selectedPoint: CurvePoint | undefined;
    isSnapEnabled: boolean;
    geom: GraphGeom | undefined;
    svg: SVGSVGElement | undefined;
    handlePoints: CurvePoint[];
}
