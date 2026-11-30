/**
REQ-app-tam-19 — a region can be painted with a custom hatch, in any style, and it paints at the
alpha the colour picker stored.
*
 * The style's own recipe decides what it paints by default; a hatch the author picks has to reach
 * the sheet in every one of them, including the styles whose own fill mode is solid.
*/
import { expect, test, type Page } from '@playwright/test';
import { pickAlpha } from '@repo/e2e-support';
import { STYLE_MENU } from '@repo/styles';

import { gotoApp, sheet } from './helpers';

/**
A deliberate subset: these four exercise every fill mode.
*/
const FILL_STYLES = STYLE_MENU.filter((id) =>
    ['classic', 'draftsman', 'contrast', 'toon'].includes(id)
);

/**
A pressable point inside a region: scan the sheet until the topmost element there is that region's
path. A region's bounding-box centre can fall outside its own wedge, and its label covers part of it.
*/
async function pressablePoint(page: Page, regionId: string): Promise<{ x: number; y: number }> {
    const point = await page.evaluate((id: string) => {
        const svg = document.querySelector('#test-automation-mindsets-container svg');
        if (svg === null) {
            return;
        }
        const selector = `[data-region="${id}"]`;
        const box = svg.getBoundingClientRect();
        for (let row = 1; row < 20; row += 1) {
            for (let column = 1; column < 20; column += 1) {
                const x = box.x + (box.width * column) / 20;
                const y = box.y + (box.height * row) / 20;
                // Matched by selector: this body is serialized into the page, so it must not lean
                // on the test runner's globals or on a typed element class.
                if (document.elementFromPoint(x, y)?.matches(selector) === true) {
                    return { x, y };
                }
            }
        }
    }, regionId);
    if (point === undefined) {
        throw new Error(`no pressable point found inside ${regionId}`);
    }
    return point;
}

for (const styleId of FILL_STYLES) {
    test(`REQ-app-tam-19 a region takes a custom hatch (${styleId})`, async ({ page }) => {
        await gotoApp(page, { storage: { 'model-builders:style': styleId } });

        const point = await pressablePoint(page, 'cherry-pick');
        await page.mouse.click(point.x, point.y);

        // Selecting a region is what puts the picker in the toolbar.
        const trigger = page.locator('#editor-toolbar .color-trigger');
        await expect(trigger).toBeVisible();
        // …and it must be the region this test is about: the outline is drawn from the same polygon.
        await expect(sheet(page).locator('[data-selection="region"]')).toHaveAttribute(
            'd',
            (await sheet(page).locator('[data-region="cherry-pick"]').getAttribute('d')) ?? ''
        );
        // An ink-outlined style would swallow that dashed line, so it rides on a chip casing.
        const halo = sheet(page).locator('[data-selection-halo]');
        await expect(halo).toHaveCount(1);
        await expect(halo).toHaveAttribute(
            'd',
            (await sheet(page).locator('[data-region="cherry-pick"]').getAttribute('d')) ?? ''
        );
        await trigger.click();

        await page.getByRole('tab', { name: 'Pattern' }).click();
        // Scoped to the hatch chips: the preset row reuses the same wording for its swatches, and
        // the panel keeps one chip per visible hatch twice over (the tint row repeats them).
        await page
            .getByRole('group', { name: 'Patterns' })
            .getByRole('button', { name: 'Diagonal hatch' })
            .first()
            .click();

        const region = sheet(page).locator('[data-region="cherry-pick"]');
        const patternFill = /^url\(#tam-pat-\d+\)$/u;
        // Live: the sheet repaints while the picker is still open.
        await expect.poll(async () => region.getAttribute('fill')).toMatch(patternFill);

        // Dismissing the picker with a press on the canvas — the natural gesture — must keep the
        // choice; it used to clear the selection first and throw the colour away.
        await page.mouse.click(point.x, point.y);
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect.poll(async () => region.getAttribute('fill')).toMatch(patternFill);

        // The def it references must be in the document, or the fill paints nothing.
        const fill = await region.getAttribute('fill');
        const id = fill?.replaceAll(/^url\(#|\)$/gu, '') ?? '';
        await expect(sheet(page).locator(`defs pattern[id="${id}"]`)).toHaveCount(1);
    });
}

/**
 * A hatch is a fill override like any other: it must survive the draft round trip that a reselect
 * starts. The marker's solid draft is deliberately not the region's copy — if the two share one
 * builder, selecting away and back strips the hatch and the next commit writes it out.
 */
test('REQ-app-tam-19 a region keeps its hatch when reselected and the picker is dismissed', async ({
    page,
}) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Pattern' }).click();
    await page
        .getByRole('group', { name: 'Patterns' })
        .getByRole('button', { name: 'Diagonal hatch' })
        .first()
        .click();
    await page.keyboard.press('Escape');

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const patternFill = /^url\(#tam-pat-\d+\)$/u;
    await expect.poll(async () => region.getAttribute('fill')).toMatch(patternFill);

    // Select another region, then come back: `syncDraft()` rebuilds this region's draft.
    const other = await pressablePoint(page, 'multi-team');
    await page.mouse.click(other.x, other.y);
    await page.mouse.click(first.x, first.y);

    // Open and dismiss the picker without choosing anything: the commit rewrites the draft.
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);

    await expect.poll(async () => region.getAttribute('fill')).toMatch(patternFill);
});

/**
 * The picker must not hold the canvas hostage: once it has been used and dismissed, a press on a
 * region still selects. (A guard that skipped canvas presses while the picker was "open" swallowed
 * every interaction after the first fill.)
 */
test('REQ-app-tam-19 the canvas still selects after the picker has been used', async ({ page }) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Pattern' }).click();
    await page
        .getByRole('group', { name: 'Patterns' })
        .getByRole('button', { name: 'Cross hatch' })
        .first()
        .click();
    await page.mouse.click(first.x, first.y);

    const second = await pressablePoint(page, 'multi-team');
    await page.mouse.click(second.x, second.y);
    await expect(sheet(page).locator('[data-selection="region"]')).toHaveCount(1);
    await expect(page.locator('#editor-toolbar .color-trigger')).toBeVisible();
});

/**
The alpha the picker stores is the alpha the region paints, on the path the author sees: the colour
picker's alpha row reaches `fill-opacity` on the same `[data-region]` element, live while the picker
is open, and the border stays the style's. Deleting the attribute from `appendRegions` reds this
case, which is why it exists next to the unit case that only resolves the number.
*/
test('REQ-app-tam-19 a region paints at the alpha the picker stored', async ({ page }) => {
    await gotoApp(page);
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    // No override: the style's ramp paints, and the region is fully opaque.
    await expect(region).toHaveAttribute('fill-opacity', '1');
    const stroke = (await region.getAttribute('stroke')) ?? '';
    const strokeWidth = (await region.getAttribute('stroke-width')) ?? '';
    expect(stroke).not.toBe('');

    await pickAlpha(page, 'Colour', 40);

    await expect(region).toHaveAttribute('fill-opacity', '0.4');
    // Alpha belongs to the fill; the border keeps the style's stroke and weight.
    await expect(region).toHaveAttribute('stroke', stroke);
    await expect(region).toHaveAttribute('stroke-width', strokeWidth);
});
