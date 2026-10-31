/**
Opening, reading and committing `@repo/ui`'s colour picker.

The picker is one component with one DOM contract (`agent_memory/chrome-ui.md`), so the helpers that
drive it live once: a label is the stable hook, only one popover exists at a time, and `Escape`
commits rather than cancels.
*/

import { type Locator, type Page, expect } from '@playwright/test';

/**
The colour picker's trigger inside the editor toolbar, by its accessible name — `Layer colour`,
`Pattern colour`, `Gradient start`, `Curve colour`, ….

The label is the stable contract (`@repo/ui`'s picker never changes it, only its `title`); both apps
put their toolbar on `#editor-toolbar`.
*/
export function colorTrigger(page: Page, label: string): Locator {
    return page.locator(`#editor-toolbar .color-trigger[aria-label="${label}"]`);
}

/**
Open a picker and wait for its popover. Only one popover exists at a time — it is appended to
`<body>` on open and removed on close — so this locator is unambiguous by construction.
*/
export async function openColorPicker(page: Page, label: string): Promise<Locator> {
    await colorTrigger(page, label).click();
    const popover = page.locator('.color-popover');
    await expect(popover).toBeVisible();
    return popover;
}

/**
Open the picker of whatever is selected, without naming it. The accessible name changes with the
fill (`Layer colour` vs `Pattern colour` vs `Gradient start`), so a spec that has just picked a fill
cannot use `openColorPicker`.
*/
export async function openSelectedColorPicker(page: Page): Promise<Locator> {
    await page.locator('#editor-toolbar .color-trigger:visible').first().click();
    const popover = page.locator('.color-popover');
    await expect(popover).toBeVisible();
    return popover;
}

/**
Choose a fill kind — `Colour` / `Pattern` / `Gradient` — and the chip named by its accessible label.

The popover STAYS OPEN: a fill choice is the start of dressing it, not the end, and the close is the
single history entry. So this commits with `Escape`, which applies rather than reverts.
*/
export async function choosePickerFill(
    page: Page,
    tab: 'Colour' | 'Pattern' | 'Gradient',
    chip: string
): Promise<void> {
    const popover = await openSelectedColorPicker(page);
    await popover.getByRole('tab', { name: tab }).click();
    await popover.locator(`.color-fill-chip[aria-label="${chip}"]`).click();
    await expect(popover).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);
}

/**
Commit the open picker from the keyboard. There is no Done button: `Enter` in either code field (or
in a channel value) commits and closes, and an outside press does the same.
*/
export async function commitColorPicker(page: Page): Promise<void> {
    await page.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(page.locator('.color-popover')).toHaveCount(0);
}

/**
Type a colour into the open picker and commit. `value` is anything the picker accepts: `#rrggbb`,
`rgb(...)` or `hsl(...)`.
*/
export async function pickColor(page: Page, label: string, value: string): Promise<void> {
    const popover = await openColorPicker(page, label);
    await popover.locator('input[aria-label="Hex colour"]').fill(value);
    await popover.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(popover).toBeHidden();
}

/**
Set the alpha percentage in the open picker and commit. This is the only opacity control the apps
have, so the helpers name it plainly.
*/
export async function pickAlpha(page: Page, label: string, percent: number): Promise<void> {
    const popover = await openColorPicker(page, label);
    const field = popover.locator('input[aria-label="Alpha value"]');
    await field.fill(String(percent));
    await field.press('Enter');
    await expect(popover).toBeHidden();
}
