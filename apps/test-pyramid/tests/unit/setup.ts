/**
 * Runs before every component spec.
 *
 * `src/render.ts` grabs a 2D canvas context at module scope to measure text, which the
 * `node` test environment cannot provide. Its `textWidth()` already handles a `null`
 * context by returning `text.length * 8`, so installing exactly that keeps the geometry
 * tests deterministic — no DOM implementation, no real font metrics, no snapshots of
 * browser-specific pixel widths.
 */
interface CanvasStub {
    getContext(contextId: string): unknown;
}

if (typeof document === 'undefined') {
    const stubDocument = {
        createElement(tag: string): CanvasStub {
            if (tag !== 'canvas') {
                throw new TypeError(
                    `The unit-test DOM stub only supports <canvas>, not <${tag}>. Add a real environment if a module needs more.`
                );
            }
            // The real DOM returns null when a canvas has no 2D context; mirror it exactly.
            // eslint-disable-next-line unicorn/no-null -- render.ts branches on a null context
            return { getContext: () => null };
        },
    };

    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        writable: true,
        value: stubDocument,
    });
}
