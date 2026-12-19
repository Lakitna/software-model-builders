/**
 * RISK-app-tam-55 — the shared shell frame is applied.
 *
 * The page frame, not the canvas: the canvas baseline cannot see the shell around it, so this
 * proves the shared chrome is applied. The check itself lives in `@repo/e2e-support`
 * (`describeShellFrame`), shared by every builder.
 */
import { expect, test } from '@playwright/test';
import { describeShellFrame } from '@repo/e2e-support';

import { gotoApp } from './helpers';

describeShellFrame({ gotoApp });

/**
 * The shell's own sheet, not just the canvas.
 *
 * These assertions exist because the canvas baseline cannot see the page around it: the sheet was
 * shipped once with this app's stylesheet missing the shared frame, so every control rendered as a
 * bare browser widget while the canvas screenshots stayed perfect. Computed styles are used rather
 * than more pixels — deterministic, no network, and they name what broke.
 */
test('RISK-app-tam-55 the shared shell chrome is applied', async ({ page }) => {
    await gotoApp(page);

    const shell = await page.evaluate(() => {
        const header = document.querySelector('.app-header');
        const share = document.querySelector('#btn-share');
        const toolbar = document.querySelector('#editor-toolbar');
        const column = document.querySelector('.canvas-column');
        return {
            bodyMargin: getComputedStyle(document.body).margin,
            headerDisplay: header === null ? undefined : getComputedStyle(header).display,
            headerBackground:
                header === null ? undefined : getComputedStyle(header).backgroundColor,
            columnMaxWidth: column === null ? undefined : getComputedStyle(column).maxWidth,
            shareRadius: share === null ? undefined : getComputedStyle(share).borderRadius,
            toolbarDisplay: toolbar === null ? undefined : getComputedStyle(toolbar).display,
        };
    });

    expect(shell.bodyMargin).toBe('0px');
    expect(shell.headerDisplay).toBe('flex');
    expect(shell.headerBackground).not.toBe('rgba(0, 0, 0, 0)');
    expect(shell.columnMaxWidth).toBe('1231px');
    expect(shell.shareRadius).toBe('8px');
    expect(shell.toolbarDisplay).toBe('flex');
});
