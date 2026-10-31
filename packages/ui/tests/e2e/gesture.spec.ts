/**
 * The shared pointer-gesture plumbing (`REQ-pkg-ui-12`).
 *
 * The apps only ever exercise happy-path drags, so the two rules that make `startGesture` safe are
 * unpinned without this file: the threshold decides click-versus-drag, and `pointercancel` has to end
 * the gesture *and* detach its listeners — otherwise a cancelled touch leaves them attached and the
 * next pointerup anywhere on the page finishes a stale gesture.
 *
 * A `pointercancel` cannot be produced with the mouse API, so that one event is dispatched; every
 * other move here is real pointer input.
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE = '/gesture.html';
const TARGET = '#target';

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
    await shared.page?.close();
});

test.beforeEach(async () => {
    const page = harness();
    await page.locator('#reset').click();
    await expect(page.locator('#events')).toHaveText('');
});

async function targetBox() {
    const box = await harness().locator(TARGET).boundingBox();
    if (box === null) {
        throw new TypeError('the drag surface has no box');
    }
    return box;
}

async function logLines(): Promise<string[]> {
    const text = await harness().locator('#events').textContent();
    return (text ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
}

test.describe('REQ-pkg-ui-12 gestures', () => {
    test('a move under the threshold is a click: no onMove, and onEnd reports hasMoved false', async () => {
        const box = await targetBox();

        await harness().mouse.move(box.x + 40, box.y + 40);
        await harness().mouse.down();
        await harness().mouse.move(box.x + 42, box.y + 42);
        await harness().mouse.up();

        expect(await logLines()).toEqual(['end 2 2 false']);
    });

    test('crossing the threshold turns it into a drag, from the first move past it', async () => {
        const box = await targetBox();

        await harness().mouse.move(box.x + 40, box.y + 40);
        await harness().mouse.down();
        await harness().mouse.move(box.x + 70, box.y + 50, { steps: 2 });
        await harness().mouse.up();

        const lines = await logLines();
        expect(lines.at(-1)).toBe('end 30 10 true');
        // Every move reported before the end is a drag: no `hasMoved: false` move ever reaches onMove.
        expect(lines.length).toBeGreaterThan(1);
        const moves = lines.slice(0, -1);
        for (const line of moves) {
            expect(line.startsWith('move ')).toBe(true);
            expect(line.endsWith(' true')).toBe(true);
        }
    });

    test('pointercancel ends the gesture once, and the next pointerup does nothing', async () => {
        const box = await targetBox();

        await harness().mouse.move(box.x + 40, box.y + 40);
        await harness().mouse.down();
        await harness().evaluate(() => {
            globalThis.dispatchEvent(new PointerEvent('pointercancel'));
        });

        const afterCancel = await logLines();
        expect(afterCancel.filter((line) => line.startsWith('end '))).toHaveLength(1);

        // The listeners are detached now, so the real release adds nothing.
        await harness().mouse.up();
        expect(await logLines()).toEqual(afterCancel);
    });

    test('a new gesture starts from scratch, however the previous one ended', async () => {
        const box = await targetBox();

        await harness().mouse.move(box.x + 40, box.y + 40);
        await harness().mouse.down();
        await harness().mouse.move(box.x + 80, box.y + 40, { steps: 2 });
        await harness().mouse.up();

        await harness().locator('#reset').click();
        await expect(harness().locator('#events')).toHaveText('');

        // Press and release without moving: the previous drag must not have left `hasMoved` set.
        // (The reset click left the pointer on the button, so return to the surface first.)
        await harness().mouse.move(box.x + 60, box.y + 60);
        await harness().mouse.down();
        await harness().mouse.up();

        expect(await logLines()).toEqual(['end 0 0 false']);
    });
});
