/**
 * RISK-tool-e2e-support-03 — the settle wait is a proof, not a fonts wait.
 *
 * The canvases the builder suites screenshot are settled by the time the app is ready, so none of
 * them can show whether `waitForSettled` would notice a box that is still moving. The harness below
 * is the discriminator: a body-level div whose height animates from 100px to 200px over ~300 ms. A
 * fonts-only wait returns before the animation ends and reads an intermediate height; the frame
 * loop returns only once the box has held still at its final value. It is appended inside the case
 * and removed again, so it never enters any app's DOM and no baseline sees it.
 *
 * The second clause is the font half: `document.fonts.ready` resolves for the loads already
 * requested, so a face requested by the settled layout slips in behind it. That half is only
 * reachable with a stub, because a real in-flight `FontFace` also leaves `ready` pending — the stub
 * settles `ready` while `status` stays `loading`, and the wait must not resolve until `status`
 * flips to `loaded`.
 *
 * This needs a page but no app, so it lives in the package's page-only suite and drives the default
 * `about:blank` document rather than booting a builder.
 */
import { expect, test } from '@playwright/test';

import { waitForSettled } from '@repo/e2e-support';

test.describe('RISK-tool-e2e-support-03 the settle wait returns only on a still box', () => {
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
                const harness = document.querySelector('#settle-harness');
                if (harness !== null) {
                    harness.remove();
                }
            });
        }
    });

    test('the wait stays open while a settled-ready document still reports a loading font', async ({
        page,
    }) => {
        try {
            await page.evaluate(() => {
                const holder = globalThis as typeof globalThis & {
                    __realFonts?: FontFaceSet;
                    __fontStatus?: { value: string };
                };
                holder.__realFonts = document.fonts;
                const status = { value: 'loading' };
                holder.__fontStatus = status;
                const stub = {
                    ready: Promise.resolve(),
                    get status(): string {
                        return status.value;
                    },
                };
                Object.defineProperty(document, 'fonts', {
                    configurable: true,
                    get: () => stub,
                });

                const harness = document.createElement('div');
                harness.id = 'font-settle-harness';
                harness.style.width = '16px';
                harness.style.height = '100px';
                document.body.append(harness);
            });

            const settled = waitForSettled(page, '#font-settle-harness');

            // `ready` has already resolved; only the status term can keep the wait open.
            const resolved = async (): Promise<'resolved' | 'pending'> => {
                await settled;
                return 'resolved';
            };
            const pending = async (): Promise<'resolved' | 'pending'> => {
                await page.waitForTimeout(300);
                return 'pending';
            };
            const whileLoading = await Promise.race([resolved(), pending()]);
            expect(whileLoading).toBe('pending');

            await page.evaluate(() => {
                const holder = globalThis as typeof globalThis & {
                    __fontStatus?: { value: string };
                };
                if (holder.__fontStatus === undefined) {
                    throw new Error('the font-status stub was not installed');
                }
                holder.__fontStatus.value = 'loaded';
            });

            await settled;
        } finally {
            await page.evaluate(() => {
                Reflect.deleteProperty(document, 'fonts');
                const harness = document.querySelector('#font-settle-harness');
                if (harness !== null) {
                    harness.remove();
                }
            });
        }
    });
});
