/**
 * Small DOM helpers shared by the pyramid editor's modules.
 */

/**
 * Resolve the element under the cursor from coordinates.
 *
 * The DOM under the canvas is rebuilt whenever an edit commits, so an event's original target may
 * already be detached — hit-testing has to start from the point, not from `event.target`.
 */
export function hitElement(event: MouseEvent): Element | null {
    return document.elementFromPoint(event.clientX, event.clientY);
}

/**
The `data-*` value on an element, or undefined when the attribute is absent.
*/
export function dataValue(element: Element, key: string): string | undefined {
    return element instanceof HTMLElement || element instanceof SVGElement
        ? element.dataset[key]
        : undefined;
}
