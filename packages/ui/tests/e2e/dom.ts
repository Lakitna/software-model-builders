/**
 * A required lookup for a harness page: the page fails loudly when its markup drifts, instead of a
 * spec failing later with a confusing "locator not found".
 *
 * Browser-side only — it deliberately imports nothing, so every harness page can inline it.
 */
export function required<T extends Element>(
    selector: string,
    isExpected: (element: Element) => element is T
): T {
    const element = document.querySelector(selector);
    if (element === null || !isExpected(element)) {
        throw new TypeError(`the harness page has no ${selector}`);
    }
    return element;
}
