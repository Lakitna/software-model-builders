/**
 * `drawLabel` names its face (`RISK-pkg-svg-03`), pinned in the browser tier for the same reason the
 * rest of this folder is: the painter needs a real document and a real canvas measurement, and the
 * package's unit tier deliberately has neither.
 *
 * The harness draws one label per treatment plus a role with no family, and records the measured
 * chip width; this spec reads only what the painter put in the document.
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE = '/';
const LABELS = '#labels';

/**
The harness page, behind a holder and an accessor for the same lint reason as `markup.spec.ts`:
assigning a top-level variable from inside a function is not allowed.
*/
const shared: { page?: Page } = {};

function harness(): Page {
    if (shared.page === undefined) {
        throw new TypeError('the harness page is not open yet');
    }
    return shared.page;
}

test.beforeAll(async ({ browser, baseURL }) => {
    shared.page = await browser.newPage({ baseURL });
    await shared.page.goto(PAGE);
});

test.afterAll(async () => {
    if (shared.page !== undefined) {
        await shared.page.close();
    }
});

test.describe('RISK-pkg-svg-03 label text names its face', () => {
    test('both treatments carry the role family, then the fallback stack', async () => {
        for (const probe of ['halo', 'chip']) {
            await expect(
                harness().locator(`${LABELS} text[data-probe="${probe}"]`)
            ).toHaveAttribute('font-family', "'Harness Sans', system-ui, sans-serif");
        }
    });

    test('a role with no family names the fallback stack alone', async () => {
        await expect(harness().locator(`${LABELS} text[data-probe="no-family"]`)).toHaveAttribute(
            'font-family',
            'system-ui, sans-serif'
        );
    });

    test('naming the family leaves the chip box on the measured width', async () => {
        const measured = await harness().locator(LABELS).getAttribute('data-measured-chip-width');
        expect(measured).not.toBeNull();
        await expect(harness().locator(`${LABELS} rect[data-label-chip]`)).toHaveAttribute(
            'width',
            measured ?? ''
        );
    });
});
