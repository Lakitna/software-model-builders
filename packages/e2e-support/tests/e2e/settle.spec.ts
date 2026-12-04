/**
 * RISK-pkg-e2e-03 — the settle wait is a proof, not a fonts wait.
 *
 * The canvases the builder suites screenshot are settled by the time the app is ready, so none of
 * them can show whether `waitForSettled` would notice a box that is still moving. The harness below
 * is the discriminator: a body-level div whose height animates from 100px to 200px over ~300 ms. A
 * fonts-only wait returns before the animation ends and reads an intermediate height; the frame
 * loop returns only once the box has held still at its final value. It is appended inside the case
 * and removed again, so it never enters any app's DOM and no baseline sees it.
 *
 * This needs a page but no app, so it lives in the package's page-only suite and drives the default
 * `about:blank` document rather than booting a builder.
 */
import { expect, test } from '@playwright/test';

import { waitForSettled } from '@repo/e2e-support';

test.describe('RISK-pkg-e2e-03 the settle wait returns only on a still box', () => {
    test('a box that is still animating is not reported settled', async ({ page }) => {
        try {
            await page.evaluate(() => {
                const harness = document.createElement('div');
                harness.id = 'settle-harness';
                harness.style.width = '16px';
                harness.style.height = '100px';
                document.body.append(harness);
                harness.animate([{ height: '100px' }, { height: '200px' }], {
                    duration: 300,
                    fill: 'forwards',
                });
            });

            await waitForSettled(page, '#settle-harness');

            const height = await page
                .locator('#settle-harness')
                .evaluate((element) => element.getBoundingClientRect().height);
            expect(height).toBe(200);
        } finally {
            await page.evaluate(() => {
                document.querySelector('#settle-harness')?.remove();
            });
        }
    });
});
