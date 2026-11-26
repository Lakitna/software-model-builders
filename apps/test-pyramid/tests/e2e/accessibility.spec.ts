/**
 * REQ-07 — accessibility and the house rules.
 */
import { expect, test } from '@playwright/test';

import { gotoApp, selectLayer, toolbar } from './helpers';

test.describe('REQ-07 accessible names', () => {
    test('names every header control', async ({ page }) => {
        await gotoApp(page);

        await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toHaveCount(1);
        await expect(page.getByRole('button', { name: /^Style:/u })).toHaveCount(1);
        await expect(page.getByRole('button', { name: /^Share/u })).toHaveCount(1);
        await expect(page.getByRole('link', { name: 'View source on GitHub' })).toHaveCount(1);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test Pyramid Builder');
    });

    test('exposes the canvas as a named image', async ({ page }) => {
        await gotoApp(page);

        await expect(page.getByRole('img', { name: 'Test pyramid' })).toHaveCount(1);
    });

    test('links each disclosure button to a named popup', async ({ page }) => {
        await gotoApp(page);

        for (const [button, menuId, name] of [
            ['#btn-style', 'style-menu', 'Style options'],
            ['#btn-share', 'share-menu', 'Share options'],
        ] as const) {
            const control = page.locator(button);
            const popup = page.locator(`#${menuId}`);

            await expect(control).toHaveAttribute('aria-controls', menuId);
            await expect(control).not.toHaveAttribute('aria-haspopup');
            await expect(popup).toHaveAttribute('role', 'group');

            // The disclosure's expanded state follows its popup, and the open popup is named.
            await expect(control).toHaveAttribute('aria-expanded', 'false');
            await control.click();
            await expect(control).toHaveAttribute('aria-expanded', 'true');
            await expect(popup).toBeVisible();
            await expect(popup).toHaveAccessibleName(name);
            await control.click();
            await expect(control).toHaveAttribute('aria-expanded', 'false');
        }
    });

    test('gives dialogs an accessible name and labelled fields', async ({ page }) => {
        await gotoApp(page);
        await page.locator('#btn-share').click();
        await page.locator('#btn-export-png').click();

        await expect(page.getByRole('dialog', { name: 'Export as PNG' })).toBeVisible();
        await expect(page.locator('#png-dialog').getByLabel('Width')).toHaveCount(1);
        await expect(page.locator('#png-dialog').getByLabel('File name')).toHaveCount(1);
    });
});

test.describe('REQ-07 keyboard and focus', () => {
    test('puts keyboard focus on a real interactive element', async ({ page }) => {
        await gotoApp(page);

        await page.keyboard.press('Tab');

        expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('A');
    });

    test('keeps the header controls at least 24px in both dimensions', async ({ page }) => {
        await gotoApp(page);

        for (const selector of ['#btn-theme', '#btn-style', '#btn-share']) {
            const box = await page.locator(selector).boundingBox();
            expect(box, selector).not.toBeNull();
            if (box === null) {
                continue;
            }
            expect(box.width, `${selector} width`).toBeGreaterThanOrEqual(24);
            expect(box.height, `${selector} height`).toBeGreaterThanOrEqual(24);
        }
    });
});

test.describe('REQ-07 contrast and house rules', () => {
    test('never upper-cases text and keeps tracking tight', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });

        const violations = await page.evaluate(() => {
            const issues: string[] = [];
            for (const element of document.querySelectorAll('body *')) {
                const style = getComputedStyle(element);
                if (style.display === 'none' || style.visibility === 'hidden') {
                    continue;
                }
                if (style.textTransform === 'uppercase') {
                    issues.push(`uppercase:${element.tagName}`);
                }
                const tracking = Number(style.letterSpacing);
                if (Number.isFinite(tracking) && tracking > 0.2) {
                    issues.push(`tracking:${element.tagName}:${String(tracking)}`);
                }
            }
            return issues;
        });

        expect(violations).toEqual([]);
    });

    test('keeps chrome text and the dialog px unit at 4.5:1 in both themes', async ({ page }) => {
        for (const theme of ['light', 'dark'] as const) {
            await gotoApp(page, { storage: { 'model-builders:theme': theme } });
            await page.locator('#btn-share').click();
            await page.locator('#btn-export-png').click();

            const ratios = await page.evaluate(() => {
                const bodyStyle = getComputedStyle(document.body);
                const unitElement = document.querySelector('#png-dialog .field-unit');
                const controlElement = document.querySelector('#png-dialog .field-control');
                if (unitElement === null || controlElement === null) {
                    throw new Error('the width field must be rendered');
                }
                // Stays inside the evaluate callback on purpose: this function is serialised and
                // executed in the browser, so hoisting it out would lose it.
                // eslint-disable-next-line unicorn/consistent-function-scoping
                const channel = (value: number): number => {
                    const c = value / 255;
                    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
                };
                const luminance = (color: string): number => {
                    const match = /rgba?\((?<r>\d+),\s*(?<g>\d+),\s*(?<b>\d+)/u.exec(color);
                    const r = Number(match?.groups?.r);
                    const g = Number(match?.groups?.g);
                    const b = Number(match?.groups?.b);
                    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
                        throw new TypeError(`unexpected colour ${color}`);
                    }
                    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
                };
                const ratio = (foreground: string, background: string): number => {
                    const one = luminance(foreground);
                    const two = luminance(background);
                    return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
                };
                return {
                    chrome: ratio(bodyStyle.color, bodyStyle.backgroundColor),
                    // The control's fill is its own ground: not the dialog's --surface.
                    unit: ratio(
                        getComputedStyle(unitElement).color,
                        getComputedStyle(controlElement).backgroundColor
                    ),
                };
            });

            expect(ratios.chrome, `${theme}: chrome text`).toBeGreaterThanOrEqual(4.5);
            expect(ratios.unit, `${theme}: the px unit on the control`).toBeGreaterThanOrEqual(4.5);

            // The wrapper carries the focus ring; the inner input's ring is reset.
            await page.locator('#png-width').focus();
            await expect(page.locator('#png-dialog .field-control')).not.toHaveCSS(
                'outline-style',
                'none'
            );
            await page.locator('#png-cancel').click();
        }

        // The contrast style's 2px border belongs to the wrapper; the inner input is borderless.
        await gotoApp(page, { hash: '#s=contrast' });
        await page.locator('#btn-share').click();
        await page.locator('#btn-export-png').click();
        await expect(page.locator('#png-dialog .field-control')).toHaveCSS('border-width', '2px');
    });
});

test.describe('REQ-07 known gaps', () => {
    test('labels the toolbar width inputs', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await expect(page.getByLabel('Top')).toHaveCount(1);
        await expect(page.getByLabel('Bottom')).toHaveCount(1);

        // The visible label is a real label for its input: clicking it focuses the input.
        await page.locator('.width-field label').first().click();
        await expect(toolbar(page).locator('input[data-width-edge="0"]')).toBeFocused();
    });

    test('announces asynchronous status messages', async ({ page }) => {
        await gotoApp(page, { hash: '#p=this-is-not-a-valid-payload' });

        const banner = page.locator('#warning');
        await expect(banner).toBeVisible();
        await expect(banner).toHaveAttribute('role', 'alert');
    });
});
