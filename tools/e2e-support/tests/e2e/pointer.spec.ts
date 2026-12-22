/**
 * RISK-tool-e2e-support-07 — the pointer helpers send real trusted input.
 *
 * A helper that synthesises a DOM event hides the defects the suites exist to catch: the handler
 * runs, so the spec passes, but no real mouse button was ever pressed. `page.mouse` sends trusted
 * input, so the observable is `event.isTrusted` on the press the page receives. This harness writes
 * the press it sees into a list on the page; `dispatchEvent('click')` in place of the raw mouse
 * click reports `isTrusted: false` and no pointer/mouse press, so the case reds.
 *
 * This needs a page but no app, so it lives in the package's page-only suite and drives the default
 * `about:blank` document rather than booting a builder.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { clickRevealedBadge, mouseClick } from '@repo/e2e-support';

interface RecordedPress {
    readonly type: string;
    readonly isTrusted: boolean;
}

async function installHarness(page: Page): Promise<void> {
    await page.evaluate(() => {
        const log = document.createElement('ul');
        log.id = 'pointer-log';
        // Hidden so recording a press cannot shift the target out from under the pointer mid-gesture.
        log.hidden = true;
        document.body.append(log);

        const record = (event: Event): void => {
            const { target } = event;
            if (!(target instanceof Element) || target.closest('[data-pointer-target]') === null) {
                return;
            }
            const row = document.createElement('li');
            row.textContent = `${event.type}|${String(event.isTrusted)}`;
            log.append(row);
        };
        for (const type of ['pointerdown', 'mousedown', 'click']) {
            document.addEventListener(type, record, { capture: true });
        }

        const parent = document.createElement('div');
        parent.id = 'pointer-parent';
        parent.style.width = '120px';
        parent.style.height = '48px';

        const badge = document.createElement('button');
        badge.id = 'pointer-badge';
        badge.dataset.pointerTarget = '';
        badge.textContent = 'target';
        badge.style.width = '80px';
        badge.style.height = '32px';

        parent.append(badge);
        document.body.append(parent);
    });
}

async function recordedPresses(page: Page): Promise<RecordedPress[]> {
    const rows = await page.locator('#pointer-log li').allTextContents();
    return rows.map((row) => {
        const [type = '', trusted = ''] = row.split('|', 2);
        return { type, isTrusted: trusted === 'true' };
    });
}

function expectTrustedPress(events: readonly RecordedPress[]): void {
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((event) => event.isTrusted)).toBe(true);
    expect(events.map((event) => event.type)).toEqual(
        expect.arrayContaining(['pointerdown', 'mousedown', 'click'])
    );
}

test.describe('RISK-tool-e2e-support-07 the pointer helpers press a real mouse button', () => {
    test('mouseClick sends a trusted press', async ({ page }) => {
        await installHarness(page);

        await mouseClick(page, '#pointer-badge');

        expectTrustedPress(await recordedPresses(page));
    });

    test('clickRevealedBadge sends a trusted press after the hover', async ({ page }) => {
        await installHarness(page);

        await clickRevealedBadge(page, '#pointer-parent', '#pointer-badge');

        expectTrustedPress(await recordedPresses(page));
    });
});
