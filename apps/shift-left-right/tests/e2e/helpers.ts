/**
 * Shared setup for the GUI suite.
 *
 * Three facts about this app drive every helper here:
 *
 * 1. **First paint is gated on fonts.** `loadFromHash` awaits `loadStyleFonts` before the first
 *    render, because the layout measures text with canvas metrics. So "the app is up" means the
 *    fonts reported loaded *and* a graph is painted.
 * 2. **The whole SVG is replaced on every render** (`canvasEl.replaceChildren(svg)`). Never cache an
 *    element across an action — re-query it.
 * 3. **Playwright's element `click()` is unreliable on the graph.** The app re-renders inside the
 *    `pointerdown` handler, so the element Playwright is holding detaches mid-click and the action
 *    times out. `page.mouse` sends real trusted input with no actionability post-checks, which is
 *    also exactly what a user does.
 *
 * The context and its page are reused across tests — `reuseContext` in `playwright.config.ts`,
 * because tearing a Firefox window down for every test is what stalls and fails on Windows. That
 * makes the two storage rules here non-negotiable: Playwright resets the page to `about:blank` and
 * clears storage between tests, so isolation is free; and seeding happens **after** the first boot
 * followed by a reload, never through an init script, because an init script outlives the test that
 * registered it and would win for every later test.
 */
import { type Page, expect } from '@playwright/test';

import { RENDER_TIMEOUT_MS, createGotoApp, mouseDrag, numberAttribute } from '@repo/e2e-support';

export {
    RENDER_TIMEOUT_MS,
    STORAGE_KEYS,
    clickRevealedBadge,
    currentHash,
    dragElement,
    elementCentre,
    mouseClick,
    settledHash,
    spyOnClipboardWrites,
    waitForHashChange,
    waitForHashContaining,
} from '@repo/e2e-support';

/**
Open the app with this builder's ready check, settling the URL the same way both apps do. See
`createGotoApp` in `@repo/e2e-support`.
*/
export const gotoApp = createGotoApp(waitForGraph);

export async function waitForGraph(page: Page): Promise<void> {
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    // `RENDER_TIMEOUT_MS`, not the 5 s assertion default: this is the load-sensitive wait of the
    // whole suite (fonts + first paint), and `waitForUrlCurrent` — the very next wait in `gotoApp` —
    // already uses the same budget. Mixing the two is what made a slow boot surface as a bare
    // "element(s) not found". See `agent_memory/tests.md` ("Every boot wait uses RENDER_TIMEOUT_MS").
    await expect(page.locator('#graph-container svg.graph-svg')).toBeVisible({
        timeout: RENDER_TIMEOUT_MS,
    });
    await expect(page.locator('#graph-container .curve-fill').first()).toBeAttached();
}

/**
Apply one of the toolbar presets by its visible name.
*/
export async function applyPreset(
    page: Page,
    name: 'Schematic' | 'Detailed' | 'Empty'
): Promise<void> {
    await page
        .locator('#editor-toolbar select[aria-label="Use preset"]')
        .selectOption({ label: name });
}

/**
 * Open a header dropdown.
 *
 * REQ-Q quarantine: a real `click()` on the header buttons can fail Playwright's actionability
 * checks (see `quarantine.spec.ts`), so the documented workaround is used here.
 */
export async function openHeaderMenu(page: Page, id: 'btn-style' | 'btn-share'): Promise<void> {
    await page.evaluate((elementId) => {
        document.querySelector<HTMLElement>(`#${elementId}`)?.click();
    }, id);
}

/**
The x of a control-point handle, in SVG user units.
*/
export async function handleX(page: Page, index: number): Promise<number> {
    return numberAttribute(page, `.point-handle[data-handle-index="${String(index)}"]`, 'cx');
}

/**
 * Drag the body of the selected curve, i.e. grab it away from its handles.
 *
 * Control-point handles and insert badges sit on the curve and capture the pointer first, so this
 * walks the path until it finds a point where `elementFromPoint` resolves to the curve body itself.
 * Returns false if no such point exists.
 */
export async function isDragCurveBody(
    page: Page,
    curveIndex: number,
    delta: { x: number; y: number }
): Promise<boolean> {
    const start = await page.evaluate((index) => {
        const svg = document.querySelector<SVGSVGElement>('#graph-container svg.graph-svg');
        const body = document.querySelector<SVGPathElement>(
            `[data-curve-move="${CSS.escape(String(index))}"]`
        );
        if (svg === null || body === null) {
            return;
        }

        const box = svg.getBoundingClientRect();
        const viewBox = svg.viewBox.baseVal;
        const scaleX = box.width / (viewBox.width || box.width);
        const scaleY = box.height / (viewBox.height || box.height);
        const total = body.getTotalLength();

        for (let step = 1; step < 40; step += 1) {
            const at = body.getPointAtLength((total * step) / 40);
            const x = box.left + (at.x - viewBox.x) * scaleX;
            const y = box.top + (at.y - viewBox.y) * scaleY;
            const hit = document.elementFromPoint(x, y);
            if (hit !== null && hit.closest('[data-curve-move]') !== null) {
                return { x, y };
            }
        }
    }, curveIndex);

    if (start === undefined) {
        return false;
    }
    await mouseDrag(page, start, delta);
    return true;
}

export async function handleY(page: Page, index: number): Promise<number> {
    return numberAttribute(page, `.point-handle[data-handle-index="${String(index)}"]`, 'cy');
}

/**
 * The x of a phase label. Phase labels sit at the centre of their band, so this is exactly where
 * a snapped point's x must land — which is how the snap requirement is asserted without reaching
 * into the model.
 */
export async function phaseLabelX(page: Page, index: number): Promise<number> {
    return numberAttribute(page, `text[data-phase-index="${String(index)}"]`, 'x');
}

/**
 * Viewport coordinates of a curve's peak, nudged just inside its fill.
 *
 * Every curve's fill reaches down to the baseline, so a point belonging to a lower curve also sits
 * inside the fill of any curve drawn after it — clicking a bounding-box centre therefore selects a
 * neighbour, or nothing. A curve's peak is the one place it is reliably on top.
 */
async function curvePeakPoint(page: Page, index: number): Promise<{ x: number; y: number }> {
    const point = await page.evaluate((curveIndex) => {
        const path = document.querySelector<SVGPathElement>(
            `#graph-container g.curves > g[data-curve-index="${CSS.escape(String(curveIndex))}"] .curve-line`
        );
        const svg = path?.ownerSVGElement ?? undefined;
        if (path === null || svg === undefined) {
            return;
        }

        const total = path.getTotalLength();
        let peak: { x: number; y: number } | undefined;
        for (let step = 0; step <= 60; step += 1) {
            const at = path.getPointAtLength((total * step) / 60);
            // Smallest y is highest on screen.
            if (peak === undefined || at.y < peak.y) {
                peak = { x: at.x, y: at.y };
            }
        }
        if (peak === undefined) {
            return;
        }

        const box = svg.getBoundingClientRect();
        const viewBox = svg.viewBox.baseVal;
        const scaleX = box.width / (viewBox.width || box.width);
        const scaleY = box.height / (viewBox.height || box.height);
        return {
            x: box.left + (peak.x - viewBox.x) * scaleX,
            // Just inside the fill, rather than exactly on its boundary stroke.
            y: box.top + (peak.y - viewBox.y) * scaleY + 4,
        };
    }, index);

    if (point === undefined) {
        throw new Error(`Curve ${String(index)} is not rendered`);
    }
    return point;
}

/**
Select the curve at `index` and wait for its editing overlay.
*/
export async function selectCurve(page: Page, index = 0): Promise<void> {
    const point = await curvePeakPoint(page, index);
    await page.mouse.click(point.x, point.y);
    await expect(page.locator('.editing-ui .point-handle').first()).toBeAttached();
}

/**
The `<input>` of a toolbar checkbox, matched by its visible caption.
*/
export function toolbarCheck(page: Page, caption: string) {
    return page.locator('#editor-toolbar label.tool-check', { hasText: caption }).locator('input');
}

/**
A toolbar button, matched by its title (the toolbar buttons carry no ids).
*/
export function toolbarButton(page: Page, title: string) {
    return page.locator(`#editor-toolbar button[title="${title}"]`);
}

export {
    captureDownloads,
    capturedDownloadCount,
    downloadTriggered,
    type CapturedDownload,
} from './downloads';
