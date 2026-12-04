import { expect, test } from '@playwright/test';
import { STORAGE_KEYS, describeStyleBaselines, expectSettledScreenshot } from '@repo/e2e-support';
import { contrastRatio } from '@repo/styles';

import { STYLES } from '../../src/styles';
import { gotoApp } from './helpers';

/**
 * RISK-app-tam-54 — visual regression baseline.
 *
 * These snapshots describe **the build as it exists today**: a characterization baseline, not a
 * statement of desired behaviour. When a change intentionally alters rendering, re-seed them
 * deliberately with `npm run test:e2e:update` — never by hand.
 *
 * The theme is seeded into localStorage rather than clicked for the first shot, so a snapshot never
 * depends on menu interaction; the toggle inside the test is fine (it swaps CSS custom properties and
 * re-renders) and lets one test cover both themes from a single boot.
 */

test.use({ viewport: { width: 1400, height: 1000 } });

const CANVAS = '#test-automation-mindsets-container';

const PRESETS = ['Full', 'Simplified'] as const;

for (const preset of PRESETS) {
    test(`RISK-app-tam-54 preset ${preset} in light and dark`, async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        if (preset !== 'Full') {
            await page.getByLabel('Use preset').selectOption({ label: preset });
        }

        await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-light.png`);

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-dark.png`);
    });
}

/**
 * RISK-app-tam-54 — every style in the registry, in both themes.
 *
 * The list is the app's own registry, which is `STYLE_MENU` order — the same seven looks the other
 * builders ship. The helper owns the test titles and the `style-<id>-<theme>.png` names; the shell
 * chrome gets its own assertions in `shell.spec.ts` because a canvas screenshot cannot see the page
 * around it.
 */
describeStyleBaselines({ gotoApp, canvas: CANVAS, styles: STYLES });

/**
 * An avoid label with its icon unseated: `avoid` on the chip misses 3:1 in four dark styles, so
 * this unicorn-dark capture is the artifact that shows the glyph back on the plane.
 */
test('RISK-app-tam-54 an avoid label in unicorn dark', async ({ page }) => {
    await gotoApp(page, {
        storage: { [STORAGE_KEYS.style]: 'unicorn', [STORAGE_KEYS.theme]: 'dark' },
    });
    await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
    await page.getByLabel('Show avoid zones').check();
    await expect(page.locator(`${CANVAS} [data-avoid]`)).toHaveCount(3);

    // RISK-app-tam-54: the words take the label ground's own ink, so the rendered pair clears 4.5:1.
    // Scope to the SVG — the `.sr-only` inventory beside it also contains "Avoid zones".
    const word = page.locator(`${CANVAS} svg text`, { hasText: 'Avoid' }).first();
    const wordFill = await word.getAttribute('fill');
    const chipFill = await word.locator('xpath=..').locator('rect[stroke]').getAttribute('fill');
    expect(wordFill).not.toBeNull();
    expect(chipFill).not.toBeNull();
    expect(contrastRatio(wordFill ?? '#000000', chipFill ?? '#ffffff')).toBeGreaterThanOrEqual(4.5);

    await expectSettledScreenshot(page, CANVAS, 'avoid-labels-dark.png');
});

/**
 * A marker on its region: the plate is the region's colour and its border is the ink (the ring keeps
 * the region colour only over an author's fill that clears 3:1), and the text is the palette colour
 * that stays legible on that ground.
 */
test('RISK-app-tam-54 a marker on its region', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await expect(page.locator(CANVAS)).toBeVisible();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 300, y: 470 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(page.locator(`${CANVAS} [data-marker]`)).toHaveCount(1);

    await expectSettledScreenshot(page, CANVAS, 'marker-light.png');
});

/**
 * A long suite name: measured wrapping up to three lines, one plate, bounded width.
 */
test('RISK-app-tam-54 a long suite name', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 360, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Contract tests for the checkout service and its payment adapters');
    await editor.press('Enter');
    await expect(page.locator(`${CANVAS} [data-marker]`)).toHaveCount(1);

    await expectSettledScreenshot(page, CANVAS, 'marker-large.png');
});

/**
 * A gradient marker: the ramp is a frame around the inset solid text pad.
 */
test('RISK-app-tam-54 a gradient marker', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Gradient' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator(`${CANVAS} [data-marker-pad]`)).toHaveCount(1);

    await expectSettledScreenshot(page, CANVAS, 'marker-gradient.png');
});

/**
 * A dark picked fill: the ink flips to a legible pair.
 */
test('RISK-app-tam-54 a dark marker fill', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    const hex = page.getByLabel('Hex colour');
    await hex.fill('#101010');
    await hex.press('Enter');
    await page.keyboard.press('Escape');

    await expectSettledScreenshot(page, CANVAS, 'marker-dark-fill.png');
});

/**
 * A selected marker on a loud dark sheet: the arrow control beside the plate and the handle on the
 * leader's tip are the two affordances a viewer is asked to judge legible, and unicorn in dark is
 * the fill the owner keeps being asked to eyeball. Seeded rather than toggled so the shot never
 * depends on menu interaction, and the leader is pulled from the arrow control rather than the
 * plate's 2 px border band, which selects the region instead on Firefox.
 */
test('RISK-app-tam-54 a selected marker in dark mode', async ({ page }) => {
    await gotoApp(page, {
        storage: { [STORAGE_KEYS.style]: 'unicorn', [STORAGE_KEYS.theme]: 'dark' },
    });
    await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const svg = page.locator(`${CANVAS} svg`);
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    await expect(control).toBeVisible();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }

    // The control arms the next press, which sets the leader's tip 80 px to its right and leaves
    // the marker selected, so the control, the leader and its tip handle all paint.
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );
    await page.mouse.click(
        controlBox.x + controlBox.width / 2 + 80,
        controlBox.y + controlBox.height / 2
    );

    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(svg.locator('[data-marker-leader-grip]')).toBeVisible();
    await expect(control).toBeVisible();

    await expectSettledScreenshot(page, CANVAS, 'marker-selected-dark.png');
});
