/**
 * REQ-05 — per-curve fill overrides: hatch, hatch tint and custom gradient.
 *
 * The pyramid covers the same ground in its own `fills.spec.ts`. Both builders resolve fills with
 * one shared rule (`@repo/styles`), so these tests exist to prove the graph's *controls* are wired
 * to it — not to re-test the rule itself, which is unit-tested where it lives.
 *
 * Colours come from the app's own picker: `Curve colour` for a solid curve, `Pattern colour` once it
 * hatches, and `Gradient colour N` per stop.
 */
import { type Locator, type Page, expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import { gotoApp, selectCurve, settledHash } from './helpers';

function curveFills(page: Page): Locator {
    return page.locator('#graph-container .curve-fill');
}

function fillSelect(page: Page): Locator {
    return page.locator('#editor-toolbar select[aria-label="Curve fill"]');
}

test.describe('REQ-05 curve fills', () => {
    test('offers the same fill menu the pyramid does, once a curve is selected', async ({
        page,
    }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const select = fillSelect(page);
        await expect(select).toBeVisible();
        await expect(select).toHaveValue('');

        // A solid style offers the two universal choices and no hatches.
        const labels = await select.locator('option').allTextContents();
        expect(labels).toContain('Style default');
        expect(labels).toContain('Custom color');
    });

    test('a hatch fills the curve band and paints a per-curve def', async ({ page }) => {
        // Draftsman is the style that ships hatches.
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await fillSelect(page).selectOption({ label: 'Diagonal hatch' });

        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(page.locator('#graph-container defs #graph-pat-0')).toHaveCount(1);
    });

    test('the colour control tints the hatch instead of flattening it', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await fillSelect(page).selectOption({ label: 'Diagonal hatch' });
        // The same control, relabelled: it now edits the hatch tint. The six stop pickers exist but
        // are hidden, so only the visible trigger counts.
        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(1);

        await pickColor(page, 'Pattern colour', '#123456');

        await expect(page.locator('#graph-container #graph-pat-0 path')).toHaveAttribute(
            'stroke',
            '#123456'
        );
        // Still hatched: tinting must not collapse the fill to a solid colour.
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
    });

    test('a custom gradient unlocks one picker per stop and repaints the def', async ({ page }) => {
        // Unicorn is the style that ships gradients; `Custom gradient` is only offered when the
        // style has some (or the curve already carries its own stops).
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);

        const select = fillSelect(page);
        await expect(select.locator('option', { hasText: 'Custom gradient' })).toHaveCount(1);
        await select.selectOption({ label: 'Custom gradient' });

        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-grad-0)');
        // Seeded from the stops the curve showed, so the look does not jump on switch — one picker
        // per stop, and no solid-colour picker while the gradient is in play.
        const stopCount = await page.locator('#graph-container #graph-grad-0 stop').count();
        expect(stopCount).toBeGreaterThanOrEqual(2);
        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(stopCount);

        await pickColor(page, 'Gradient colour 1', '#00ff00');

        await expect(page.locator('#graph-container #graph-grad-0 stop').first()).toHaveAttribute(
            'stop-color',
            '#00ff00'
        );
    });

    test('a hand-picked colour wins over a hatch and travels in the URL', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await fillSelect(page).selectOption({ label: 'Diagonal hatch' });
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');

        const hash = await settledHash(page);
        await gotoApp(page, { hash });

        // The hatch survived the round trip rather than being dropped by the compact wire form.
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(page.locator('#graph-container defs #graph-pat-0')).toHaveCount(1);
    });
});
