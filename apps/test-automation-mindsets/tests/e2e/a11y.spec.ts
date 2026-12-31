/**
RISK-app-tam-47 — the sheet and its tools are reachable without a pointer: an image with a name and
a named canvas region.
RISK-app-tam-80 — the hidden inventory names the suites, regions and shown avoid zones.
RISK-app-tam-81 — every toolbar control exposes a role and a name.
*/
import { expect, test } from '@playwright/test';

import { gotoApp, sheet } from './helpers';

test('RISK-app-tam-47 the sheet exposes the image role', async ({ page }) => {
    await gotoApp(page);
    await expect(
        page.getByRole('region', { name: 'Test Automation Mindsets canvas' })
    ).toBeVisible();
    await expect(sheet(page)).toHaveAttribute('role', 'img');
});

test('RISK-app-tam-47 the sheet is an image with its title as its name', async ({ page }) => {
    await gotoApp(page);
    await expect(page.getByRole('img', { name: 'Test automation mindsets' })).toBeVisible();

    // The title text is real text in the document, not only pixels.
    await expect(page.getByRole('img').locator('text').first()).toBeVisible();
});

test('RISK-app-tam-81 every toolbar control has a role and a name', async ({ page }) => {
    await gotoApp(page);
    const toolbar = page.getByRole('toolbar', {
        name: 'Test Automation Mindsets editing tools',
    });

    // The history buttons are glyphs, so they carry an explicit name rather than their content.
    await expect(toolbar.getByRole('button', { name: 'Undo (Ctrl+Z)' })).toBeVisible();
    await expect(
        toolbar.getByRole('button', { name: 'Redo (Ctrl+Y or Ctrl+Shift+Z)' })
    ).toBeVisible();
    await expect(toolbar.getByRole('button', { name: 'Add marker' })).toBeVisible();
    await expect(toolbar.getByRole('button', { name: 'Remove' })).toBeVisible();
    await expect(toolbar.getByRole('checkbox', { name: 'Show avoid zones' })).toBeVisible();
    await expect(toolbar.getByRole('checkbox', { name: 'Show region labels' })).toBeVisible();
    await expect(toolbar.getByRole('combobox', { name: 'Use preset' })).toBeVisible();
});

test('RISK-app-tam-81 the colour control has a role and a name once a region is selected', async ({
    page,
}) => {
    await gotoApp(page);
    await sheet(page).click({ position: { x: 320, y: 500 } });
    const toolbar = page.getByRole('toolbar', {
        name: 'Test Automation Mindsets editing tools',
    });
    await expect(toolbar.getByRole('button', { name: 'Colour' })).toBeVisible();
});

test('RISK-app-tam-80 every suite is listed beside the image', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const summary = page.locator('[data-marker-summary]');
    await expect(summary).toContainText('Test suites');
    await expect(summary).toContainText('Smoke suite — Cherry pick');
    // The inventory is beside the SVG, so an export cannot pick it up.
    await expect(svg.locator('[data-marker-summary]')).toHaveCount(0);
});

test('RISK-app-tam-80 the inventory names the regions the sheet draws', async ({ page }) => {
    await gotoApp(page);
    const summary = page.locator('[data-marker-summary]');

    await expect(summary).toContainText('Mindsets');
    for (const label of ['First steps', 'Cherry pick', 'Everything', 'Multi team', 'Enterprise']) {
        await expect(summary).toContainText(label);
    }
    await expect(summary).not.toContainText('Avoid zones');
});

test('RISK-app-tam-80 the inventory names the shown avoid zones', async ({ page }) => {
    await gotoApp(page);
    const summary = page.locator('[data-marker-summary]');

    await expect(summary).not.toContainText('Avoid zones');
    await page.getByLabel('Show avoid zones').check();
    await expect(summary).toContainText('Avoid zones');
    await expect(summary.locator('li').filter({ hasText: 'Avoid' })).toHaveCount(3);

    // The inventory is beside the SVG, so an export cannot pick it up.
    await expect(sheet(page).locator('[data-marker-summary]')).toHaveCount(0);
});

test('RISK-app-tam-47 the header controls are reachable', async ({ page }) => {
    await gotoApp(page);
    const reached = await page.evaluate(() => {
        const ids: string[] = [];
        const focusable = document.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, [tabindex]:not([tabindex="-1"])'
        );
        for (const element of focusable) {
            ids.push(element.id === '' ? (element.getAttribute('aria-label') ?? '') : element.id);
        }
        return ids;
    });

    expect(reached).toContain('btn-style');
    expect(reached).toContain('btn-theme');
    expect(reached).toContain('btn-share');
    expect(reached).toContain('Undo (Ctrl+Z)');
    expect(reached).toContain('Use preset');
});
