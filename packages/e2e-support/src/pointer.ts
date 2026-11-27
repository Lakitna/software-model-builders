/**
Raw pointer input, in viewport pixels.

Playwright's element `click()` re-checks actionability *after* the mousedown, and every builder
re-renders the canvas inside that handler — so the element Playwright is holding detaches mid-click
and the action times out. `page.mouse` sends real trusted input with no actionability post-checks,
which is also exactly what a user does. Everything below works in viewport pixels.
*/

import type { Locator, Page } from '@playwright/test';

/**
Read a numeric SVG attribute off an element.
*/
export async function numberAttribute(page: Page, selector: string, name: string): Promise<number> {
    const raw = await page.locator(selector).first().getAttribute(name);
    if (raw === null) {
        throw new Error(`${selector} has no attribute ${name}`);
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
        throw new TypeError(`${selector}@${name} is not a number: ${raw}`);
    }
    return value;
}

/**
Drag an element by a viewport-pixel delta with raw mouse input.
*/
export async function dragElement(
    page: Page,
    selector: string,
    delta: { x: number; y: number }
): Promise<void> {
    await mouseDrag(page, await elementCentre(page, selector), delta);
}

/**
 * Click a badge that CSS only reveals on hover (the ✕ remove badges and the legend drag handle).
 *
 * The badges are always in the DOM in edit mode, but the parent must be hovered first so the browser
 * hit-tests the badge rather than whatever sits beneath it.
 */
export async function clickRevealedBadge(
    page: Page,
    hoverSelector: string,
    badgeSelector: string
): Promise<void> {
    await page.locator(hoverSelector).first().hover();
    await mouseClick(page, badgeSelector);
}

/**
 * Drag a track (a range input, or anything with a horizontal extent) from one fraction of its width
 * to another. Fractions, not pixels, because every slider in the suites is laid out differently.
 */
export async function dragRange(
    page: Page,
    locator: Locator,
    from: number,
    to: number
): Promise<void> {
    const box = await locator.boundingBox();
    if (box === null) {
        throw new Error('dragRange: the track has no bounding box');
    }
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * from, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, y, { steps: 4 });
    await page.mouse.up();
}

/**
 * Fail if a point is outside the viewport.
 *
 * Raw mouse input cannot reach past an edge: a drag that ends outside the viewport makes Firefox
 * scroll the page instead, which silently destroys the gesture's frame of reference — `clientY` goes
 * negative, no `pointerup` is ever delivered, and the drag simply "does nothing". An out-of-bounds
 * drag is a broken test, so it throws rather than mis-reporting the app.
 */
function assertInsideViewport(page: Page, point: { x: number; y: number }, what: string): void {
    const viewport = page.viewportSize();
    if (viewport === null) {
        return;
    }
    if (point.x < 0 || point.y < 0 || point.x > viewport.width || point.y > viewport.height) {
        throw new Error(
            `${what} (${String(Math.round(point.x))}, ${String(Math.round(point.y))}) is outside the ` +
                `${String(viewport.width)}x${String(viewport.height)} viewport`
        );
    }
}

/**
Raw pointer drag over the canvas, in viewport pixels.
*/
export async function mouseDrag(
    page: Page,
    start: { x: number; y: number },
    delta: { x: number; y: number }
): Promise<void> {
    const end = { x: start.x + delta.x, y: start.y + delta.y };
    assertInsideViewport(page, start, 'Drag start');
    assertInsideViewport(page, end, 'Drag end');

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // Several intermediate moves so the gesture threshold is crossed the way a real drag does.
    await page.mouse.move(end.x, end.y, { steps: 10 });
    await page.mouse.up();
}

/**
Read a box until two consecutive reads agree, so an in-flight scroll animation cannot mislead us.
*/
async function stableBox(
    page: Page,
    locator: Locator
): Promise<{ x: number; y: number; width: number; height: number } | undefined> {
    let box = (await locator.boundingBox()) ?? undefined;
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const next = (await locator.boundingBox()) ?? undefined;
        if (next === undefined) {
            return;
        }
        if (box?.x === next.x && box.y === next.y) {
            return next;
        }
        box = next;
        await page.waitForTimeout(50);
    }
    return box;
}

/**
 * Bring `locator` inside the viewport by scrolling the window.
 *
 * The page is *window*-scrollable: the document is taller than the viewport, and the canvas container
 * itself never scrolls (its content fits). Playwright's `scrollIntoViewIfNeeded` handles that in
 * Chromium, but for SVG graphics elements it is a no-op in Firefox — and `Element.scrollIntoView`
 * does not move the window for them either. Without this step a click is dispatched below the
 * viewport, no event ever reaches the page, and the click merely looks like it "did nothing".
 */
async function scrollIntoViewport(page: Page, locator: Locator): Promise<void> {
    const viewport = page.viewportSize();
    if (viewport === null) {
        return;
    }

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const box = await locator.boundingBox();
        if (box === null) {
            return;
        }

        const centreX = box.x + box.width / 2;
        const centreY = box.y + box.height / 2;
        const dx = centreX < 0 || centreX > viewport.width ? centreX - viewport.width / 2 : 0;
        const dy = centreY < 0 || centreY > viewport.height ? centreY - viewport.height / 2 : 0;
        if (dx === 0 && dy === 0) {
            return;
        }

        await page.evaluate(
            (delta) => {
                window.scrollBy(delta.dx, delta.dy);
            },
            { dx, dy }
        );
        await page.waitForTimeout(50);
    }
}

/**
 * Centre of an element's box in viewport pixels, guaranteed to be inside the viewport.
 *
 * Throws when the point is still unreachable, so a mis-aimed click fails loudly instead of quietly
 * hitting nothing.
 */
export async function elementCentre(
    page: Page,
    selector: string,
    offset?: { x: number; y: number }
): Promise<{ x: number; y: number }> {
    const locator = page.locator(selector).first();

    await locator.scrollIntoViewIfNeeded();
    await scrollIntoViewport(page, locator);

    const box = await stableBox(page, locator);
    if (box === undefined) {
        throw new Error(`No bounding box for ${selector}`);
    }

    const nudge = offset ?? { x: 0, y: 0 };
    const point = {
        x: box.x + box.width / 2 + nudge.x,
        y: box.y + box.height / 2 + nudge.y,
    };
    assertInsideViewport(page, point, `Cannot click ${selector}:`);

    return point;
}

/**
Click an element with raw mouse input (see the note above).
*/
export async function mouseClick(
    page: Page,
    selector: string,
    offset?: { x: number; y: number }
): Promise<void> {
    const point = await elementCentre(page, selector, offset);
    await page.mouse.click(point.x, point.y);
}
