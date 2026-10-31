/**
 * The pyramid editor's mutable state, as one object.
 *
 * `createEditor` owns this object and every extracted module shares it, so a write through `context`
 * is a write the editor sees — there is no second binding to keep in step. Nothing here is derived:
 * it is only what the next pointer event needs to know.
 */

export interface EditorContext {
    /**
    Index of the selected layer, if any (0 is the apex).
    */
    selected: number | undefined;
    /**
    The most recently painted SVG — hit-testing and inline editing resolve against it.
    */
    svg: SVGSVGElement | undefined;
    /**
    The width edge being dragged, while a drag is in progress.
    */
    widthDrag: { edge: number; side: 'left' | 'right' } | undefined;
    /**
    Layer index under the pointer, for the hover outline.
    */
    hoveredLayer: number | undefined;
    /**
    A layer being dragged to a new position in the stack.
    */
    layerDrag: { from: number; insertAt: number; startY: number; started: boolean } | undefined;
}
