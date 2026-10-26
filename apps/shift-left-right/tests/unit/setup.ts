/**
 * Runs before every component spec.
 *
 * `src/render` wraps text with `wrapToWidth` from `@repo/svg`, which measures with a 2D canvas
 * context (`document.createElement('canvas').getContext('2d')`). The `node` test environment has
 * no DOM, so this installs the smallest stub that satisfies the measurement helper: a `canvas`
 * whose `getContext` returns `null`, which the text helper already handles by falling back to
 * `length * 8`. That keeps every layout number in `render.test.ts` exact instead of
 * font-dependent, with no jsdom/happy-dom dependency.
 *
 * The stub throws for any other element: if a module under test starts needing real DOM, that is a
 * signal to move the test to the Playwright tier rather than to grow this object.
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
            // eslint-disable-next-line unicorn/no-null -- the text helper branches on a null context
            return { getContext: () => null };
        },
    };

    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        writable: true,
        value: stubDocument,
    });
}
