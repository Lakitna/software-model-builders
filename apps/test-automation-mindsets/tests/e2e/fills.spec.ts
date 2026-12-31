/**
RISK-app-tam-12 / RISK-app-tam-33 / RISK-app-tam-59 — a region can be painted with a custom hatch, and
it paints at the alpha the colour picker stored.
*
 * The style's own recipe decides what it paints by default; a hatch the author picks is an explicit
 * override, so it reaches the sheet even where the style's own fill mode is solid (classic).
*/
import { expect, test, type Page } from '@playwright/test';
import {
    STORAGE_KEYS,
    choosePickerFill,
    openColorPicker,
    pickAlpha,
    pickColor,
    settledHash,
} from '@repo/e2e-support';
import { STYLE_MENU } from '@repo/styles';

import { decodeModel } from '../../src/model/wire';
import { gotoApp, sheet } from './helpers';

type DecodedModel = Awaited<ReturnType<typeof decodeModel>>;

function fillOverride(payload: DecodedModel, regionId: string) {
    if (payload === undefined) {
        return;
    }
    const { fills } = payload;
    return fills === undefined ? undefined : fills[regionId];
}

/**
A deliberate subset: classic is the one style whose halo proof the generated case adds.
*/
const FILL_STYLES = STYLE_MENU.filter((id) => ['classic'].includes(id));

/**
A pressable point inside a region: scan the sheet until the topmost element there is that region's
path. A region's bounding-box centre can fall outside its own wedge, and its label covers part of it.
*/
async function pressablePoint(page: Page, regionId: string): Promise<{ x: number; y: number }> {
    const point = await page.evaluate((id: string) => {
        const svg = document.querySelector('#test-automation-mindsets-container svg');
        if (svg === null) {
            return;
        }
        const selector = `[data-region="${id}"]`;
        const box = svg.getBoundingClientRect();
        for (let row = 1; row < 20; row += 1) {
            for (let column = 1; column < 20; column += 1) {
                const x = box.x + (box.width * column) / 20;
                const y = box.y + (box.height * row) / 20;
                // Matched by selector: this body is serialized into the page, so it must not lean
                // on the test runner's globals or on a typed element class.
                const element = document.elementFromPoint(x, y);
                if (element !== null && element.matches(selector)) {
                    return { x, y };
                }
            }
        }
    }, regionId);
    if (point === undefined) {
        throw new Error(`no pressable point found inside ${regionId}`);
    }
    return point;
}

/**
 * The colour the toolbar trigger shows, read from the same custom property its swatch paints.
 */
async function triggerColor(page: Page): Promise<string> {
    const color = await page
        .locator('#editor-toolbar .color-trigger-swatch')
        .evaluate((element) =>
            getComputedStyle(element).getPropertyValue('--preview-color').trim()
        );
    return color;
}

for (const styleId of FILL_STYLES) {
    test(`RISK-app-tam-33 / RISK-app-tam-59 a region takes a custom hatch (${styleId})`, async ({
        page,
    }) => {
        await gotoApp(page, { storage: { 'model-builders:style': styleId } });

        const point = await pressablePoint(page, 'cherry-pick');
        await page.mouse.click(point.x, point.y);

        // Selecting a region is what puts the picker in the toolbar.
        const trigger = page.locator('#editor-toolbar .color-trigger');
        await expect(trigger).toBeVisible();
        // …and it must be the region this test is about: the outline is drawn from the same polygon.
        await expect(sheet(page).locator('[data-selection="region"]')).toHaveAttribute(
            'd',
            (await sheet(page).locator('[data-region="cherry-pick"]').getAttribute('d')) ?? ''
        );
        // An ink-outlined style would swallow that dashed line, so it rides on a chip casing.
        const halo = sheet(page).locator('[data-selection-halo]');
        await expect(halo).toHaveCount(1);
        await expect(halo).toHaveAttribute(
            'd',
            (await sheet(page).locator('[data-region="cherry-pick"]').getAttribute('d')) ?? ''
        );
        await trigger.click();

        await page.getByRole('tab', { name: 'Pattern' }).click();
        // Scoped to the hatch chips: the preset row reuses the same wording for its swatches, and
        // the panel keeps one chip per visible hatch twice over (the tint row repeats them).
        await page
            .getByRole('group', { name: 'Patterns' })
            .getByRole('button', { name: 'Diagonal hatch' })
            .first()
            .click();

        const region = sheet(page).locator('[data-region="cherry-pick"]');
        const patternFill = /^url\(#tam-pat-\d+\)$/u;
        // Live: the sheet repaints while the picker is still open.
        await expect
            .poll(async () => {
                const fill = await region.getAttribute('fill');
                return fill;
            })
            .toMatch(patternFill);

        // Dismissing the picker with a press on the canvas — the natural gesture — must keep the
        // choice; it used to clear the selection first and throw the colour away.
        await page.mouse.click(point.x, point.y);
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect
            .poll(async () => {
                const fill = await region.getAttribute('fill');
                return fill;
            })
            .toMatch(patternFill);

        // The def it references must be in the document, or the fill paints nothing.
        const fill = await region.getAttribute('fill');
        const id = fill === null ? '' : fill.replaceAll(/^url\(#|\)$/gu, '');
        await expect(sheet(page).locator(`defs pattern[id="${id}"]`)).toHaveCount(1);
    });
}

/**
A press on another region dismisses the picker, and that press changes the selection before the
picker's deferred commit runs. The colour must still land on the region the picker opened on: a
commit to whatever is selected by then repaints the region the author pressed to get out of the way.
*/
test('RISK-app-tam-13 the dismissing press commits to the region it opened on', async ({
    page,
}) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);

    const popover = await openColorPicker(page, 'Colour');
    await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
    // No Enter: the press on the other region is the dismissing gesture, and it must be the one
    // that commits. `pickColor` presses Enter, which closes the picker before the selection moves.
    await expect(popover).toBeVisible();

    const other = await pressablePoint(page, 'multi-team');
    await page.mouse.click(other.x, other.y);

    await expect(popover).toHaveCount(0);
    const cherry = sheet(page).locator('[data-region="cherry-pick"]');
    const multiTeam = sheet(page).locator('[data-region="multi-team"]');
    await expect
        .poll(async () => {
            const fill = await cherry.getAttribute('fill');
            return fill;
        })
        .toBe('#123456');
    await expect(multiTeam).not.toHaveAttribute('fill', '#123456');
    // The dismissing press really did change the selection — otherwise the case proves nothing.
    await expect(sheet(page).locator('[data-selection="region"]')).toHaveAttribute(
        'd',
        (await multiTeam.getAttribute('d')) ?? ''
    );

    // The share link stores only the colour the author picked. The dismissal commit must not write
    // the newly selected region's own ramp as an override: `regionShape` (`render/paint.ts:47`)
    // prefers any override through its `??` (`:54`), so a value equal to the ramp still freezes that
    // region across a later style switch.
    const link = await settledHash(page);
    const encoded = new URLSearchParams(link.replace(/^#/u, '')).get('p') ?? '';
    const payload = await decodeModel(encoded);
    const cherryOverride = fillOverride(payload, 'cherry-pick');
    expect(cherryOverride === undefined ? undefined : cherryOverride.color).toBe('#123456');
    expect(fillOverride(payload, 'multi-team')).toBeUndefined();
});

/**
A style or theme switch repaints the sheet from a new ramp, but it does not replace the model object,
so the undo identity check cannot see it. A pristine draft must be reseeded from the active style's
ramp; otherwise the trigger and the reopened picker keep showing the previous style's colour, and an
edit made from that stale colour writes an override that freezes the region across later switches.
*/
test('RISK-app-tam-40 a style or theme switch re-seeds a pristine region draft', async ({
    page,
}) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const fill = async (): Promise<string | null> => {
        const value = await region.getAttribute('fill');
        return value;
    };
    const before = await fill();
    expect(before).not.toBeNull();
    expect(await triggerColor(page)).toBe(before);

    // A pointer press on the style control is an outside press, so the picker stays closed; the
    // switch must reseed the pristine draft for the new style's ramp.
    await page.locator('#btn-style').click();
    await page.locator('#style-menu').getByRole('button', { name: 'High contrast' }).click();
    await expect.poll(fill).not.toBe(before);
    const afterStyle = await fill();
    expect(await triggerColor(page)).toBe(afterStyle);

    let popover = await openColorPicker(page, 'Colour');
    await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue(afterStyle ?? '');
    await popover.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(page.locator('.color-popover')).toHaveCount(0);

    // The toggle flips the theme before the editor renders; the draft must follow the dark ramp.
    await page.locator('#btn-theme').click();
    await expect.poll(fill).not.toBe(afterStyle);
    const afterTheme = await fill();
    expect(await triggerColor(page)).toBe(afterTheme);

    popover = await openColorPicker(page, 'Colour');
    await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue(afterTheme ?? '');
    await popover.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(page.locator('.color-popover')).toHaveCount(0);

    // An untouched Enter on a pristine draft writes nothing: the settled link carries no override.
    const link = await settledHash(page);
    const encoded = new URLSearchParams(link.replace(/^#/u, '')).get('p') ?? '';
    const payload = await decodeModel(encoded);
    expect(fillOverride(payload, 'cherry-pick')).toBeUndefined();
});

/**
The fix resyncs only a pristine draft: an author's in-flight colour must survive the switch. The
outside press on the style control dismisses the picker and its deferred commit writes the edit, while
the changed style id must not reseed over it.
*/
test('RISK-app-tam-40 a style switch keeps an in-flight region draft', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);
    const region = sheet(page).locator('[data-region="cherry-pick"]');

    const popover = await openColorPicker(page, 'Colour');
    await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
    await expect(popover).toBeVisible();

    await page.locator('#btn-style').click();
    await page.locator('#style-menu').getByRole('button', { name: 'High contrast' }).click();
    await expect(page.locator('.color-popover')).toHaveCount(0);
    // The dismissing press closed the picker; its deferred commit writes the authored colour.
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toBe('#123456');

    // A dismissal arms the picker's guard window (`DISMISS_GUARD_MS` in `@repo/ui`'s placement
    // module), so a reopen is ignored until it elapses. Poll a click until the popover appears
    // rather than hard-coding the window.
    const popoverAfter = page.locator('.color-popover');
    await expect
        .poll(async () => {
            if ((await popoverAfter.count()) > 0) {
                return true;
            }
            await page.locator('#editor-toolbar .color-trigger').click();
            return (await popoverAfter.count()) > 0;
        })
        .toBe(true);
    await expect(popoverAfter).toBeVisible();
    await expect(popoverAfter.locator('input[aria-label="Hex colour"]')).toHaveValue('#123456');
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);

    const link = await settledHash(page);
    const encoded = new URLSearchParams(link.replace(/^#/u, '')).get('p') ?? '';
    const payload = await decodeModel(encoded);
    const cherryOverride = fillOverride(payload, 'cherry-pick');
    expect(cherryOverride === undefined ? undefined : cherryOverride.color).toBe('#123456');
});

/**
Undo restores the model, but the picker's draft is taken from the pre-undo model: if the draft is not
rebuilt, the next close writes the undone colour back as a fresh edit. The draft must follow the model
object replacement, while an in-flight draft survives an ordinary repaint (the dismissing-press case).
*/
test('RISK-app-tam-39 undo rebuilds the picker draft and the next close does not restore the undone fill', async ({
    page,
}) => {
    await gotoApp(page);
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);
    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const before = (await region.getAttribute('fill')) ?? '';
    expect(before).not.toBe('');

    await pickColor(page, 'Colour', '#123456');
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toBe('#123456');

    await page.keyboard.press('Control+z');
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toBe(before);
    // The trigger is seeded from the same draft the picker writes, so it reverts with the sheet.
    const trigger = page.locator('#editor-toolbar .color-trigger-swatch');
    await expect
        .poll(async () => {
            const value = await trigger.evaluate((element) =>
                getComputedStyle(element).getPropertyValue('--preview-color').trim()
            );
            return value;
        })
        .toBe(before);

    // Close the picker without picking anything: the draft it holds must be the restored model's,
    // not the undone colour it was taken from.
    await openColorPicker(page, 'Colour');
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toBe(before);

    // No override was authored: the default model has no fills, so the settled link must carry none.
    const link = await settledHash(page);
    const encoded = new URLSearchParams(link.replace(/^#/u, '')).get('p') ?? '';
    const payload = await decodeModel(encoded);
    expect(fillOverride(payload, 'cherry-pick')).toBeUndefined();
});

/**
Deleting a marker while its picker is open must not leave the picker mounted on a target that no
longer exists: the deleted target rebuilds the draft, which closes the picker and hides the trigger.
Elsewhere the picker keeps its in-flight draft, so a deleting press cannot strand an edit on the model.
*/
test('RISK-app-tam-38 deleting the selected marker while its picker is open leaves no draft', async ({
    page,
}) => {
    await gotoApp(page);
    await page.getByRole('button', { name: 'Add marker' }).click();
    await sheet(page).click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    await expect(page.locator('.color-popover')).toBeVisible();
    await page.keyboard.press('Delete');

    // The deletion rebuilds the draft, so the marker is gone, the popover has been closed and
    // unmounted, and the trigger is hidden.
    await expect(sheet(page).locator('[data-marker]')).toHaveCount(0);
    await expect(page.locator('.color-popover')).toHaveCount(0);
    await expect(page.locator('#editor-toolbar .color-trigger')).toBeHidden();
});

/**
A region is painted from the same `ShapeFill` as a marker, so its Gradient tab must reach the sheet
and leave a def behind: a `url(#…)` with no matching `linearGradient` paints nothing. The fill also
has to survive the draft round trip a reselect starts.
*/
test('RISK-app-tam-14 a region takes a custom gradient', async ({ page }) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);

    await choosePickerFill(page, 'Gradient', 'Custom gradient');

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const gradientFill = /^url\(#tam-grad-\d+\)$/u;
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toMatch(gradientFill);

    const fill = await region.getAttribute('fill');
    const id = fill === null ? '' : fill.replaceAll(/^url\(#|\)$/gu, '');
    const gradientRamp = sheet(page).locator(`defs linearGradient[id="${id}"]`);
    await expect(gradientRamp).toHaveCount(1);
    // A ramp needs at least two stops; one stop paints a solid colour under a gradient reference.
    expect(await gradientRamp.locator('stop').count()).toBeGreaterThanOrEqual(2);

    // Select another region, then come back: `syncDraft()` rebuilds this region's draft.
    const other = await pressablePoint(page, 'multi-team');
    await page.mouse.click(other.x, other.y);
    await page.mouse.click(first.x, first.y);

    await expect
        .poll(async () => {
            const current = await region.getAttribute('fill');
            return current;
        })
        .toMatch(gradientFill);
    await expect(sheet(page).locator(`defs linearGradient[id="${id}"]`)).toHaveCount(1);
});

/**
 * A hatch is a fill override like any other: it must survive the draft round trip that a reselect
 * starts. The marker's solid draft is deliberately not the region's copy — if the two share one
 * builder, selecting away and back strips the hatch and the next commit writes it out.
 */
test('RISK-app-tam-59 a region keeps its hatch when reselected and the picker is dismissed', async ({
    page,
}) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Pattern' }).click();
    await page
        .getByRole('group', { name: 'Patterns' })
        .getByRole('button', { name: 'Diagonal hatch' })
        .first()
        .click();
    await page.keyboard.press('Escape');

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const patternFill = /^url\(#tam-pat-\d+\)$/u;
    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toMatch(patternFill);

    // Select another region, then come back: `syncDraft()` rebuilds this region's draft.
    const other = await pressablePoint(page, 'multi-team');
    await page.mouse.click(other.x, other.y);
    await page.mouse.click(first.x, first.y);

    // Open and dismiss the picker without choosing anything: the commit rewrites the draft.
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);

    await expect
        .poll(async () => {
            const fill = await region.getAttribute('fill');
            return fill;
        })
        .toMatch(patternFill);
});

/**
 * The picker must not hold the canvas hostage: once it has been used and dismissed, a press on a
 * region still selects. (A guard that skipped canvas presses while the picker was "open" swallowed
 * every interaction after the first fill.)
 */
test('RISK-app-tam-32 the canvas still selects after the picker has been used', async ({
    page,
}) => {
    await gotoApp(page);
    const first = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(first.x, first.y);
    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Pattern' }).click();
    await page
        .getByRole('group', { name: 'Patterns' })
        .getByRole('button', { name: 'Cross hatch' })
        .first()
        .click();
    await page.mouse.click(first.x, first.y);

    // The outline already follows Cherry-pick from the first press, so a selection existing proves
    // nothing: read the pressed region's own path and require the outline to have moved to it.
    const firstD = await sheet(page).locator('[data-region="cherry-pick"]').getAttribute('d');
    const second = await pressablePoint(page, 'multi-team');
    await page.mouse.click(second.x, second.y);
    const secondD = await sheet(page).locator('[data-region="multi-team"]').getAttribute('d');
    expect(secondD).not.toBeNull();
    expect(firstD).not.toBe(secondD);
    const selection = sheet(page).locator('[data-selection="region"]');
    await expect(selection).toHaveCount(1);
    await expect(selection).toHaveAttribute('d', secondD ?? '');
    await expect(selection).not.toHaveAttribute('d', firstD ?? '');
    await expect(page.locator('#editor-toolbar .color-trigger')).toBeVisible();
});

/**
The alpha the picker stores is the alpha the region paints, on the path the author sees: the colour
picker's alpha row reaches `fill-opacity` on the same `[data-region]` element, live while the picker
is open, and the border stays the style's. Deleting the attribute from `appendRegions` reds this
case, which is why it exists next to the unit case that only resolves the number.
*/
test('RISK-app-tam-12 a region paints at the alpha the picker stored', async ({ page }) => {
    await gotoApp(page);
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    // No override: the style's ramp paints, and the region is fully opaque.
    await expect(region).toHaveAttribute('fill-opacity', '1');

    await pickAlpha(page, 'Colour', 40);

    await expect(region).toHaveAttribute('fill-opacity', '0.4');
});

test('RISK-app-tam-12 a region’s alpha never reaches its border', async ({ page }) => {
    await gotoApp(page);
    const point = await pressablePoint(page, 'cherry-pick');
    await page.mouse.click(point.x, point.y);

    const region = sheet(page).locator('[data-region="cherry-pick"]');
    const stroke = (await region.getAttribute('stroke')) ?? '';
    const strokeWidth = (await region.getAttribute('stroke-width')) ?? '';
    expect(stroke).not.toBe('');
    expect(await region.getAttribute('stroke-opacity')).toBeNull();

    await pickAlpha(page, 'Colour', 40);

    // Alpha belongs to the fill; the border keeps the style's stroke and weight, and never fades.
    await expect(region).toHaveAttribute('fill-opacity', '0.4');
    await expect(region).toHaveAttribute('stroke', stroke);
    await expect(region).toHaveAttribute('stroke-width', strokeWidth);
    expect(await region.getAttribute('stroke-opacity')).toBeNull();
});
