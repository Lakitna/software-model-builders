/**
The canvas vocabulary every visual language paints.

`CanvasTokens` is the part all three painters share: the same shipped token *names* (`background`,
`title`, `ink`, the chip trio, `hint`). Each app extends it in its own `styles/types.ts` with the
tokens its geometry needs — the pyramid's `separator`/`notes`, the graph's plot furniture, the
mindsets plane's axes and markers — so `@repo/styles` never absorbs another app's shape.

Shared code reads a *role* through the accessors below instead of assuming a name.
 */

/**
Every visual language paints these: the sheet ground, the title text, ink for hand-drawn work, and
the label chip's ground/border/text plus its hint line.
 */
export interface CanvasTokens {
    background: string;
    title: string;
    /**
    Ink for hand-drawn outlines, frames, leaders and hatch patterns.
    */
    ink: string;
    chip: string;
    chipStroke: string;
    chipText: string;
    hint: string;
}

/**
The sheet ground. Every painter calls it `background`.
 */
export function groundOf(canvas: CanvasTokens): string {
    return canvas.background;
}

/**
The ink: hand-drawn outlines, frames, leaders and hatch patterns. Every painter calls it `ink`.
 */
export function inkOf(canvas: CanvasTokens): string {
    return canvas.ink;
}
