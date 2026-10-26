/**
 * The pyramid editor's mutable state, as one object.
 *
 * `createEditor` keeps its state in `let` bindings; the extracted modules need to read AND write the
 * same state, so the editor hands them these accessors. One object, no copies — a write through
 * `context` is a write to the editor's own binding.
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
    The one open inline editor, so a second edit commits the first.
    */
    activeInline: { commit: () => void } | undefined;
    /**
    A layer being dragged to a new position in the stack.
    */
    layerDrag: { from: number; insertAt: number; startY: number; started: boolean } | undefined;
}
