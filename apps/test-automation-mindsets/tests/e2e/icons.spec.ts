/**
RISK-app-tam-82 — every region label carries a drawn icon, and no `plain-halo` label draws a seat.
RISK-app-tam-20 — a grounded icon takes the words colour on its seat.
*/
import { expect, test } from '@playwright/test';
import { STORAGE_KEYS } from '@repo/e2e-support';
import { contrastRatio } from '@repo/styles';

import { getStyle } from '../../src/styles';
import { gotoApp, sheet } from './helpers';

test('RISK-app-tam-82 every region label carries a drawn icon', async ({ page }) => {
    await gotoApp(page);
    const icons = sheet(page).locator('g[aria-hidden="true"]');

    // One per region; the avoid hatch is off by default, so its label icons are not drawn.
    await expect(icons).toHaveCount(5);
    const drawn = await icons.evaluateAll((groups) => groups.map((group) => group.children.length));
    expect(drawn.every((count) => count >= 2)).toBe(true);
    // Every icon is drawn geometry, never a text character (an emoji glyph is not drawable).
    const drawnShapes = await icons.evaluateAll((groups) =>
        groups.every((group) =>
            [...group.children].every((child) =>
                ['path', 'circle', 'ellipse', 'rect', 'line', 'polyline'].includes(
                    child.tagName.toLowerCase()
                )
            )
        )
    );
    expect(drawnShapes).toBe(true);
});

test('RISK-app-tam-20 the de-stijl dark icon takes the words colour on its seat', async ({
    page,
}) => {
    const style = getStyle('de-stijl').canvas.dark;
    // In a palette where these collapse the stroke assertion would be vacuous; de-stijl dark keeps
    // them apart (cream regionLabel, near-black chipText on the cream chip).
    expect(style.chipText).not.toBe(style.regionLabel);

    await gotoApp(page, {
        hash: '#s=de-stijl',
        storage: { [STORAGE_KEYS.theme]: 'dark' },
    });
    const label = sheet(page).locator('[data-region-label]').first();
    const disc = label.locator('circle[fill]');
    const icon = label.locator('g[aria-hidden="true"]');

    await expect(disc).toHaveCount(1);
    await expect(disc).toHaveAttribute('fill', style.chip);
    // The glyph takes the words' colour, not the plane's ink; `.regionLabel` would fail here.
    await expect(icon).toHaveAttribute('stroke', style.chipText);

    const stroke = (await icon.getAttribute('stroke')) ?? '';
    const seatFill = (await disc.getAttribute('fill')) ?? '';
    expect(
        contrastRatio(stroke, seatFill),
        `icon ${stroke} on seat ${seatFill}`
    ).toBeGreaterThanOrEqual(4.5);
});

test('RISK-app-tam-82 draftsman keeps the icon on the plane', async ({ page }) => {
    await gotoApp(page, { hash: '#s=draftsman' });
    const label = sheet(page).locator('[data-region-label]').first();

    await expect(label.locator('circle')).toHaveCount(0);
    await expect(label.locator('g[aria-hidden="true"]')).toHaveAttribute(
        'stroke',
        getStyle('draftsman').canvas.light.regionLabel
    );
});
