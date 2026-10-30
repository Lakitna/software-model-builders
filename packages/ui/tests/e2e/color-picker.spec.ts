/**
 * The shared colour picker's contract — the assertions that used to be duplicated in both apps'
 * `color-picker.spec.ts`.
 *
 * What is proven here is the COMPONENT: its anatomy, its geometry, its commit and dismiss rules, and
 * its fill tabs against fixed fill data. What is app-specific (which shape is selected, how a live
 * edit patches the canvas, how the toolbar survives a repaint, how a style's own hatch opens the
 * right tab) deliberately stays in each app's suite.
 *
 * No fonts are loaded by the harness, so nothing here may assert on text width.
 */
import { type Page, expect, test } from '@playwright/test';

const TRIGGER = '.color-trigger';
const POPOVER = '.color-popover';

async function openPicker(page: Page) {
    await page.locator(TRIGGER).click();
    const popover = page.locator(POPOVER);
    await expect(popover).toBeVisible();
    return popover;
}

async function drag(page: Page, selector: string, from: number, to: number): Promise<void> {
    const box = await page.locator(selector).boundingBox();
    if (box === null) {
        throw new TypeError(`${selector} has no box`);
    }
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * from, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, y, { steps: 4 });
    await page.mouse.up();
}

test.describe('the popover', () => {
    test('opens with the fill tabs, the model tabs, presets, alpha and both text fields', async ({
        page,
    }) => {
        await page.goto('/');
        const popover = await openPicker(page);

        await expect(popover.locator('.color-preset').first()).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Colour code"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hex colour"]')).toBeVisible();
        await expect(popover.locator('[role="tab"]', { hasText: 'Colour' })).toHaveCount(1);
        await expect(popover.locator('[role="tab"]', { hasText: 'Pattern' })).toHaveCount(1);
        await expect(popover.locator('[role="tab"]', { hasText: 'Gradient' })).toHaveCount(1);
    });

    test('shows one model at a time, in the order HSV, RGB, HSL', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);

        const labels = await popover
            .locator('.color-tabs')
            .last()
            .locator('[role="tab"]')
            .allTextContents();
        expect(labels).toEqual(['HSV', 'RGB', 'HSL']);

        // HSV is the default, so the 2D square is what opened — exactly one input method on screen.
        await expect(popover.locator('.color-square')).toBeVisible();
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await expect(popover.locator('.color-square')).toBeHidden();
        await expect(popover.locator('input[aria-label="Red"]')).toBeVisible();
    });

    test('gives every channel a slider beside its exact value, spaced like the alpha row', async ({
        page,
    }) => {
        await page.goto('/');
        const popover = await openPicker(page);

        const row = async (label: string) => {
            const slider = await popover.locator(`input[aria-label="${label}"]`).boundingBox();
            const field = await popover.locator(`input[aria-label="${label} value"]`).boundingBox();
            if (slider === null || field === null) {
                throw new TypeError(`the ${label} row has no box`);
            }
            return { slider, field };
        };

        // REGRESSION: the slider is `width: 100%`, so in a flex row it took the whole row as its
        // basis and the field was painted over its track. Only geometry can see that.
        const hue = await row('Hue');
        expect(hue.field.x).toBeGreaterThanOrEqual(hue.slider.x + hue.slider.width);
        expect(hue.field.y).toBeLessThan(hue.slider.y + hue.slider.height);

        const alpha = await row('Alpha');
        expect(alpha.field.x).toBeGreaterThanOrEqual(alpha.slider.x + alpha.slider.width);
        // Every row is the same height, so the shared channel group reads as one grid.
        expect(Math.round(alpha.slider.height)).toBe(Math.round(hue.slider.height));
    });

    test('uses a horizontal-resize cursor and keeps three digits in the value column', async ({
        page,
    }) => {
        await page.goto('/');
        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'RGB' }).click();

        const red = popover.locator('input[aria-label="Red"]');
        expect(await red.evaluate((element) => getComputedStyle(element).cursor)).toBe('ew-resize');

        const field = popover.locator('input[aria-label="Red value"]');
        await field.fill('255');
        expect(await field.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
            true
        );
    });

    test('describes the colour both ways, and follows the active model', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);
        const code = popover.locator('input[aria-label="Colour code"]');

        await expect(popover.locator('.color-preview-swatch')).toBeVisible();
        // HSV leads and has no CSS function of its own, so the code field shows rgb().
        await expect(code).toHaveValue(/^rgba?\(/u);
        await popover.getByRole('tab', { name: 'HSL' }).click();
        await expect(code).toHaveValue(/^hsla?\(/u);
    });

    test('opening it focuses no input', async ({ page }) => {
        await page.goto('/');
        await openPicker(page);

        expect(await page.evaluate(() => document.activeElement?.tagName ?? '')).not.toBe('INPUT');
    });

    test('the drag handle moves it, keeping it inside the viewport', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);
        const before = await popover.boundingBox();
        const handle = await popover.locator('.color-drag').boundingBox();
        if (before === null || handle === null) {
            throw new TypeError('the popover or its handle has no box');
        }

        await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
        await page.mouse.down();
        await page.mouse.move(handle.x + handle.width / 2 + 40, handle.y + handle.height / 2 + 30, {
            steps: 5,
        });
        await page.mouse.up();

        const after = await popover.boundingBox();
        expect(Math.round(after?.x ?? -1)).toBe(Math.round(before.x + 40));
        expect(Math.round(after?.y ?? -1)).toBe(Math.round(before.y + 30));
        await expect(popover).toBeVisible();
    });
});

test.describe('commits and dismissal', () => {
    test('a slider drag repaints live and never commits or closes', async ({ page }) => {
        await page.goto('/');
        await openPicker(page);
        await page.getByRole('tab', { name: 'HSL' }).click();

        await drag(page, 'input[aria-label="Hue"]', 0.3, 0.1);

        // REGRESSION: the slider's `change` used to commit, which dismissed the popover on release.
        await expect(page.locator(POPOVER)).toBeVisible();
        await page.locator('.tall').click({ position: { x: 5, y: 5 } });
        // Any number of live inputs is fine — they coalesce per animation frame — but exactly one
        // commit, and it is the outside press that makes it.
        await expect(page.locator('#events')).toHaveText(/^input:[1-9]\d* change:1$/u);
    });

    test('Escape applies, and remembers the colour as a recent', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);

        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await page.keyboard.press('Escape');

        await expect(page.locator(POPOVER)).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:1 change:1');

        // Reopening shows the colour in the shared recent row, which is the way back after Escape.
        const reopened = await openPicker(page);
        await expect(reopened.locator('.color-recents')).toBeVisible();
        await expect(reopened.locator('.color-recents .color-preset').first()).toHaveAttribute(
            'title',
            'Recently used #123456'
        );
    });

    test('an outside press commits exactly once', async ({ page }) => {
        await page.goto('/');
        await openPicker(page);

        await page.locator('.tall').click({ position: { x: 5, y: 5 } });

        await expect(page.locator(POPOVER)).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:0 change:1');
    });
});

test.describe('fill tabs', () => {
    test('a tab click leaves its own kind applied', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);

        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await expect(popover.locator('.color-fill-panel').first()).toBeVisible();
        await expect(popover.locator('.color-fill-chip[data-pattern]').first()).toBeVisible();

        await popover.getByRole('tab', { name: 'Gradient' }).click();
        const stops = popover.locator('.color-stop-chip');
        await expect(stops).toHaveCount(2);
    });

    test('the gradient rows write through to the fill data', async ({ page }) => {
        await page.goto('/');
        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();

        await popover.locator('button[aria-label="Add a stop after the selected one"]').click();
        await expect(popover.locator('.color-stop-chip')).toHaveCount(3);

        await popover.locator('button[aria-label="Remove the selected stop"]').click();
        await expect(popover.locator('.color-stop-chip')).toHaveCount(2);

        // The Angle row is a channel row like any other, and it reads the chips' own value.
        await expect(popover.locator('input[aria-label="Gradient angle value"]')).toHaveValue('90');
    });
});
