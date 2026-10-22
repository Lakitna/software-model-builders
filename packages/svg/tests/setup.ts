/**
 * Runs before every contract spec (same idiom as the pyramid app's `tests/unit/setup.ts`,
 * deliberately not shared config — PLAN.md §6.9): the canvas 2D context is unavailable in the
 * `node` environment, so `textWidth()` takes its `length * 8` branch and wrap assertions are
 * exact everywhere.
 */
if (typeof document === 'undefined') {
    const stubDocument = {
        createElement(tag: string): unknown {
            if (tag !== 'canvas') {
                throw new TypeError(
                    `The unit-test DOM stub only supports <canvas>, not <${tag}>. Add a real environment if a module needs more.`
                );
            }
            // The real DOM returns null when a canvas has no 2D context; mirror it exactly.
            // eslint-disable-next-line unicorn/no-null -- textWidth branches on a null context
            return { getContext: () => null };
        },
    };

    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        writable: true,
        value: stubDocument,
    });
}
