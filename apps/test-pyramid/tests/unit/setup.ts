/**
 * Runs before every component spec.
 *
 * Text measurement lives in `@repo/svg` (`text.ts`), which creates a canvas 2D context on the first
 * `textWidth()` call — something the `node` test environment cannot provide. `textWidth()` already
 * handles a `null` context by returning `text.length * 8`, so installing exactly that keeps the
 * geometry tests deterministic — no DOM implementation, no real font metrics, no snapshots of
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
            // eslint-disable-next-line unicorn/no-null -- textWidth() branches on a null context
            return { getContext: () => null };
        },
    };

    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        writable: true,
        value: stubDocument,
    });
}
