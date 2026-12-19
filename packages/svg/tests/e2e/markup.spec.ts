/**
 * The DOM primitives' contract (`RISK-pkg-svg-04 / RISK-pkg-svg-05`), pinned where they can
 * actually run.
 *
 * The three claims this file exists for are the ones the node tier cannot reach: `serializeSvg`'s
 * cross-realm structural check, `fillDefsElement`'s one-def-per-shape rule (including `none` meaning
 * "no hatch", not "an empty hatch"), and geometry arriving from the caller rather than being
 * assumed.
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE = '/';
const SHEET = '#sheet';

/**
The one page this file drives, behind a holder and an accessor rather than a module-level `let`:
assigning a top-level variable from inside a function trips
`unicorn/no-top-level-assignment-in-function`.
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

test.describe('RISK-pkg-svg-04 / RISK-pkg-svg-05 markup helpers', () => {
    test('emits exactly one def per shape that needs one, and none for `none`', async () => {
        const defs = harness().locator(`${SHEET} defs > *`);

        // Shape 0 hatches, 1 ramps, 2 ramps (its hatch is `none`, so it contributes no pattern).
        await expect(defs).toHaveCount(3);

        const ids = await defs.evaluateAll((elements) =>
            elements.map((element) => element.getAttribute('id'))
        );
        expect(ids).toEqual(['sheet-pat-0', 'sheet-grad-1', 'sheet-grad-2']);

        const tags = await defs.evaluateAll((elements) =>
            elements.map((element) => element.tagName.toLowerCase())
        );
        // `tagName` lowercases SVG element names in this engine, so compare the lowered form.
        expect(tags).toEqual(['pattern', 'lineargradient', 'lineargradient']);

        const namespaces = await defs.evaluateAll((elements) =>
            elements.map((element) => element.namespaceURI)
        );
        expect(namespaces).toEqual([
            'http://www.w3.org/2000/svg',
            'http://www.w3.org/2000/svg',
            'http://www.w3.org/2000/svg',
        ]);
    });

    test('derives the frame from the bounds it is given', async () => {
        const rects = harness().locator(`${SHEET} > rect`);

        // `double` is two rules; both are inset 4 units from the caller's 200 × 120 box.
        await expect(rects).toHaveCount(2);
        const first = rects.first();
        await expect(first).toHaveAttribute('x', '4');
        await expect(first).toHaveAttribute('y', '4');
        await expect(first).toHaveAttribute('width', '192');
        await expect(first).toHaveAttribute('height', '112');
        await expect(first).toHaveAttribute('stroke', '#123456');
    });

    test('serialises an svg that lives in another realm', async () => {
        const output = harness().locator('#serialized');
        const text = (await output.textContent()) ?? '';

        // A structural check passes across realms; an `instanceof` one would have thrown here.
        expect(text.startsWith('ERROR')).toBe(false);
        expect(text).toContain('<svg');
        expect(text).toContain('viewBox="0 0 40 20"');
        // The viewBox sizes the standalone document, which is what makes the file open at 40 × 20.
        expect(text).toContain('width="40"');
        expect(text).toContain('height="20"');
        expect(text).toContain('xmlns="http://www.w3.org/2000/svg"');

        const rootSize = await harness().evaluate((serialized) => {
            const parsed = new DOMParser().parseFromString(serialized, 'image/svg+xml');
            return {
                width: parsed.documentElement.getAttribute('width'),
                height: parsed.documentElement.getAttribute('height'),
            };
        }, text);
        expect(rootSize).toEqual({ width: '40', height: '20' });
    });
});
