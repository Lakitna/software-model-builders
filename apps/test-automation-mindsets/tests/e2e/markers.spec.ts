/**
RISK-app-tam-52 / RISK-app-tam-53 — markers: place one, type on it, drag it, delete it. The pointer path only; what a
marker *is* is the unit tier's business.
*/
import { expect, test, type Page } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';
import { RENDER_TIMEOUT_MS, STORAGE_KEYS, applyPreset, settledHash } from '@repo/e2e-support';
import { contrastRatio } from '@repo/styles';

import { createDefaultModel } from '../../src/model';
import { getStyle } from '../../src/styles';
import { gotoApp, sheet } from './helpers';

test('RISK-app-tam-52 places, edits, drags and deletes a marker', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    // Press inside the plot, well inside the cherry-pick band.
    await svg.click({ position: { x: 320, y: 500 } });

    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);

    // A freshly placed marker opens in the inline editor.
    const editor = page.locator('.inline-editor');
    await expect(editor).toBeVisible();
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    // A marker wraps its words inside the plate; a short label stays on one line.
    await expect(marker).toContainText('Smoke suite');

    // Drag the body: the plate's position must move.
    const body = marker.locator('[data-marker-body]');
    const before = await body.getAttribute('x');
    const box = await body.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 - 40, { steps: 6 });
    await page.mouse.up();
    await expect(body).not.toHaveAttribute('x', before ?? '');

    // The selection survives the drag, so Delete removes it without another click (a click on a
    // selected marker now opens the inline editor, which would swallow the key).
    await page.keyboard.press('Delete');
    await expect(svg.locator('[data-marker]')).toHaveCount(0);
});

test('RISK-app-tam-52 double-clicking the plane places a marker at the pointer', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    // No arming: the double-click itself is the gesture. The point is on the open plane and clear of
    // the region labels, which a double-click may not place through (an armed press may).
    await svg.dblclick({ position: { x: 700, y: 420 } });

    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);

    // It opens in the inline editor, focused, exactly as an armed placement does.
    const editor = page.locator('.inline-editor');
    await expect(editor).toBeVisible();
    await expect(editor).toBeFocused();
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(marker).toContainText('Smoke suite');
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
});

test('RISK-app-tam-52 double-clicking a marker keeps its click and adds nothing', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    // Place one marker the armed way, then commit its text.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // A double-click on the marker's own plate types on that marker; the new branch must not also
    // place a marker under the pointer.
    await svg.locator('[data-marker-body]').dblclick();
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect(editor).toBeVisible();
});

test('RISK-app-tam-46 the Simplified preset swaps the mindset parameters', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    // The full model's polygons follow the curves; the simplified ones are rectangles.
    const full = await svg.locator('[data-region]').first().getAttribute('d');
    await applyPreset(page, 'Simplified');

    await expect(svg.locator('[data-region]')).toHaveCount(5);
    const simplified = await svg.locator('[data-region]').first().getAttribute('d');
    expect(simplified).not.toBe(full);
    // Four corners and a close: a rectangle.
    expect(simplified?.match(/[ML]/gu)).toHaveLength(4);

    // The simplified geometry has one avoid block where the full one has three. The hatch is off
    // by default, so switch it on to count them.
    await page.getByLabel('Show avoid zones').check();
    await expect(svg.locator('[data-avoid]')).toHaveCount(1);
});

test('RISK-app-tam-52 clicking a selected marker types on it again', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toContainText('Smoke');

    // The marker stays selected after it is placed, so a plain click opens the same field again.
    await svg.locator('[data-marker-body]').click();
    await expect(editor).toBeVisible();
    await editor.fill('Contract tests');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toContainText('Contract');
});

test('RISK-app-tam-52 a stationary band press on a selected marker opens the field', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // Deselect first: the first press of the pair is the one that selects the marker.
    await svg.click({ position: { x: 900, y: 200 } });
    await expect(svg.locator('[data-selection="marker"]')).toHaveCount(0);

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');
    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    const band = { x: box.x + 4.5, y: box.y + box.height / 2 };

    // First press: selects the marker and re-renders the sheet, replacing the plate node.
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.up();

    // Second press within the double-click window, with no move at all: it lands on the border
    // band, so `onPointerDown`'s body gate keeps it a band gesture and `onPointerUp`'s
    // not-moved-and-selected tail opens the field.
    await page.mouse.down();
    await page.mouse.up();

    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue('Smoke suite');
    // The band press opened the field and did not pull a leader. Count under the leader group:
    // the marker is selected here, so it carries the arrow-arm glyph whether or not a leader exists.
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);
});

test('RISK-app-tam-52 dragging never selects the text on the sheet', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    // The sheet is a drawing: its words follow the pyramid's sheet rule and are never selectable,
    // so the inline editor — a sibling of the svg — keeps typing selectable.
    await expect(svg).toHaveCSS('user-select', 'none');

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const selection = async () => page.evaluate(() => globalThis.getSelection()?.toString() ?? '');

    // Start the drag on the marker's own words: the plate moves and leaves no highlight behind.
    const plate = svg.locator('[data-marker-body]');
    const wordsBox = await svg.locator('[data-marker-text] text').first().boundingBox();
    if (wordsBox === null) {
        throw new Error('the marker text has no box');
    }
    const beforeX = await plate.getAttribute('x');
    await page.mouse.move(wordsBox.x + wordsBox.width / 2, wordsBox.y + wordsBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
        wordsBox.x + wordsBox.width / 2 + 120,
        wordsBox.y + wordsBox.height / 2 + 60,
        { steps: 6 }
    );
    await page.mouse.up();
    await expect(plate).not.toHaveAttribute('x', beforeX ?? '');
    expect(await selection()).toBe('');

    // A press that starts on an axis label is a press on the sheet, not on a document: sweeping
    // along the tick row would otherwise select the whole sheet's words.
    const zero = await svg.getByText('0%', { exact: true }).boundingBox();
    const hundred = await svg.getByText('100%', { exact: true }).boundingBox();
    if (zero === null || hundred === null) {
        throw new Error('the axis labels have no box');
    }
    await page.mouse.move(zero.x + zero.width / 2, zero.y + zero.height / 2);
    await page.mouse.down();
    await page.mouse.move(hundred.x + hundred.width / 2, hundred.y + hundred.height / 2, {
        steps: 10,
    });
    await page.mouse.up();
    expect(await selection()).toBe('');
});

test('RISK-app-tam-28 a region name is editable and survives the round trip', async ({ page }) => {
    await gotoApp(page);
    const label = () =>
        sheet(page).locator('[data-edit-field="region-label"][data-region-id="first-steps"]');

    await expect(label()).toHaveText('First steps');
    // A label belongs to a thing you can select, so the first press selects the region…
    const box = await label().boundingBox();
    if (box === null) {
        throw new Error('the label has no box');
    }
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(sheet(page).locator('[data-selection="region"]')).toHaveCount(1);

    // …and a press on the selected region's label types on it.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const editor = page.locator('.inline-editor');
    await expect(editor).toBeVisible();
    await editor.fill('Start here');
    await editor.press('Enter');
    await expect(label()).toHaveText('Start here');

    // The name is model data, so the share link carries it.
    await page.waitForTimeout(400);
    await page.reload();
    await expect(label()).toHaveText('Start here');
});

test('RISK-app-tam-16 a long suite name stays one bounded plate and is announced', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);
    const full =
        'Contract tests for the checkout service and its payment adapters, plus refunds and webhooks';

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 360, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill(full);
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);
    // One plate, not one box per wrapped line.
    await expect(svg.locator('[data-marker-body]')).toHaveCount(1);
    const width = Number(await svg.locator('[data-marker-body]').getAttribute('width'));
    expect(width).toBeLessThanOrEqual(192);
    await expect(marker).toContainText('…');
    // The full sentence is still available, in the tooltip and in the hidden inventory.
    await expect(marker.locator('title')).toHaveText(full);
    await expect(page.locator('[data-marker-summary]')).toContainText(
        'Contract tests for the checkout service'
    );
});

test('RISK-app-tam-18 the marker picker offers Colour and Gradient but never Pattern', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    const visibleTabs = page.locator('.color-fill-tabs [role="tab"]:visible');
    await expect(visibleTabs).toHaveText(['Colour', 'Gradient']);

    // The Gradient tab applies a ramp; the words sit on an inset paper pad, so contrast holds.
    await page.getByRole('tab', { name: 'Gradient' }).click();
    const marker = svg.locator('[data-marker]');
    await expect(marker.locator('[data-marker-body]')).toHaveAttribute('fill', /^url\(#tam-grad-/u);
    await expect(marker.locator('[data-marker-pad]')).toHaveCount(1);

    const padFill = await marker.locator('[data-marker-pad]').getAttribute('fill');
    const textFill = await marker.locator('[data-marker-text] text').first().getAttribute('fill');
    expect(padFill).not.toBeNull();
    expect(textFill).not.toBeNull();
    expect(contrastRatio(textFill ?? '#000000', padFill ?? '#ffffff')).toBeGreaterThanOrEqual(4.5);
});

test('RISK-app-tam-37 a stored marker opacity is clamped on the gradient plate', async ({
    page,
}) => {
    // A foreign payload can carry any finite opacity; the plate paints the shared 0.05–1 range.
    const stops = ['#1f4e79', '#e8e8e8'];
    const encoded = await encodeHashPayload({
        ...createDefaultModel(),
        markers: [
            {
                id: 'lo',
                text: 'Low',
                at: { x: 30, y: 5 },
                fill: { color: '#1f4e79', gradientColors: stops, opacity: 0 },
            },
            {
                id: 'hi',
                text: 'High',
                at: { x: 70, y: 5 },
                fill: { color: '#1f4e79', gradientColors: stops, opacity: 5 },
            },
        ],
    });
    await gotoApp(page, { hash: `#p=${encoded}` });

    const svg = sheet(page);
    const lo = svg.locator('[data-marker-body="lo"]');
    const hi = svg.locator('[data-marker-body="hi"]');
    await expect(lo).toHaveAttribute('fill', /^url\(#tam-grad-/u);
    await expect(hi).toHaveAttribute('fill', /^url\(#tam-grad-/u);
    // The attribute is DOM-only, so this is the tier that can see the clamp reach the paint.
    await expect(lo).toHaveAttribute('fill-opacity', '0.05');
    await expect(hi).toHaveAttribute('fill-opacity', '1');
});

test("RISK-app-tam-17 a marker with no fill paints its region's colour", async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    // (320, 500) is inside the cherry-pick band, ramp slot 1.
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const plateFill = await svg.locator('[data-marker-body]').getAttribute('fill');
    const plateStroke = await svg.locator('[data-marker-body]').getAttribute('stroke');
    const textFill = await svg.locator('[data-marker-text] text').first().getAttribute('fill');
    expect(plateFill).toBe(getStyle('classic').regions.light[1]);
    // The body is the region colour, so the region ring is 1:1 against it and the guard falls to ink.
    expect(plateStroke).toBe(getStyle('classic').canvas.light.markerInk);
    expect(textFill).not.toBeNull();
    expect(contrastRatio(textFill ?? '#000000', plateFill ?? '#ffffff')).toBeGreaterThanOrEqual(
        4.5
    );
});

test('RISK-app-tam-18 a picked colour paints the body in a pattern-mode style', async ({
    page,
}) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.style]: 'draftsman' } });
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    const hex = page.getByLabel('Hex colour');
    await hex.fill('#123456');
    await hex.press('Enter');
    await page.keyboard.press('Escape');

    await expect(svg.locator('[data-marker-body]')).toHaveAttribute('fill', '#123456');
    // #123456 is too dark for the region ring to clear 3:1, so the border falls back to the ink.
    await expect(svg.locator('[data-marker-body]')).toHaveAttribute(
        'stroke',
        getStyle('draftsman').canvas.light.markerInk
    );
});

test('RISK-app-tam-18 a marker with a legacy hatch still paints a picked colour', async ({
    page,
}) => {
    const encoded = await encodeHashPayload({
        ...createDefaultModel(),
        markers: [
            {
                id: 'legacy-hatch',
                text: 'Smoke suite',
                at: { x: 40, y: 10 },
                fill: { color: '#1f4e79', fillPattern: 'cross', patternColor: '#ff0000' },
            },
        ],
    });
    await gotoApp(page, { hash: `#p=${encoded}` });

    const svg = sheet(page);
    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);
    // The stored fill still carries the old hatch fields; the picker must still treat it as solid.
    await marker.locator('[data-marker-body]').click();
    await page.locator('#editor-toolbar .color-trigger').click();
    const hex = page.getByLabel('Hex colour');
    await hex.fill('#123456');
    await hex.press('Enter');
    await page.keyboard.press('Escape');

    await expect(marker.locator('[data-marker-body]')).toHaveAttribute('fill', '#123456');
});

test('RISK-app-tam-19 a dark picked fill flips the text to a legible colour', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    const hex = page.getByLabel('Hex colour');
    await hex.fill('#101010');
    await hex.press('Enter');

    const plateFill = await svg.locator('[data-marker-body]').getAttribute('fill');
    const plateStroke = await svg.locator('[data-marker-body]').getAttribute('stroke');
    const textFill = await svg.locator('[data-marker-text] text').first().getAttribute('fill');
    expect(plateFill).toBe('#101010');
    // #101010 is dark enough that the region ring clears 3:1 against it and keeps the region colour.
    expect(plateStroke).toBe(getStyle('classic').regions.light[1]);
    expect(textFill).not.toBeNull();
    expect(contrastRatio(textFill ?? '#000000', plateFill ?? '#ffffff')).toBeGreaterThanOrEqual(
        4.5
    );
});

test('RISK-app-tam-15 keeps a long plate inside the SVG at the right edge', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 1200, y: 300 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('a'.repeat(30));
    await editor.press('Enter');

    const svgBox = await svg.boundingBox();
    const plateBox = await svg.locator('[data-marker-body]').boundingBox();
    if (svgBox === null || plateBox === null) {
        throw new Error('the sheet or the plate has no box');
    }
    expect(plateBox.x).toBeGreaterThanOrEqual(svgBox.x - 1);
    expect(plateBox.x + plateBox.width).toBeLessThanOrEqual(svgBox.x + svgBox.width + 1);
});

test('RISK-app-tam-52 a short label gets the minimum plate', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('CI');
    await editor.press('Enter');

    const plate = svg.locator('[data-marker-body]');
    expect(Number(await plate.getAttribute('width'))).toBeGreaterThanOrEqual(48);
    expect(Number(await plate.getAttribute('height'))).toBeGreaterThanOrEqual(40);
});

test('RISK-app-tam-53 dragging the border band pulls a leader with an arrowhead', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }

    // The outer border band is the leader grip; the body is the centre.
    await page.mouse.move(box.x + 4.5, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 80, box.y + box.height / 2 + 30, { steps: 6 });
    await page.mouse.up();

    // A casing line and the coloured line, plus the filled arrowhead.
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);

    // The drawn line stops at the base of the arrowhead, not at its apex: the ink line (the thinner
    // of the two) ends about an `ARROW_HEAD` (11 px) short of the head's tip, so no round cap or
    // casing shows past the point.
    const lines = await marker.locator('[data-marker-leader] line').evaluateAll((nodes) =>
        nodes.map((node) => ({
            x2: Number(node.getAttribute('x2')),
            y2: Number(node.getAttribute('y2')),
            strokeWidth: Number(node.getAttribute('stroke-width')),
        }))
    );
    let [ink] = lines;
    for (const line of lines) {
        if (line.strokeWidth < ink.strokeWidth) {
            ink = line;
        }
    }
    const d = await marker.locator('[data-marker-leader] path').getAttribute('d');
    if (d === null) {
        throw new Error('the arrowhead path has no d');
    }
    const tipMatch = /^M(?<tipX>\S+)\s+(?<tipY>\S+)/u.exec(d);
    if (tipMatch?.groups === undefined) {
        throw new Error('the arrowhead path does not begin at a point');
    }
    const tipX = Number(tipMatch.groups.tipX);
    const tipY = Number(tipMatch.groups.tipY);
    expect(Math.hypot(ink.x2 - tipX, ink.y2 - tipY)).toBeGreaterThanOrEqual(10);

    // The shaft is 6 px since 2026-11-28 (`STROKE.leader` 3 → 6); the head's base stays 18 px
    // (`ARROW_HALF` 9) between its two wing points.
    expect(ink.strokeWidth).toBe(6);
    const wings = d
        .matchAll(/L(?<x>\S+)\s+(?<y>\S+)/gu)
        .map((match) => ({
            x: Number(match.groups?.x),
            y: Number(match.groups?.y),
        }))
        .toArray();
    expect(wings).toHaveLength(2);
    const [wingA, wingB] = wings;
    expect(Math.hypot(wingA.x - wingB.x, wingA.y - wingB.y)).toBeCloseTo(18, 3);

    // The head carries the same casing as the shaft as an open run behind the filled triangle: the
    // shaft's casing is the ink's `+ 2` (1 px each side), so the head is stroked at that same `+ 2`
    // halo — its border is no wider than the line's, rather than an `ink + 2` stroke showing 4 px
    // outside the wing edges.
    const headCasing = marker.locator('[data-marker-leader] polyline');
    await expect(headCasing).toHaveCount(1);
    const casingWidth = Math.max(...lines.map((line) => line.strokeWidth));
    const halo = casingWidth - ink.strokeWidth;
    expect(halo).toBe(2);
    expect(Number(await headCasing.getAttribute('stroke-width'))).toBe(halo);
});

test('RISK-app-tam-53 a press on the painted outer border pulls a leader, not a region', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');
    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }

    // `boundingBox()` includes the plate's stroke, so `box.x + 1` is the painted outer half of the
    // border, outside the plate path. It must pull a leader, not fall through to a region press.
    await page.mouse.move(box.x + 1, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 80, box.y + box.height / 2 + 30, { steps: 6 });
    await page.mouse.up();

    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    await expect(svg.locator('[data-selection="marker"]')).toHaveCount(1);
    await expect(svg.locator('[data-selection="region"]')).toHaveCount(0);
});

test('RISK-app-tam-53 a band press inside the double-click window still pulls a leader', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');

    // Deselect first: a press on an already-selected plate opens the field on pointerup, which
    // would defeat the case.
    await svg.click({ position: { x: 900, y: 200 } });
    await expect(svg.locator('[data-selection="marker"]')).toHaveCount(0);

    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    const band = { x: box.x + 4.5, y: box.y + box.height / 2 };

    // First press: selects the marker and re-renders the sheet, replacing the plate node.
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.up();

    // Second press within the double-click window, this time on the border band and dragged: it
    // must stay a leader gesture, not open the field.
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.move(band.x - 60, band.y + 20, { steps: 6 });
    await page.mouse.up();

    // A casing line and the coloured line, plus the filled arrowhead.
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);
    await expect(editor).not.toBeVisible();
});

test('RISK-app-tam-53 a band press inside the double-click window pulls an existing leader again', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');
    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    const band = { x: box.x + 4.5, y: box.y + box.height / 2 };

    // Pull a leader out of the border band with a single move (no `steps`, which would cost enough
    // round trips to fall out of the window).
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.move(band.x - 80, band.y + 30);
    await page.mouse.up();

    // Nothing but the two attribute reads may sit between the pull press and the re-grab press: an
    // `expect` here costs a round trip and, on a loaded runner, delays the re-grab past the
    // `DOUBLE_PRESS_MS` window, so the case would pass for the wrong reason.
    const line = marker.locator('[data-marker-leader] line').first();
    const beforeX = await line.getAttribute('x2');
    const beforeY = await line.getAttribute('y2');

    // Immediately re-grab the band inside the double-click window and drag: it must move the
    // existing leader, not open the field.
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.move(band.x - 40, band.y - 20);
    await page.mouse.up();

    // A casing line and the coloured line, plus the filled arrowhead. The leader group persists
    // through a move, so these counts belong after the re-grab, not between the presses.
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);

    await expect(line).not.toHaveAttribute('x2', beforeX ?? '');
    await expect(line).not.toHaveAttribute('y2', beforeY ?? '');
    await expect(editor).not.toBeVisible();
});

test('RISK-app-tam-53 a double-click with an armed arrow sets the tip and does not open the field', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // Arm the selected marker's arrow control: the next press on the sheet is its tip.
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );

    // One gesture, one outcome: the first press writes the tip, the second must not also open the
    // field. The double-click lands well clear of the plate.
    const target = { x: 900, y: 300 };
    await svg.dblclick({ position: target });

    await expect(marker).toHaveCount(1);
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    await expect(editor).toHaveCount(0);

    // The leader ends at the press point: the selected marker's tip handle sits there.
    const svgBox = await svg.boundingBox();
    if (svgBox === null) {
        throw new Error('the sheet has no box');
    }
    const gripBox = await svg.locator('[data-marker-leader-grip]').boundingBox();
    if (gripBox === null) {
        throw new Error('the tip handle has no box');
    }
    const distance = Math.hypot(
        gripBox.x + gripBox.width / 2 - (svgBox.x + target.x),
        gripBox.y + gripBox.height / 2 - (svgBox.y + target.y)
    );
    expect(distance).toBeLessThan(12);
});

test('RISK-app-tam-53 the arrow control arms the press that sets the tip', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // A selected marker shows the control; an unselected one never does.
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    await expect(control).toBeVisible();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );

    // The next press anywhere on the sheet is the arrow's tip, 80 px out from the control.
    await page.mouse.click(
        controlBox.x + controlBox.width / 2 + 80,
        controlBox.y + controlBox.height / 2
    );

    // The leader grew with its arrowhead, and its tip carries a visible handle.
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);
    await expect(svg.locator('[data-marker-leader-grip]')).toBeVisible();

    // Deselecting hides both affordances; nothing is painted on an unselected marker.
    await svg.click({ position: { x: 1100, y: 120 } });
    await expect(svg.locator('[data-marker-arrow-arm]')).toHaveCount(0);
    await expect(svg.locator('[data-marker-leader-grip]')).toHaveCount(0);
});

test('RISK-app-tam-53 dragging the arrow control pulls the leader', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // The marker is selected, so it draws the control beside the plate.
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    const start = {
        x: controlBox.x + controlBox.width / 2,
        y: controlBox.y + controlBox.height / 2,
    };

    // Press the control and drag: the same gesture as the tip handle, so the tip follows the
    // pointer from the first movement instead of waiting for a second press.
    const release = { x: start.x + 80, y: start.y };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(release.x, release.y, { steps: 8 });
    await page.mouse.up();

    // One leader: the casing line and the ink line, plus the filled arrowhead.
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);

    // The tip carries a visible handle, and the handle sits at the release point rather than back
    // on the control the gesture started from.
    const grip = svg.locator('[data-marker-leader-grip]');
    await expect(grip).toBeVisible();
    const distanceTo = async (point: { x: number; y: number }): Promise<number> => {
        const box = await grip.boundingBox();
        if (box === null) {
            throw new Error('the tip handle has no box');
        }
        return Math.hypot(box.x + box.width / 2 - point.x, box.y + box.height / 2 - point.y);
    };
    expect(await distanceTo(release)).toBeLessThan(12);
    expect(await distanceTo(start)).toBeGreaterThan(40);

    // A second drag from the control re-points that one leader: a marker has one target, so no
    // second arrow appears.
    const second = { x: start.x + 40, y: start.y + 90 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(second.x, second.y, { steps: 8 });
    await page.mouse.up();

    await expect(svg.locator('[data-marker-leader]')).toHaveCount(1);
    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);
    expect(await distanceTo(second)).toBeLessThan(12);
});

test('RISK-app-tam-53 an armed placement wins a press on the arrow control', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toHaveCount(1);

    // Arm placement, then press the selected marker's arrow control: the press places a marker, the
    // way arming the toolbar control and pressing the chart always does (`RISK-app-tam-53`), instead
    // of starting a leader drag.
    await page.getByRole('button', { name: 'Add marker' }).click();
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );

    await expect(svg.locator('[data-marker]')).toHaveCount(2);
    const placed = page.locator('.inline-editor');
    await placed.fill('Second suite');
    await placed.press('Enter');

    // The placement consumed the press: no leader was armed on the first marker.
    await expect(svg.locator('[data-marker]')).toHaveCount(2);
    await expect(svg.locator('[data-marker-leader]')).toHaveCount(0);
});

test('RISK-app-tam-53 an armed arrow is abandoned by a placement', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('First suite');
    await editor.press('Enter');

    // A press that never moves on the selected marker's arrow control arms the next sheet press as
    // the tip; the affordance is `pointer-events: none`, so the press is a raw click at its centre.
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );

    // Arm placement and put a second marker down: a placement is a selection change, so it abandons
    // the armed arrow the way every other selection change does.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 800, y: 500 } });
    const placed = page.locator('.inline-editor');
    await placed.fill('Second suite');
    await placed.press('Enter');

    // The next press on the empty sheet must not write the first marker's tip.
    await svg.click({ position: { x: 1100, y: 120 } });
    await expect(svg.locator('[data-marker-leader]')).toHaveCount(0);
});

test('RISK-app-tam-53 a preset pick abandons an armed arrow', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // A press that never moves on the selected marker's arrow control arms the next sheet press as
    // its tip.
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );

    // A preset replaces every marker, so the armed arrow belongs to nothing and the pick must clear
    // it through the selection.
    await applyPreset(page, 'Simplified');
    await expect(svg.locator('[data-marker]')).toHaveCount(0);

    // The next press is a plain region press again, not a tip write eaten by the stale arm.
    await svg.click({ position: { x: 320, y: 500 } });
    await expect(svg.locator('[data-selection="region"]')).toHaveCount(1);
    await expect(svg.locator('[data-marker-leader]')).toHaveCount(0);

    // With "Add marker" armed that same press places a marker instead, and still nothing is armed.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 800, y: 500 } });
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Add marker' })).toHaveAttribute(
        'aria-pressed',
        'false'
    );
});

test('RISK-app-tam-53 dragging the tip handle moves the leader', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );
    await page.mouse.click(
        controlBox.x + controlBox.width / 2 + 80,
        controlBox.y + controlBox.height / 2
    );

    const grip = svg.locator('[data-marker-leader-grip]');
    await expect(grip).toBeVisible();
    const line = marker.locator('[data-marker-leader] line').first();
    const beforeX = await line.getAttribute('x2');
    const beforeY = await line.getAttribute('y2');

    const gripBox = await grip.boundingBox();
    if (gripBox === null) {
        throw new Error('the tip handle has no box');
    }
    await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(gripBox.x + gripBox.width / 2 + 60, gripBox.y + gripBox.height / 2 + 40, {
        steps: 6,
    });
    await page.mouse.up();

    await expect(line).not.toHaveAttribute('x2', beforeX ?? '');
    await expect(line).not.toHaveAttribute('y2', beforeY ?? '');
});

test('RISK-app-tam-53 the arrow affordances show the pointer cursor', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);
    const container = page.locator('#test-automation-mindsets-container');

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // Arm the arrow control, then press to give the marker a tip, so both affordances are on the
    // sheet at once.
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );
    await page.mouse.click(
        controlBox.x + controlBox.width / 2 + 80,
        controlBox.y + controlBox.height / 2
    );

    // The control answers the pointer...
    await page.mouse.move(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );
    await expect(container).toHaveCSS('cursor', 'pointer');

    // ...and so does the handle on the leader's tip.
    const gripBox = await svg.locator('[data-marker-leader-grip]').boundingBox();
    if (gripBox === null) {
        throw new Error('the tip handle has no box');
    }
    await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2);
    await expect(container).toHaveCSS('cursor', 'pointer');

    // Over the sheet's empty margin the default arrow returns.
    const sheetBox = await svg.boundingBox();
    if (sheetBox === null) {
        throw new Error('the sheet has no box');
    }
    await page.mouse.move(sheetBox.x + 3, sheetBox.y + 3);
    await expect(container).not.toHaveCSS('cursor', 'pointer');
});

test('RISK-app-tam-53 right-clicking an arrow handle removes the leader', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    // Both affordances belong to the selected marker; no leader exists yet.
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    const controlCentre = {
        x: controlBox.x + controlBox.width / 2,
        y: controlBox.y + controlBox.height / 2,
    };
    await expect(control).toBeVisible();

    // The native menu is outside the page, so a document bubble listener records whether the canvas
    // handler cancelled it. Bubble phase, so the canvas handler has already run; the slot is read
    // back through `Reflect`, not a new `data-*` hook.
    await page.evaluate(() => {
        const slot = { prevented: false, fired: 0 };
        Reflect.set(globalThis, 'contextMenuProbe', slot);
        document.addEventListener('contextmenu', (event) => {
            slot.prevented = event.defaultPrevented;
            slot.fired += 1;
        });
    });
    const probe = async (): Promise<{ prevented: boolean; fired: number }> =>
        page.evaluate(() => {
            const slot: unknown = Reflect.get(globalThis, 'contextMenuProbe');
            if (
                typeof slot !== 'object' ||
                slot === null ||
                !('prevented' in slot) ||
                !('fired' in slot) ||
                typeof slot.prevented !== 'boolean' ||
                typeof slot.fired !== 'number'
            ) {
                throw new Error('the context menu probe is not installed');
            }
            return { prevented: slot.prevented, fired: slot.fired };
        });

    // A marker with no leader: a right-click on the control suppresses the menu, removes nothing
    // and writes no history entry. A commit repaints by replacing the svg, so a property set on the
    // painted sheet surviving the click is what proves no commit (and so no history push) ran.
    await svg.evaluate((element) => {
        Reflect.set(element, 'contextMenuStamp', 'kept');
    });
    await page.mouse.click(controlCentre.x, controlCentre.y, { button: 'right' });
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect.poll(probe).toEqual({ prevented: true, fired: 1 });
    const stamp = await svg.evaluate((element) => {
        const value: unknown = Reflect.get(element, 'contextMenuStamp');
        return value;
    });
    expect(stamp).toBe('kept');

    // Draw a leader the way the arrow cases above do: arm the control, then press 80 px to its
    // right. Both affordances are on the sheet and the marker is selected.
    await page.mouse.click(controlCentre.x, controlCentre.y);
    await page.mouse.click(controlCentre.x + 80, controlCentre.y);
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    const grip = svg.locator('[data-marker-leader-grip]');
    await expect(grip).toBeVisible();

    // One right-click on the tip grip: the leader goes, the marker and its selection stay, and the
    // control beside the plate keeps the arrow gesture available. Only `target` changed: the words,
    // the plate's position and its fill are untouched.
    const plate = marker.locator('[data-marker-body]');
    const before = {
        x: await plate.getAttribute('x'),
        y: await plate.getAttribute('y'),
        fill: await plate.getAttribute('fill'),
    };
    const gripBox = await grip.boundingBox();
    if (gripBox === null) {
        throw new Error('the tip handle has no box');
    }
    await page.mouse.click(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2, {
        button: 'right',
    });
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect(svg.locator('[data-marker]')).toContainText('Smoke suite');
    await expect(svg.locator('[data-selection="marker"]')).toHaveCount(1);
    await expect(svg.locator('[data-marker-leader-grip]')).toHaveCount(0);
    await expect(svg.locator('[data-marker-arrow-arm]').first()).toBeVisible();
    await expect(plate).toHaveAttribute('x', before.x ?? '');
    await expect(plate).toHaveAttribute('y', before.y ?? '');
    await expect(plate).toHaveAttribute('fill', before.fill ?? '');
    await expect.poll(probe).toEqual({ prevented: true, fired: 2 });

    // The removal is one history step: undo brings the arrow back.
    await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);

    // The same gesture on the arrow control: the repaint replaced the node, so re-read its box.
    const afterUndoBox = await control.boundingBox();
    if (afterUndoBox === null) {
        throw new Error('the arrow control has no box after the undo');
    }
    await page.mouse.click(
        afterUndoBox.x + afterUndoBox.width / 2,
        afterUndoBox.y + afterUndoBox.height / 2,
        { button: 'right' }
    );
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect.poll(probe).toEqual({ prevented: true, fired: 3 });

    // The plate's painted border band is not a handle: a band press still pulls a leader, and a
    // right-click there must leave the arrow and offer the browser's menu.
    await plate.scrollIntoViewIfNeeded();
    const plateBox = await plate.boundingBox();
    if (plateBox === null) {
        throw new Error('the marker plate has no box');
    }
    const band = { x: plateBox.x + 4.5, y: plateBox.y + plateBox.height / 2 };
    await page.mouse.move(band.x, band.y);
    await page.mouse.down();
    await page.mouse.move(band.x - 80, band.y + 30, { steps: 6 });
    await page.mouse.up();
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);

    await page.mouse.click(band.x, band.y, { button: 'right' });
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    await expect.poll(probe).toEqual({ prevented: false, fired: 4 });

    // And the empty sheet keeps the menu too.
    await svg.click({ position: { x: 1100, y: 120 }, button: 'right' });
    await expect.poll(probe).toEqual({ prevented: false, fired: 5 });
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
});

/**
`marker.arrow` is the author's leader ink and enters the model only from the payload, so this case
builds its marker there rather than through `Add marker`: after a right-click clears the leader,
drawing a new one must still paint the stored colour — the removal clears `target` alone.
*/
test("RISK-app-tam-53 right-clicking an arrow handle keeps the author's arrow colour", async ({
    page,
}) => {
    const arrow = '#e11d48';
    const encoded = await encodeHashPayload({
        ...createDefaultModel(),
        markers: [
            {
                id: 'arrow-colour',
                text: 'Smoke suite',
                at: { x: 40, y: 10 },
                target: { x: 60, y: 10 },
                arrow,
            },
        ],
    });
    await gotoApp(page, { hash: `#p=${encoded}` });

    const svg = sheet(page);
    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);

    // The payload paints the marker unselected; a press on the plate selects it and draws both
    // affordances without opening the field.
    await marker.locator('[data-marker-body]').click();
    const grip = svg.locator('[data-marker-leader-grip]');
    await expect(grip).toBeVisible();

    // The leader's ink is the thinner of its two lines, and it is the author's colour.
    const inkStroke = async (): Promise<string | undefined> => {
        const lines = await marker.locator('[data-marker-leader] line').evaluateAll((nodes) =>
            nodes.map((node) => ({
                stroke: node.getAttribute('stroke') ?? undefined,
                width: Number(node.getAttribute('stroke-width')),
            }))
        );
        let [ink] = lines;
        for (const line of lines) {
            if (line.width < ink.width) {
                ink = line;
            }
        }
        return ink.stroke;
    };
    expect(await inkStroke()).toBe(arrow);

    // Right-clicking the tip grip removes the leader.
    const gripBox = await grip.boundingBox();
    if (gripBox === null) {
        throw new Error('the tip handle has no box');
    }
    await page.mouse.click(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2, {
        button: 'right',
    });
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);
    await expect(marker.locator('[data-marker-leader]')).toHaveCount(0);

    // A leader drawn from the control again is still the author's ink: the removal kept `arrow`.
    const control = svg.locator('[data-marker-arrow-arm]').first();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }
    const start = {
        x: controlBox.x + controlBox.width / 2,
        y: controlBox.y + controlBox.height / 2,
    };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 80, start.y, { steps: 8 });
    await page.mouse.up();

    await expect(marker.locator('[data-marker-leader]')).toHaveCount(1);
    expect(await inkStroke()).toBe(arrow);
});

/**
The editor's hook `[data-marker-text]` wraps only the plate and its words, so a marker that has an
arrow types on with the field over its own words. The union `[data-marker]` still carries the leader
and the arrowhead, so its centre is the one the field must *not* sit on.
*/
const centreOf = (b: { x: number; y: number; width: number; height: number }) => ({
    x: b.x + b.width / 2,
    y: b.y + b.height / 2,
});

test('RISK-app-tam-52 the marker editor centres on the plate, not the leader', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const marker = svg.locator('[data-marker]');
    const plate = marker.locator('[data-marker-body]');

    // Pull a leader out of the marker's left border band, so the group's box is plate ∪ arrow.
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    await page.mouse.move(box.x + 4.5, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 80, box.y + box.height / 2 + 30, { steps: 6 });
    await page.mouse.up();
    await expect(marker.locator('[data-marker-leader] path')).toHaveCount(1);

    // The marker stays selected, so a press on the plate reopens the field over its words.
    await plate.click();
    await expect(editor).toBeVisible();

    const field = await editor.boundingBox();
    const plateBox = await plate.boundingBox();
    const unionBox = await marker.boundingBox();
    if (field === null || plateBox === null || unionBox === null) {
        throw new Error('the editor, plate or marker has no box');
    }

    // Centred on the plate…
    expect(Math.abs(centreOf(field).x - centreOf(plateBox).x)).toBeLessThan(3);
    expect(Math.abs(centreOf(field).y - centreOf(plateBox).y)).toBeLessThan(3);
    // …and clear of the plate ∪ leader centre, which an arrow shifts away from the plate.
    expect(
        Math.hypot(
            centreOf(field).x - centreOf(unionBox).x,
            centreOf(field).y - centreOf(unionBox).y
        )
    ).toBeGreaterThan(3);
});

test('RISK-app-tam-52 the arrow keys nudge the selected marker', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const plate = svg.locator('[data-marker-body]');
    const beforeX = Number(await plate.getAttribute('x'));
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => Number(await plate.getAttribute('x'))).toBeGreaterThan(beforeX);

    const beforeY = Number(await plate.getAttribute('y'));
    await page.keyboard.press('ArrowUp');
    await expect.poll(async () => Number(await plate.getAttribute('y'))).toBeLessThan(beforeY);
});

test('RISK-app-tam-29 editing an existing marker down to nothing drops it', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toHaveCount(1);

    // The marker stays selected, so a press on the plate reopens its field.
    await svg.locator('[data-marker-body]').click();
    await expect(editor).toBeVisible();
    await editor.fill('');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toHaveCount(0);
});

/**
The press is the marker: a plate may be pinned against the sheet's edge when it has to fit, but the
point the marker stores is the point the author pressed — including over an axis or the margin, where
a plate is allowed to sit (`measureMarker` clamps to the sheet, not the plot).
*/
test('RISK-app-tam-52 a placed marker keeps the press point, over an axis or the margin too', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);

    // The default (classic) sheet in user units. The svg is scaled by CSS, so every press is mapped
    // through the live matrix rather than assuming CSS px are user units.
    const plot = { x: 157, y: 76, width: 1000, height: 560 };
    const atScope = (scope: number, people: number) => ({
        x: plot.x + (scope / 100) * plot.width,
        y: plot.y + (1 - Math.log10(people) / 3) * plot.height,
    });

    async function clientOf(local: { x: number; y: number }): Promise<{ x: number; y: number }> {
        return svg.evaluate((element, point) => {
            if (!(element instanceof SVGSVGElement)) {
                throw new TypeError('the sheet is not an svg');
            }
            const matrix = element.getScreenCTM();
            if (matrix === null) {
                throw new Error('the sheet has no matrix');
            }
            const client = new DOMPoint(point.x, point.y).matrixTransform(matrix);
            return { x: client.x, y: client.y };
        }, local);
    }

    // The sheet is taller than the viewport, and `page.mouse` does not scroll: shift the page so the
    // plot's whole height is on screen, then map the press through the live matrix.
    async function showPlot(): Promise<void> {
        await page.evaluate(() => {
            window.scrollBy(0, 150);
        });
    }

    async function doubleClickAt(local: { x: number; y: number }): Promise<void> {
        await showPlot();
        const client = await clientOf(local);
        await page.mouse.dblclick(client.x, client.y);
    }

    async function plateCentre(): Promise<{ x: number; y: number }> {
        const plate = svg.locator('[data-marker-body]');
        await expect(plate).toHaveCount(1);
        const box = {
            x: Number(await plate.getAttribute('x')),
            y: Number(await plate.getAttribute('y')),
            width: Number(await plate.getAttribute('width')),
            height: Number(await plate.getAttribute('height')),
        };
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }

    // 2 px: a model point keeps two decimals and a log axis turns 0.01 into about 0.8 px.
    async function expectCentred(local: { x: number; y: number }): Promise<void> {
        const centre = await plateCentre();
        expect(Math.abs(centre.x - local.x)).toBeLessThanOrEqual(2);
        expect(Math.abs(centre.y - local.y)).toBeLessThanOrEqual(2);
    }

    async function dismiss(): Promise<void> {
        await page.locator('.inline-editor').press('Escape');
        await expect(svg.locator('[data-marker]')).toHaveCount(0);
    }

    // The double-click, mid-plane.
    const midPlane = { x: 600, y: 372 };
    await doubleClickAt(midPlane);
    await expectCentred(midPlane);
    await dismiss();

    // The double-click inside the person avoid band (70–100 % scope, 1–10 people).
    const band = atScope(70, 3.16);
    await doubleClickAt(band);
    await expectCentred(band);
    await dismiss();

    // Beside the band's right-hand end, 12 px past the plot's edge on the sheet's margin: a plate may
    // sit over the margin, so the marker has to stay under the press there as well. (Closer than half
    // a plate to the sheet's edge the plate has to shift to fit, and that shift is the drawing's.)
    const margin = { x: plot.x + plot.width + 12, y: band.y };
    await doubleClickAt(margin);
    await expectCentred(margin);

    // One ArrowRight from there moves the plate one step right and keeps it over the margin: a
    // nudge clamped through the plot lands the plate back on its edge, ~12 px left. The marker is
    // named so the nudge and the drag act on it rather than on the open field.
    const editor = page.locator('.inline-editor');
    await editor.fill('CI');
    await editor.press('Enter');
    await expect(editor).not.toBeVisible();

    const placed = await plateCentre();
    expect(placed.x).toBeGreaterThan(plot.x + plot.width);
    await page.keyboard.press('ArrowRight');
    const nudged = await plateCentre();
    expect(nudged.x).toBeGreaterThan(plot.x + plot.width);
    expect(nudged.x).toBeGreaterThan(placed.x);

    // A drag from there keeps the press point too: no jump on the first move. The gesture is
    // vertical because a rightward drag cannot travel — after the nudge `clampBox` pins the plate at
    // `maxX = 1205 − 48 − 4 = 1153` (centre ≈1177), so every `x` assertion would hold for a drag
    // that does nothing. The sheet is 750 tall (`76 + 560 + 64 + 22 + 28`), so a 40 px descent
    // from ≈543 is clear of the clamp. What must not happen is the plate being pulled back onto the
    // plot's edge (1157) or frozen by the clamp.
    await showPlot();
    const from = await clientOf(nudged);
    const to = await clientOf({ x: nudged.x, y: nudged.y + 40 });
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    const dragged = await plateCentre();
    expect(dragged.y).toBeGreaterThan(nudged.y + 20);
    expect(dragged.x).toBeGreaterThan(plot.x + plot.width);
    expect(Math.abs(dragged.x - nudged.x)).toBeLessThanOrEqual(2);

    const sheetBox = await svg.boundingBox();
    const plateBox = await svg.locator('[data-marker-body]').boundingBox();
    if (sheetBox === null || plateBox === null) {
        throw new Error('the sheet or the plate has no box');
    }
    expect(plateBox.x + plateBox.width).toBeLessThanOrEqual(sheetBox.x + sheetBox.width + 1);

    // A named marker survives Escape, so drop it the way an author would.
    await page.keyboard.press('Delete');
    await expect(svg.locator('[data-marker]')).toHaveCount(0);

    // The armed control reaches the same `placeMarker`, so it must land in the same place.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await showPlot();
    const armedClient = await clientOf(margin);
    await page.mouse.click(armedClient.x, armedClient.y);
    await expectCentred(margin);
    await dismiss();
});

/**
The owner's three-step repro (2026-11-16): place a marker, unselect it, place a second. Two
placements in a row must leave the first on the sheet and put each plate under the press that made
it — the unselect press is also the press that commits whatever editor the first marker left open,
and that commit must not move either marker.
*/

// The default (classic) sheet in user units; presses are mapped through the live matrix.
const secondPlacementPlot = { x: 157, y: 76, width: 1000, height: 560 };
const firstPress = { x: 600, y: 372 };
const secondPress = { x: 450, y: 280 };
const unselectPress = { x: 900, y: 640 };

async function secondPlacementClient(
    page: Page,
    local: { x: number; y: number }
): Promise<{ x: number; y: number }> {
    return sheet(page).evaluate((element, point) => {
        if (!(element instanceof SVGSVGElement)) {
            throw new TypeError('the sheet is not an svg');
        }
        const matrix = element.getScreenCTM();
        if (matrix === null) {
            throw new Error('the sheet has no matrix');
        }
        const client = new DOMPoint(point.x, point.y).matrixTransform(matrix);
        return { x: client.x, y: client.y };
    }, local);
}

// The sheet is taller than the viewport, and `page.mouse` does not scroll: shift the page so the
// plot's whole height is on screen, then map the press through the live matrix.
async function showSecondPlacementPlot(page: Page): Promise<void> {
    await page.evaluate(() => {
        window.scrollBy(0, 150);
    });
}

async function secondPlacementDoubleClick(
    page: Page,
    local: { x: number; y: number }
): Promise<void> {
    await showSecondPlacementPlot(page);
    const client = await secondPlacementClient(page, local);
    await page.mouse.dblclick(client.x, client.y);
}

// The unselect press: one click on the empty plane, the owner's step 2.
async function secondPlacementUnselect(page: Page): Promise<void> {
    await showSecondPlacementPlot(page);
    const client = await secondPlacementClient(page, unselectPress);
    await page.mouse.click(client.x, client.y);
}

async function secondPlacementCentres(page: Page): Promise<{ x: number; y: number }[]> {
    return sheet(page).evaluate((element) =>
        [...element.querySelectorAll(':scope [data-marker] [data-marker-body]')].map((plate) => ({
            x: Number(plate.getAttribute('x')) + Number(plate.getAttribute('width')) / 2,
            y: Number(plate.getAttribute('y')) + Number(plate.getAttribute('height')) / 2,
        }))
    );
}

// 2 px: a model point keeps two decimals and a log axis turns 0.01 into about 0.8 px.
async function expectSecondPlacementCentred(
    page: Page,
    local: { x: number; y: number },
    index: number
): Promise<void> {
    const centres = await secondPlacementCentres(page);
    expect(centres.length).toBeGreaterThan(index);
    expect(Math.abs(centres[index].x - local.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(centres[index].y - local.y)).toBeLessThanOrEqual(2);
}

test('RISK-app-tam-30 a second placement keeps a named first marker under its own press', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);
    const editor = page.locator('.inline-editor');

    await secondPlacementDoubleClick(page, firstPress);
    await expect(editor).toBeVisible();
    await editor.fill('First');
    await editor.press('Enter');

    // Unselect it — the owner's step 2.
    await secondPlacementUnselect(page);
    await expect(editor).toHaveCount(0);
    await expect(svg.locator('[data-marker]')).toHaveCount(1);

    await secondPlacementDoubleClick(page, secondPress);
    await expect(editor).toBeVisible();
    await editor.fill('Second');
    await editor.press('Enter');

    await expect(svg.locator('[data-marker]')).toHaveCount(2);
    await expect(svg.locator('[data-marker]').nth(0)).toContainText('First');
    await expect(svg.locator('[data-marker]').nth(1)).toContainText('Second');
    // Each plate is still centred on the press that made it: the first did not move either.
    await expectSecondPlacementCentred(page, firstPress, 0);
    await expectSecondPlacementCentred(page, secondPress, 1);
});

test('RISK-app-tam-29 a second placement drops a blank first marker and centres the second', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);
    const editor = page.locator('.inline-editor');
    // Inside the team avoid band: the plot's vertical middle is 10^1.5, so about 31.6 people.
    const band = {
        x: secondPlacementPlot.x + 0.7 * secondPlacementPlot.width,
        y: secondPlacementPlot.y + 0.5 * secondPlacementPlot.height,
    };

    // Left blank, then unselected: a marker whose text is blank when committed is dropped.
    await secondPlacementDoubleClick(page, firstPress);
    await expect(editor).toBeVisible();
    await secondPlacementUnselect(page);
    await expect(editor).toHaveCount(0);
    await expect(svg.locator('[data-marker]')).toHaveCount(0);

    await secondPlacementDoubleClick(page, band);
    await expect(editor).toBeVisible();
    await editor.fill('Second');
    await editor.press('Enter');

    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expect(svg.locator('[data-marker]').nth(0)).toContainText('Second');
    await expectSecondPlacementCentred(page, band, 0);
});

/**
A repaint that arrives while the sheet is being replaced must not swap which sheet the editor keeps:
the blur `replaceChildren` fires commits the open editor from inside the paint, and the commit's own
repaint has to be folded into one more paint rather than win the DOM.
*/
test('RISK-app-tam-31 a repaint that lands inside a repaint keeps the sheet on the page', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);
    const editor = page.locator('.inline-editor');

    // A fresh marker opens its field focused; without focus the input's removal fires no blur and the
    // test would be a placebo.
    await secondPlacementDoubleClick(page, firstPress);
    await expect(editor).toBeVisible();
    await expect(editor).toBeFocused();

    // The URL has to hold the blank marker before the reload, or the repaint paints a sheet with no
    // marker and the assertion cannot go red.
    await settledHash(page);

    // The shell's own programmatic repaint route. `hash-state.ts`'s `replaceState` means the app
    // never fires this event itself, so nothing else can be blamed for the paint.
    await page.evaluate(() => {
        globalThis.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    // The box closed and the blank sweep is painted. Before the renderer guard this is 1: the outer
    // sheet, built before the commit, was inserted last.
    await expect(editor).toHaveCount(0, { timeout: RENDER_TIMEOUT_MS });
    await expect(svg.locator('[data-marker]')).toHaveCount(0, { timeout: RENDER_TIMEOUT_MS });

    // Presses still map through the sheet on the page.
    await secondPlacementDoubleClick(page, secondPress);
    await expect(editor).toBeVisible();
    await editor.fill('Second');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toHaveCount(1);
    await expectSecondPlacementCentred(page, secondPress, 0);
});

/**
A double-click on a marker opens its editor in one gesture and does not nudge it. This is the
behaviour `state.lastMarkerPress` adds (`RISK-app-tam-52`): the first press selects the marker and
re-renders the sheet, so the second press has to be recognised in `onPointerDown` *before* the drag
is set up. Without that branch a second press that drifts a few pixels — above the 3 px drag
threshold, but a double-click and not a drag — starts a body drag and moves the plate by that drift.
The test drifts the second press 6 px and asserts both halves: the field opened, and the plate is
exactly where the first press left it.
*/
test('RISK-app-tam-52 a double-click on a marker opens its editor and does not nudge it', async ({
    page,
}) => {
    await gotoApp(page);
    const svg = sheet(page);
    const editor = page.locator('.inline-editor');
    const full =
        'Contract tests for the checkout service and its payment adapters, plus refunds and webhooks';

    // A long label, so the plate wraps to several lines.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    await editor.fill(full);
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toHaveCount(1);

    // Deselect it first, so the first press of the pair is the one that selects it.
    await svg.click({ position: { x: 900, y: 200 } });
    await expect(svg.locator('[data-selection="marker"]')).toHaveCount(0);

    const plate = svg.locator('[data-marker-body]');
    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const beforeX = await plate.getAttribute('x');
    const beforeY = await plate.getAttribute('y');

    // First press: selects the marker and re-renders the sheet, replacing the plate node.
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.down();
    await page.mouse.up();

    // Second press within the double-click window, drifting 6 px before release.
    await page.mouse.down();
    await page.mouse.move(centre.x + 6, centre.y, { steps: 2 });
    await page.mouse.up();

    // It opened the field…
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(full);
    // …and the drift did not drag the plate.
    await expect(plate).toHaveAttribute('x', beforeX ?? '');
    await expect(plate).toHaveAttribute('y', beforeY ?? '');
});
