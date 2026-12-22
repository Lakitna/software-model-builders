/**
Toolbar controls every builder renders from `@repo/ui`.

The preset picker's accessible name is the contract: `createPresetPicker` fixes it to `Use preset`,
so a helper can find it by name rather than by a positional `select` index — a second `<select>` in
the toolbar once broke six locators. Both builders' suites applied a preset with their own copy of
this call; it lives here so a new builder gets it for free.
*/

import type { Page } from '@playwright/test';

/**
The toolbar's preset picker, by its stable accessible name.
*/
export function presetPicker(page: Page) {
    return page.locator('#editor-toolbar select[aria-label="Use preset"]');
}

/**
Apply one of the toolbar presets by its visible name.
*/
export async function applyPreset(page: Page, name: string): Promise<void> {
    await presetPicker(page).selectOption({ label: name });
}
