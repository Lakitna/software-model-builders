/**
REQ-app-tam-20 — every region label carries a drawn icon, and an unknown icon name falls back to a
dot instead of throwing, so a model may carry a mindset this build has never seen.
*/
import { expect, test } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';

import { createDefaultModel } from '../../src/model';
import { getStyle } from '../../src/styles';
import { gotoApp, sheet } from './helpers';

test('REQ-app-tam-20 every region label carries a drawn icon', async ({ page }) => {
    await gotoApp(page);
    const icons = sheet(page).locator('g[aria-hidden="true"]');

    // One per region; the avoid hatch is off by default, so its label icons are not drawn.
    await expect(icons).toHaveCount(5);
    const drawn = await icons.evaluateAll((groups) => groups.map((group) => group.children.length));
    expect(drawn.every((count) => count >= 2)).toBe(true);
});

test('REQ-app-tam-20 an unknown icon name draws a dot', async ({ page }) => {
    const base = createDefaultModel();
    // `icon` is app data, not an author field, so the test rebuilds the list instead of editing it.
    const model = {
        ...base,
        regions: base.regions.map((region, index) =>
            index === 0 ? { ...region, icon: 'not-a-real-icon' } : region
        ),
    };
    const encoded = await encodeHashPayload(model);

    await page.goto(`/#p=${encoded}`);
    await expect(sheet(page).locator('[data-region="first-steps"]')).toBeVisible();

    // The fallback is a single circle. The label's seat disc is a sibling of the icon group and
    // carries a `fill`; the dot inherits the group's `fill: none`, so it is the only unset circle.
    await expect(
        sheet(page).locator('g[aria-hidden="true"]').first().locator('circle:not([fill])')
    ).toHaveCount(1);
    await expect(sheet(page).locator('[data-region]')).toHaveCount(5);
});

test('REQ-app-tam-20 the classic icon sits on a chip-coloured seat', async ({ page }) => {
    await gotoApp(page);
    const label = sheet(page).locator('[data-region-label]').first();
    const seat = label.locator('circle[fill]');

    await expect(seat).toHaveCount(1);
    await expect(seat).toHaveAttribute('fill', getStyle('classic').canvas.light.chip);
    await expect(seat).toHaveAttribute('pointer-events', 'none');
    // The glyph takes the words' colour, not the plane's ink.
    await expect(label.locator('g[aria-hidden="true"]')).toHaveAttribute(
        'stroke',
        getStyle('classic').canvas.light.chipText
    );
});

test('REQ-app-tam-20 draftsman keeps the icon on the plane', async ({ page }) => {
    await gotoApp(page, { hash: '#s=draftsman' });
    const label = sheet(page).locator('[data-region-label]').first();

    await expect(label.locator('circle')).toHaveCount(0);
    await expect(label.locator('g[aria-hidden="true"]')).toHaveAttribute(
        'stroke',
        getStyle('draftsman').canvas.light.regionLabel
    );
});

test('REQ-app-tam-20 only the region icons get a seat', async ({ page }) => {
    await gotoApp(page);
    await page.getByLabel('Show avoid zones').check();

    // Five regions and three avoid zones; only the five region labels carry the disc.
    await expect(sheet(page).locator('g[aria-hidden="true"]')).toHaveCount(8);
    await expect(sheet(page).locator('circle[fill]')).toHaveCount(5);
});
