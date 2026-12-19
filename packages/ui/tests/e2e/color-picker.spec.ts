/**
 * The shared colour picker's contract — the assertions that used to be duplicated in both apps'
 * `color-picker.spec.ts`.
 *
 * What is proven here is the COMPONENT: its anatomy, its geometry, its commit and dismiss rules, and
 * its fill tabs against fixed fill data. What is app-specific (which shape is selected, how a live
 * edit patches the canvas, how the toolbar survives a repaint, how a style's own hatch opens the
 * right tab) deliberately stays in each app's suite.
 *
 * One page serves the whole file. A browser context per test is the expensive part of a component
 * suite and buys nothing here, because the harness is built to be put back to its boot state
 * (`#reset`). Recents are module state inside the picker and survive a reset, so no test may assume
 * the recent row starts empty.
 *
 * No fonts are loaded by the harness, so nothing here may assert on text width.
 */
import { type Locator, type Page, expect, test } from '@playwright/test';

const PAGE = '/';
const TRIGGER = '.color-trigger';
const POPOVER = '.color-popover';

/**
The one page this file drives, behind a holder and an accessor rather than a module-level `let`:
assigning a top-level variable from inside a function trips
`unicorn/no-top-level-assignment-in-function` (the same reason the harness keeps its fixture state in
an object). It is created once for the whole file — a browser context per test is the expensive part
of a component suite — and every test puts the fixture back with `#reset` instead of reloading.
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

test.beforeEach(async () => {
    const page = harness();
    // The harness logs its boot counters once the reset has rebuilt the picker: that line is the
    // completion signal, because the reset itself is one task behind the dismissing press.
    await page.locator('#reset').click();
    await expect(page.locator('#events')).toHaveText('input:0 change:0');
});

async function openPicker(): Promise<Locator> {
    const page = harness();
    await page.locator(TRIGGER).click();
    const popover = page.locator(POPOVER);
    await expect(popover).toBeVisible();
    return popover;
}

async function drag(selector: string, from: number, to: number): Promise<void> {
    const page = harness();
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

test.describe('RISK-pkg-ui-10 the popover', () => {
    test('opens with the fill tabs, the model tabs, presets, alpha and both text fields', async () => {
        const popover = await openPicker();

        await expect(popover.locator('.color-preset').first()).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Colour code"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hex colour"]')).toBeVisible();
        await expect(popover.locator('[role="tab"]', { hasText: 'Colour' })).toHaveCount(1);
        await expect(popover.locator('[role="tab"]', { hasText: 'Pattern' })).toHaveCount(1);
        await expect(popover.locator('[role="tab"]', { hasText: 'Gradient' })).toHaveCount(1);
    });

    test('shows one model at a time, in the order HSV, RGB, HSL', async () => {
        const popover = await openPicker();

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

    test('gives every channel a slider beside its exact value, spaced like the alpha row', async () => {
        const popover = await openPicker();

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

    test('uses a horizontal-resize cursor and keeps three digits in the value column', async () => {
        const popover = await openPicker();
        await popover.getByRole('tab', { name: 'RGB' }).click();

        const red = popover.locator('input[aria-label="Red"]');
        expect(await red.evaluate((element) => getComputedStyle(element).cursor)).toBe('ew-resize');

        const field = popover.locator('input[aria-label="Red value"]');
        await field.fill('255');
        expect(await field.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
            true
        );
    });

    test('describes the colour both ways, and follows the active model', async () => {
        const popover = await openPicker();
        const code = popover.locator('input[aria-label="Colour code"]');

        await expect(popover.locator('.color-preview-swatch')).toBeVisible();
        // HSV leads and has no CSS function of its own, so the code field shows rgb().
        await expect(code).toHaveValue(/^rgba?\(/u);
        await popover.getByRole('tab', { name: 'HSL' }).click();
        await expect(code).toHaveValue(/^hsla?\(/u);
    });

    test('accepts rgb() and hsl() in either text field, not just hex', async () => {
        const popover = await openPicker();
        await popover.getByRole('tab', { name: 'RGB' }).click();
        const code = popover.locator('input[aria-label="Colour code"]');
        const hex = popover.locator('input[aria-label="Hex colour"]');
        const channel = (label: string) => popover.locator(`input[aria-label="${label} value"]`);

        // Either field parses any format, and the channels show what it parsed.
        await code.fill('rgb(0, 128, 0)');
        await expect(channel('Green')).toHaveValue('128');
        await expect(channel('Blue')).toHaveValue('0');

        await hex.fill('hsl(240 100% 50%)');
        await expect(channel('Red')).toHaveValue('0');
        await expect(channel('Blue')).toHaveValue('255');
    });

    test('remembers the chosen model across a reload', async () => {
        const page = harness();
        const popover = await openPicker();
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await page.keyboard.press('Escape');
        await expect(page.locator(POPOVER)).toBeHidden();

        expect(await page.evaluate(() => localStorage.getItem('model-builders:color-model'))).toBe(
            'rgb'
        );

        // A fresh load reads the stored model, so the choice outlives this instance of the picker.
        await page.reload();
        const reopened = await openPicker();
        await expect(reopened.getByRole('tab', { name: 'RGB' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        await expect(reopened.locator('input[aria-label="Red"]')).toBeVisible();
    });

    test('opening it focuses no input', async () => {
        const page = harness();
        await openPicker();

        expect(
            await page.evaluate(() => {
                const active = document.activeElement;
                return active === null ? '' : active.tagName;
            })
        ).not.toBe('INPUT');
    });

    test('opens under its trigger and its clamp stops inside the viewport', async () => {
        const page = harness();
        const popover = await openPicker();
        const triggerBox = await page.locator(TRIGGER).boundingBox();
        const freshBox = await popover.boundingBox();
        if (triggerBox === null || freshBox === null) {
            throw new TypeError('the trigger or the fresh popover has no box');
        }

        // REGRESSION: the shared gutter shifts a fixed popover's box away from its `left` style
        // value, so a style-space write opened every picker ~15 px right of its trigger.
        expect(Math.abs(freshBox.x - triggerBox.x)).toBeLessThanOrEqual(1);

        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();

        const viewport = page.viewportSize();
        try {
            // 320 − 300 − 8 = 12 is the furthest left the box may be clamped; a style-space write
            // puts the rendered right edge 7 px past the viewport instead.
            await page.setViewportSize({ width: 320, height: 900 });
            const clamped = await openPicker();
            const box = await clamped.boundingBox();
            if (box === null) {
                throw new TypeError('the clamped popover has no box');
            }
            const innerWidth = await page.evaluate(() => globalThis.innerWidth);
            expect(box.x + box.width).toBeLessThanOrEqual(innerWidth - 8 + 1);
        } finally {
            if (viewport !== null) {
                await page.setViewportSize(viewport);
            }
        }
    });

    test('the drag handle moves it, keeping it inside the viewport', async () => {
        const page = harness();
        const popover = await openPicker();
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
        expect(Math.round(after === null ? -1 : after.x)).toBe(Math.round(before.x + 40));
        expect(Math.round(after === null ? -1 : after.y)).toBe(Math.round(before.y + 30));
        await expect(popover).toBeVisible();
    });
});

test.describe('RISK-pkg-ui-25 preset apply', () => {
    test('a preset click applies its colour as one live edit and does not commit', async () => {
        const page = harness();
        const popover = await openPicker();
        const preset = popover.locator('.color-preset').first();
        const presetColour = await preset.evaluate(
            (element) => getComputedStyle(element).backgroundColor
        );

        await preset.click();

        // A preset is a starting point, not a decision: it paints the shape live (one `onInput`)
        // and stays open with no commit, so the close that follows is the single history entry.
        await expect(page.locator('#events')).toHaveText('input:1 change:0');
        await expect(popover).toBeVisible();
        const applied = await page
            .locator(`${TRIGGER} .color-trigger-swatch`)
            .evaluate((element) => getComputedStyle(element, '::after').backgroundColor);
        expect(applied).toBe(presetColour);
    });
});

test.describe('RISK-pkg-ui-10 commits and dismissal', () => {
    test('a slider drag repaints live and never commits or closes', async () => {
        const page = harness();
        await openPicker();
        await page.getByRole('tab', { name: 'HSL' }).click();

        await drag('input[aria-label="Hue"]', 0.3, 0.1);

        // REGRESSION: the slider's `change` used to commit, which dismissed the popover on release.
        await expect(page.locator(POPOVER)).toBeVisible();
        await page.locator('.tall').click({ position: { x: 5, y: 5 } });
        // Any number of live inputs is fine — they coalesce per animation frame — but exactly one
        // commit, and it is the outside press that makes it.
        await expect(page.locator('#events')).toHaveText(/^input:[1-9]\d* change:1$/u);
    });

    test('Escape applies, and remembers the colour as a recent', async () => {
        const page = harness();
        const popover = await openPicker();

        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await page.keyboard.press('Escape');

        await expect(page.locator(POPOVER)).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:1 change:1');

        // Reopening shows the colour in the shared recent row, which is the way back after Escape.
        const reopened = await openPicker();
        await expect(reopened.locator('.color-recents')).toBeVisible();
        await expect(reopened.getByTitle('Recently used #123456')).toBeVisible();
    });

    test('an Enter on an untouched hex field commits without a live input', async () => {
        const page = harness();
        const popover = await openPicker();
        await popover.locator('input[aria-label="Hex colour"]').press('Enter');
        await expect(popover).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:0 change:1');
    });

    test('an Enter on an untouched HSL code field commits without a live input', async () => {
        const page = harness();
        const first = await openPicker();
        const hex = first.locator('input[aria-label="Hex colour"]');
        await hex.fill('#010203');
        await hex.press('Enter');
        await expect(first).toBeHidden();

        const second = await openPicker();
        await second.getByRole('tab', { name: 'HSL' }).click();
        const code = second.locator('input[aria-label="Colour code"]');
        await expect(code).toHaveValue(/^hsl/u);
        await code.press('Enter');
        await expect(second).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:1 change:2');
    });

    test('an Enter after a typed colour reports it once and commits', async () => {
        const page = harness();
        const popover = await openPicker();
        const hex = popover.locator('input[aria-label="Hex colour"]');
        await hex.fill('#123456');
        await hex.press('Enter');
        await expect(popover).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:1 change:1');
    });

    test('an outside press commits exactly once', async () => {
        const page = harness();
        await openPicker();

        await page.locator('.tall').click({ position: { x: 5, y: 5 } });

        await expect(page.locator(POPOVER)).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:0 change:1');
    });

    test('a press on an editable target closes it WITHOUT committing', async () => {
        const page = harness();
        await openPicker();

        // The press that dismisses the popover is also the press that opens an app's inline editor;
        // committing here would re-render the canvas and destroy the editor before it anchors.
        await page.locator('#editable').click();

        await expect(page.locator(POPOVER)).toBeHidden();
        await expect(page.locator('#events')).toHaveText('input:0 change:0');
    });

    test('closing it never scrolls the page', async () => {
        const page = harness();
        await openPicker();

        // Open at the top (the trigger must be clicked, which auto-scrolls), then scroll the document
        // away from it: closing must not jump back, which is what restoring focus used to do.
        await page.evaluate(() => {
            globalThis.scrollTo(0, 600);
        });
        const scrolled = await page.evaluate(() => globalThis.scrollY);
        expect(scrolled).toBeGreaterThan(0);

        await page.keyboard.press('Escape');
        await expect(page.locator(POPOVER)).toBeHidden();

        expect(await page.evaluate(() => globalThis.scrollY)).toBe(scrolled);
    });

    test('stays at the same viewport position when the page scrolls', async () => {
        const page = harness();
        const popover = await openPicker();
        const before = await popover.boundingBox();
        if (before === null) {
            throw new TypeError('the popover has no box');
        }

        await page.evaluate(() => {
            globalThis.scrollBy(0, 150);
        });
        await page.waitForTimeout(150);

        // `position: fixed`: it is anchored to the viewport, not to the document.
        const after = await popover.boundingBox();
        expect(Math.round(after === null ? -1 : after.y)).toBe(Math.round(before.y));
        await expect(popover).toBeVisible();
    });
});

test.describe('RISK-pkg-ui-10 fill tabs', () => {
    test('opens on the tab the style paints, before anything is picked', async () => {
        const popover = await openPicker();

        // The harness's style hatches, so Pattern is already selected.
        await expect(popover.getByRole('tab', { name: 'Pattern' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
    });

    test('a tab click leaves its own kind applied', async () => {
        const popover = await openPicker();

        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await expect(popover.locator('.color-fill-panel').first()).toBeVisible();
        await expect(popover.locator('.color-fill-chip[data-pattern]').first()).toBeVisible();

        await popover.getByRole('tab', { name: 'Gradient' }).click();
        const stops = popover.locator('.color-stop-chip');
        await expect(stops).toHaveCount(2);
    });

    test('the gradient rows write through to the fill data', async () => {
        const popover = await openPicker();
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        const stops = popover.locator('.color-stop-chip');
        await expect(stops).toHaveCount(2);

        // Add deepens the ramp: the stops that were already shown keep their colours.
        const before = await stops.evaluateAll((buttons) =>
            buttons.slice(0, 2).map((button) => button.getAttribute('style') ?? '')
        );

        await popover.locator('button[aria-label="Add a stop after the selected one"]').click();
        await expect(stops).toHaveCount(3);
        const after = await stops.evaluateAll((buttons) =>
            buttons.slice(0, 2).map((button) => button.getAttribute('style') ?? '')
        );
        expect(after).toEqual(before);

        await popover.locator('button[aria-label="Remove the selected stop"]').click();
        await expect(stops).toHaveCount(2);

        // The Angle row is a channel row like any other, and it reads the chips' own value. This
        // style hatches, so its gradient is only a chip palette: `Custom gradient` seeds the colour
        // (and therefore the default diagonal), not the style's first ramp.
        await expect(popover.locator('input[aria-label="Gradient angle value"]')).toHaveValue(
            '135'
        );
    });
});

test.describe('RISK-pkg-ui-10 the trigger', () => {
    test('shows the fill it would open with, hatch and ramp included', async () => {
        const page = harness();
        const swatch = page.locator(`${TRIGGER} .color-trigger-swatch`);
        const painted = async (property: string): Promise<string> => {
            const value = await swatch.evaluate(
                (element, name) => getComputedStyle(element, '::after').getPropertyValue(name),
                property
            );
            return value;
        };

        // The style hatches, so the trigger shows the tile the shape paints — not a solid dot
        // standing in for it.
        expect(await painted('mask-image')).toContain('data:image/svg');
        // The swatch itself paints nothing: a solid background behind the mask shows through the
        // hatch's gaps and turns the tile back into a block.
        expect(await swatch.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(
            'rgba(0, 0, 0, 0)'
        );

        // A gradient swaps the tile for the ramp.
        const popover = await openPicker();
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');

        expect(await painted('background-image')).toContain('linear-gradient');
        expect(await painted('mask-image')).not.toContain('data:image/svg');
    });
});
