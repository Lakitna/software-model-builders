/**
 * RISK-app-pyr-08 — canvas layer editing: selection, hover, resize, reorder, insert, limits.
 */
import { expect, test } from '@playwright/test';

import {
    gotoApp,
    layerBody,
    layerFills,
    layerLabels,
    layerWidth,
    modelHash,
    selectLayer,
    selection,
    toolbar,
} from './helpers';

const DEFAULT_LABELS = [
    'Multi-application',
    'Single application',
    'Part of application',
    'Unit',
    'Line of code',
];

/**
Nine layers pin the row height to its 50 px floor in the classic style, where the title band
(padding + titleSpace = 60) is almost exactly one row.
*/
const NINE_LAYER_MODEL = {
    version: 1,
    title: '',
    descriptor: '',
    layers: Array.from({ length: 9 }, (_, index) => ({
        label: `Layer ${String(index + 1)}`,
        notes: '',
        color: '#457b9d',
    })),
    widths: [0, 12, 24, 37, 49, 61, 73, 86, 98, 100],
};

test.describe('RISK-app-pyr-08 selection', () => {
    test('selects a layer on click and deselects on empty canvas', async ({ page }) => {
        await gotoApp(page);

        await selectLayer(page, 2);
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(2);

        const canvas = await page.locator('#pyramid-container').boundingBox();
        if (canvas === null) {
            throw new Error('The pyramid container has no box');
        }
        // Far left of the sheet, vertically centred: outside every layer.
        await page.mouse.click(canvas.x + 4, canvas.y + canvas.height / 2);

        await expect(selection(page)).toHaveCount(0);
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(0);
    });

    test('highlights the layer under the pointer', async ({ page }) => {
        await gotoApp(page);
        const box = await layerBody(page, 1).boundingBox();
        if (box === null) {
            throw new Error('Layer 1 has no box');
        }

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

        await expect(page.locator('#pyramid-container .hover-ui')).toHaveCount(1);
        await expect(page.locator('#pyramid-container .hover-outline')).toHaveCount(1);
    });
});

test.describe('RISK-app-pyr-49 resizing', () => {
    test('drags a width handle and widens the edge symmetrically', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await expect(page.locator('#pyramid-container .width-handle')).toHaveCount(4);
        const before = await layerWidth(page, 0);

        const handle = page.locator(
            '#pyramid-container .width-handle[data-edge="0"][data-side="right"]'
        );
        const box = await handle.boundingBox();
        if (box === null) {
            throw new Error('The width handle has no box');
        }

        const startX = box.x + box.width / 2;
        const startY = box.y + box.height / 2;
        await page.mouse.move(startX, startY);
        await page.mouse.down();
        await page.mouse.move(startX + 80, startY, { steps: 6 });
        await page.mouse.up();

        expect(await layerWidth(page, 0)).toBeGreaterThan(before);
        // The drag commits: the toolbar shows the new width.
        await expect(toolbar(page).locator('input[data-width-edge]').first()).not.toHaveValue('0');
    });

    test('drags a width handle and resizes both sides about the centre', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const handleCx = async (side: 'left' | 'right'): Promise<number> =>
            Number(
                await page
                    .locator(`#pyramid-container .width-handle[data-edge="0"][data-side="${side}"]`)
                    .getAttribute('cx')
            );

        const leftBefore = await handleCx('left');
        const rightBefore = await handleCx('right');
        const midpointBefore = (leftBefore + rightBefore) / 2;

        const handle = page.locator(
            '#pyramid-container .width-handle[data-edge="0"][data-side="right"]'
        );
        const box = await handle.boundingBox();
        if (box === null) {
            throw new Error('The width handle has no box');
        }
        const startX = box.x + box.width / 2;
        const startY = box.y + box.height / 2;

        await page.mouse.move(startX, startY);
        await page.mouse.down();
        try {
            await page.mouse.move(startX + 80, startY, { steps: 6 });
            // Read the live chrome before release: `onDragEnd` commits and the full render
            // rebuilds both handles from the stored width, which would hide a one-sided update.
            const leftAfter = await handleCx('left');
            const rightAfter = await handleCx('right');

            expect(leftAfter).toBeLessThan(leftBefore);
            expect(rightAfter).toBeGreaterThan(rightBefore);
            // Both sides moved by the same amount: the midpoint is unchanged within raster rounding.
            expect(Math.abs((leftAfter + rightAfter) / 2 - midpointBefore)).toBeLessThan(1);
        } finally {
            await page.mouse.up();
        }
    });

    test('pins the edge at 0 when a width handle is dragged past the centre', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);

        // Better pyramid: layer 1's top edge is 20 and its bottom edge is 40, so the top field is
        // unambiguous.
        await expect(toolbar(page).locator('input[data-width-edge="1"]')).toHaveValue('20');

        const canvasBox = await page.locator('#pyramid-container').boundingBox();
        if (canvasBox === null) {
            throw new Error('The pyramid container has no box');
        }
        const handle = page.locator(
            '#pyramid-container .width-handle[data-edge="1"][data-side="right"]'
        );
        const box = await handle.boundingBox();
        if (box === null) {
            throw new Error('The width handle has no box');
        }
        const startX = box.x + box.width / 2;
        const startY = box.y + box.height / 2;

        await page.mouse.move(startX, startY);
        await page.mouse.down();
        try {
            // Far left of the sheet, well past the centre: the signed distance is negative.
            await page.mouse.move(canvasBox.x + 4, startY, { steps: 8 });
        } finally {
            await page.mouse.up();
        }

        // The commit re-renders the stored width, which the clamp pinned at 0.
        await expect(toolbar(page).locator('input[data-width-edge="1"]')).toHaveValue('0');
        const leftX = await page
            .locator('#pyramid-container .width-handle[data-edge="1"][data-side="left"]')
            .getAttribute('cx');
        const rightX = await page
            .locator('#pyramid-container .width-handle[data-edge="1"][data-side="right"]')
            .getAttribute('cx');
        // Width 0 puts both sides on the centre; a negative width would leave the right handle to
        // the left of the left one.
        expect(rightX).toBe(leftX);
    });
});

test.describe('RISK-app-pyr-09 reordering', () => {
    test('drags a layer down without moving the silhouette', async ({ page }) => {
        await gotoApp(page);
        await expect(layerLabels(page)).toHaveText(DEFAULT_LABELS);
        const silhouette = await Promise.all(
            [0, 1, 2, 3, 4].map(async (index) => layerWidth(page, index))
        );

        const from = await layerBody(page, 0).boundingBox();
        const to = await layerBody(page, 1).boundingBox();
        if (from === null || to === null) {
            throw new Error('Layers have no boxes');
        }

        const x = from.x + from.width / 2;
        // The insertion point is a boundary, so the drag has to cross the midpoint of the next
        // row; the top half of row 1 still means "insert above row 1".
        await page.mouse.move(x, from.y + from.height * 0.25);
        await page.mouse.down();
        await page.mouse.move(x, to.y + to.height * 0.75, { steps: 8 });
        await page.mouse.up();

        await expect(layerLabels(page)).toHaveText([
            'Single application',
            'Multi-application',
            'Part of application',
            'Unit',
            'Line of code',
        ]);

        const after = await Promise.all(
            [0, 1, 2, 3, 4].map(async (index) => layerWidth(page, index))
        );
        expect(after).toEqual(silhouette);
    });

    test('draws the drop indicator on a layer boundary', async ({ page }) => {
        await gotoApp(page);
        const from = await layerBody(page, 2).boundingBox();
        if (from === null) {
            throw new Error('Layer 2 has no box');
        }
        const x = from.x + from.width / 2;
        const y = from.y + from.height * 0.25;

        await page.mouse.move(x, y);
        await page.mouse.down();
        try {
            await page.mouse.move(x, y + 30, { steps: 4 });

            const indicator = page.locator('#pyramid-container .drop-indicator');
            await expect(indicator).toHaveCount(1);
            const lineY = Number(await indicator.getAttribute('y1'));
            // Classic: padding 12 + titleSpace 48 + n * 86.
            const boundaries = [0, 1, 2, 3, 4, 5].map((n) => 60 + n * 86);
            expect(boundaries.some((boundary) => Math.abs(boundary - lineY) <= 1)).toBe(true);
        } finally {
            // A pointer left down holds `setPointerCapture` on the canvas, and Firefox then takes
            // far longer to tear the window down — release it even when an assertion fails.
            await page.mouse.up();
        }
    });

    test('moves a layer up one row when the rows hit the height floor', async ({ page }) => {
        // Nine layers: rows are 50 px and the title band is 48 px, so a drop origin of `padding`
        // shifts the target down by almost exactly one row and this drag resolves to "no move".
        await gotoApp(page, { hash: modelHash(NINE_LAYER_MODEL) });
        await expect(layerLabels(page)).toHaveCount(9);

        const above = await layerBody(page, 4).boundingBox();
        const from = await layerBody(page, 5).boundingBox();
        if (above === null || from === null) {
            throw new Error('Layers have no boxes');
        }

        const x = from.x + from.width / 2;
        await page.mouse.move(x, from.y + from.height * 0.25);
        await page.mouse.down();
        await page.mouse.move(x, above.y + above.height * 0.2, { steps: 6 });
        await page.mouse.up();

        await expect(layerLabels(page)).toHaveText([
            'Layer 1',
            'Layer 2',
            'Layer 3',
            'Layer 4',
            'Layer 6',
            'Layer 5',
            'Layer 7',
            'Layer 8',
            'Layer 9',
        ]);
    });
});

test.describe('RISK-app-pyr-38 drag updates', () => {
    test('updates the canvas in place instead of rebuilding it', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        // Width handle drag: the SVG element must survive every pointermove.
        const svg = await page.locator('#pyramid-container svg').elementHandle();
        const handle = page.locator(
            '#pyramid-container .width-handle[data-edge="0"][data-side="right"]'
        );
        const handleBox = await handle.boundingBox();
        if (handleBox === null) {
            throw new Error('The width handle has no box');
        }
        const startX = handleBox.x + handleBox.width / 2;
        const startY = handleBox.y + handleBox.height / 2;

        await page.mouse.move(startX, startY);
        await page.mouse.down();
        await page.mouse.move(startX + 60, startY, { steps: 4 });

        expect(await svg.evaluate((element) => element.isConnected)).toBe(true);
        await expect(page.locator('#pyramid-container .drag-badge')).toHaveCount(1);
        await page.mouse.up();

        // Layer drag: same element, and the drop line is created where it is needed.
        const from = await layerBody(page, 2).boundingBox();
        if (from === null) {
            throw new Error('Layer 2 has no box');
        }
        const x = from.x + from.width / 2;
        await page.mouse.move(x, from.y + from.height * 0.25);
        await page.mouse.down();
        const draggingSvg = await page.locator('#pyramid-container svg').elementHandle();
        await page.mouse.move(x, from.y + from.height * 0.25 + 40, { steps: 4 });

        expect(await draggingSvg.evaluate((element) => element.isConnected)).toBe(true);
        await expect(page.locator('#pyramid-container .drop-indicator')).toHaveCount(1);
        await page.mouse.up();
    });
});

test.describe('RISK-app-pyr-26 inserting', () => {
    test('inserts a layer from the + handle on the selected layer', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);

        const insert = page.locator('#pyramid-container .add-layer').first();
        await expect(page.locator('#pyramid-container .add-layer')).toHaveCount(2);
        const box = await insert.boundingBox();
        if (box === null) {
            throw new Error('The insert handle has no box');
        }

        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

        await expect(layerFills(page)).toHaveCount(6);
        await expect(selection(page)).toHaveCount(1);
    });

    test('bottom insert handle inserts below and selects the new layer', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);

        const handles = page.locator('#pyramid-container .add-layer');
        await expect(handles).toHaveCount(2);
        // DOM order is [selected, selected + 1]: top handle first, then the bottom one.
        await expect(handles.nth(0)).toHaveAttribute('data-add-edge', '1');
        await expect(handles.nth(1)).toHaveAttribute('data-add-edge', '2');

        const box = await handles.nth(1).boundingBox();
        if (box === null) {
            throw new Error('The bottom insert handle has no box');
        }

        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

        // The new layer lands at index 2, below the selected layer, and its generated label names it.
        await expect(layerLabels(page)).toHaveText([
            'Multi-application',
            'Single application',
            'Layer 3',
            'Part of application',
            'Unit',
            'Line of code',
        ]);

        // The selection is carried by the edge numbers, not the two-field count: selected = 2 gives
        // edges 2 and 3, where the old selected = 1 gave edges 1 and 2.
        await expect(toolbar(page).locator('input[data-width-edge]')).toHaveCount(2);
        await expect(toolbar(page).locator('input[data-width-edge="2"]')).toHaveCount(1);
        await expect(toolbar(page).locator('input[data-width-edge="3"]')).toHaveCount(1);
        await expect(toolbar(page).locator('input[data-width-edge="1"]')).toHaveCount(0);
    });

    test('shows no insert handles while nothing is selected', async ({ page }) => {
        await gotoApp(page);
        await expect(page.locator('#pyramid-container .add-layer')).toHaveCount(0);
    });
});
