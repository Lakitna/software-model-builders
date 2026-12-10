/**
 * RISK-app-pyr-32 — toolbar: history, presets, shapes, layer tools, width fields.
 */
import { type Page, expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import {
    applyPreset,
    applyShape,
    gotoApp,
    layerBody,
    layerFills,
    layerLabels,
    layerWidth,
    presetSelect,
    selectLayer,
    shapeSelect,
    toolbar,
} from './helpers';

const DEFAULT_LABELS = [
    'Multi-application',
    'Single application',
    'Part of application',
    'Unit',
    'Line of code',
];

function undoButton(page: Page) {
    return toolbar(page).locator('button[title="Undo (Ctrl+Z)"]');
}

function redoButton(page: Page) {
    return toolbar(page).locator('button[title="Redo (Ctrl+Y or Ctrl+Shift+Z)"]');
}

function deleteButton(page: Page) {
    return toolbar(page).locator('button[title="Delete the selected layer (Del)"]');
}

test.describe('RISK-app-pyr-59 history', () => {
    test('undo and redo reflect availability', async ({ page }) => {
        await gotoApp(page);

        await expect(undoButton(page)).toBeDisabled();
        await expect(redoButton(page)).toBeDisabled();

        await applyPreset(page, 'Empty');
        await expect(layerFills(page)).toHaveCount(3);
        await expect(undoButton(page)).toBeEnabled();

        await undoButton(page).click();
        await expect(layerFills(page)).toHaveCount(5);
        await expect(layerLabels(page)).toHaveText(DEFAULT_LABELS);
        await expect(redoButton(page)).toBeEnabled();

        await redoButton(page).click();
        await expect(layerFills(page)).toHaveCount(3);
    });
});

test.describe('RISK-app-pyr-32 presets', () => {
    const PRESETS: [string, number][] = [
        ['Original pyramid', 3],
        ['Average pyramid', 4],
        ['Original trophy', 4],
        ['Original honeycomb', 3],
        ['Empty', 3],
    ];

    for (const [name, layerCount] of PRESETS) {
        test(`applies "${name}" and resets the select`, async ({ page }) => {
            await gotoApp(page);

            await expect(presetSelect(page).locator('option')).toHaveText([
                'Use preset…',
                'Original pyramid',
                'Average pyramid',
                'Better pyramid',
                'Original trophy',
                'Original honeycomb',
                'Empty',
            ]);

            await applyPreset(page, name);

            await expect(layerFills(page)).toHaveCount(layerCount);
            await expect(presetSelect(page)).toHaveValue('');
            // Applying a preset clears any selection.
            await expect(page.locator('#pyramid-container .selection-outline')).toHaveCount(0);
        });
    }

    test('applying "Empty" replaces the previous widths', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');

        // Empty's widths are 100 for every layer, so a boot Better width left in place makes the
        // top and bottom layers differ.
        expect(await layerWidth(page, 0)).toBeCloseTo(await layerWidth(page, 2), 0);
    });

    test('applying a preset clears the previous selection', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        // A live selection: the outline and the toolbar's two width fields are present.
        await expect(page.locator('#pyramid-container .selection-outline')).toHaveCount(1);
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(2);

        // Same five-layer preset as boot: index 0 stays in range, so only the explicit clear in
        // the picker can drop the selection.
        await applyPreset(page, 'Better pyramid');

        await expect(page.locator('#pyramid-container .selection-outline')).toHaveCount(0);
        await expect(page.locator('.add-layer')).toHaveCount(0);
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(0);
    });

    test('reapplying a preset after an edit returns the shipped model', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');

        // Capture what the preset paints rather than hard-coding its palette hex.
        const shipped = await layerFills(page).first().getAttribute('fill');

        await selectLayer(page, 0);
        await pickColor(page, 'Layer colour', '#123456');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#123456');

        // A second application must clone the static preset, not return the layer edited above.
        await applyPreset(page, 'Empty');
        await expect(layerFills(page).first()).toHaveAttribute('fill', shipped ?? '');
    });
});

test.describe('RISK-app-pyr-06 shapes', () => {
    const SHAPES = [
        'Pyramid',
        'Inverted pyramid',
        'Honeycomb',
        'Rectangle',
        'Trophy',
        'Eiffel tower',
        'Inverted Eiffel tower',
        'Hourglass',
    ];

    test('lists every shape, resets the select, and rewrites the edges', async ({ page }) => {
        await gotoApp(page);

        await expect(shapeSelect(page).locator('option')).toHaveText(['Apply shape…', ...SHAPES]);

        for (const name of SHAPES) {
            await applyShape(page, name);
            await expect(shapeSelect(page), name).toHaveValue('');
            await expect(layerFills(page), name).toHaveCount(5);
        }

        // Same boot: the geometry each shape writes, checked on the two that are not a plain ladder.
        await applyShape(page, 'Rectangle');
        const rectangle = await Promise.all(
            [0, 1, 2, 3, 4].map(async (index) => layerWidth(page, index))
        );
        for (const width of rectangle) {
            expect(width).toBeCloseTo(rectangle[0], 1);
        }

        await applyShape(page, 'Inverted pyramid');
        const top = await layerWidth(page, 0);
        const bottom = await layerWidth(page, 4);
        expect(top).toBeGreaterThan(bottom);

        await applyShape(page, 'Hourglass');
        const hourglassTop = await layerWidth(page, 0);
        const hourglassWaist = await layerWidth(page, 2);
        expect(hourglassTop).toBeGreaterThan(hourglassWaist);
    });
});

test.describe('RISK-app-pyr-07 layer tools', () => {
    test('shows the selection-only controls only while a layer is selected', async ({ page }) => {
        await gotoApp(page);

        await expect(toolbar(page).locator('select')).toHaveCount(2);
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(0);

        await selectLayer(page, 0);

        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(2);
        await expect(deleteButton(page)).toBeEnabled();
        await expect(
            toolbar(page).locator('button[title="Move the selected layer up"]')
        ).toBeDisabled();
    });

    test('the width fields clamp, commit and change the geometry', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const topField = toolbar(page).locator('input[data-width-edge]').first();
        await expect(topField).toHaveValue('0');
        const before = await layerWidth(page, 0);

        await topField.fill('40');
        await topField.press('Tab');
        await expect(topField).toHaveValue('40');
        expect(await layerWidth(page, 0)).toBeGreaterThan(before);

        await topField.fill('150');
        await topField.press('Tab');
        await expect(topField).toHaveValue('100');
    });

    test('the width field repaints for every keystroke, not only on commit', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const topField = toolbar(page).locator('input[data-width-edge="0"]');
        const before = (await layerBody(page, 0).getAttribute('d')) ?? '';
        const beforeWidth = await layerWidth(page, 0);

        // Clear to the layer's existing top width, then type one digit. No blur, no Tab.
        await topField.fill('');
        await topField.press('4');
        // The painted outline follows the model live. `layerWidth` cannot see this half: layer 0's
        // wider bottom edge still governs the bounding box, so a top-edge-only change moves no box.
        await expect(layerBody(page, 0)).not.toHaveAttribute('d', before);

        // The commit half: the second digit reads 40 and Tab widens the silhouette past the baseline.
        await topField.press('0');
        await topField.press('Tab');
        await expect(topField).toHaveValue('40');
        expect(await layerWidth(page, 0)).toBeGreaterThan(beforeWidth);
    });

    test('moves the selected layer and deletes it', async ({ page }) => {
        await gotoApp(page);
        await expect(layerLabels(page)).toHaveText(DEFAULT_LABELS);

        await selectLayer(page, 0);
        await toolbar(page).locator('button[title="Move the selected layer down"]').click();
        await expect(layerLabels(page)).toHaveText([
            'Single application',
            'Multi-application',
            'Part of application',
            'Unit',
            'Line of code',
        ]);

        await deleteButton(page).click();
        await expect(layerFills(page)).toHaveCount(4);
    });

    test('disables delete at the one-layer minimum', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');

        await selectLayer(page, 0);
        await deleteButton(page).click();
        await expect(layerFills(page)).toHaveCount(2);

        await selectLayer(page, 0);
        await deleteButton(page).click();
        await expect(layerFills(page)).toHaveCount(1);

        await selectLayer(page, 0);
        await expect(deleteButton(page)).toBeDisabled();
    });
});
