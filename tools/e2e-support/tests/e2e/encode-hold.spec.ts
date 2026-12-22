/**
 * RISK-tool-e2e-support-12 — the encode hold widens only the next async encode.
 *
 * The app's `data-url-state=pending` window is too short to observe unless the first `Response`
 * encode after installation is held open. A timing assertion would itself be flaky, so this proof
 * uses order instead: with the hold installed, a second `arrayBuffer` read that is never held must
 * resolve before the held first one. Remove the hold (or apply it to every read) and the first read
 * wins, so the case reds.
 *
 * This needs a page but no app, so it lives in the package's page-only suite and drives the default
 * `about:blank` document rather than booting a builder.
 */
import { expect, test } from '@playwright/test';

import { holdNextEncode } from '@repo/e2e-support';

test.describe('RISK-tool-e2e-support-12 the encode hold widens the pending window once', () => {
    test('holds the first async encode and lets the next one through', async ({ page }) => {
        await holdNextEncode(page, { delayMs: 500 });

        const order = await page.evaluate(async () => {
            const settled: string[] = [];
            const read = async (label: string): Promise<void> => {
                await new Response(label).arrayBuffer();
                settled.push(label);
            };
            await Promise.all([read('first'), read('second')]);
            return settled;
        });

        // The held first read finishes after the untouched second one, never the other way round.
        expect(order).toEqual(['second', 'first']);
    });
});
