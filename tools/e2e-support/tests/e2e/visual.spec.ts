/**
 * RISK-tool-e2e-support-13 — the settled capture still compares its baseline.
 *
 * `expectSettledScreenshot` is the one capture every style baseline in every builder goes through,
 * and its last line is the `toMatchSnapshot` comparison. If that comparison is dropped, the helper
 * resolves for any page and every `describeStyleBaselines` case stays green while a render
 * regression ships. The probe below draws one solid colour on a fixed canvas and compares it with a
 * committed fixture that is deliberately a different picture, so the call can only resolve by losing
 * the comparison. The fixture is committed beside this spec's snapshots (the component config sets
 * no `snapshotPathTemplate`, so Playwright's default path applies):
 * `tests/e2e/visual.spec.ts-snapshots/mismatched-chromium-win32.png` (a committed white picture,
 * where the probe draws `#123456`).
 */
import { expect, test } from '@playwright/test';

import { expectSettledScreenshot } from '@repo/e2e-support';

test.describe('RISK-tool-e2e-support-13 the settled capture compares its baseline', () => {
    test('a capture whose committed baseline is a different picture is rejected', async ({
        page,
    }) => {
        await page.evaluate(() => {
            const canvas = document.createElement('canvas');
            canvas.id = 'capture-probe';
            canvas.width = 20;
            canvas.height = 20;
            canvas.style.cssText = 'position:fixed;left:0;top:0;width:20px;height:20px;';
            const context = canvas.getContext('2d');
            if (context === null) {
                throw new Error('the capture probe canvas has no 2D context');
            }
            context.fillStyle = '#123456';
            context.fillRect(0, 0, 20, 20);
            document.body.append(canvas);
        });

        await expect(
            expectSettledScreenshot(page, '#capture-probe', 'mismatched.png')
        ).rejects.toThrow(/toMatchSnapshot/u);
    });
});
