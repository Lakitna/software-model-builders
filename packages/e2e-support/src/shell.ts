/**
The shared app-shell conformance check every builder's GUI suite runs.

The canvas baselines cannot see the page around the canvas, so an app once shipped with a correct
chart and bare browser widgets where the shell should be (`apps/test-automation-mindsets`,
2026-11-01). This asserts the frame is *applied* — not that every builder looks identical, since a
builder may intentionally differ in metrics. It reads computed styles rather than pixels:
deterministic, no network, and a red names the part that broke.

Call it after `gotoApp`, once per builder, from a `shell.spec.ts`.
*/

import { expect, type Page } from '@playwright/test';

/**
The computed frame the shared shell must produce on every builder.
*/
interface ShellFrame {
    readonly bodyMargin: string;
    readonly headerDisplay: string | undefined;
    readonly headerPosition: string | undefined;
    readonly headerBackground: string | undefined;
    readonly titleFontWeight: string | undefined;
    readonly controlsDisplay: string | undefined;
    readonly layoutDisplay: string | undefined;
    readonly columnMaxWidth: string | undefined;
    readonly toolbarDisplay: string | undefined;
    readonly shareRadius: string | undefined;
    readonly warningHidden: boolean;
    readonly modalRadius: string | undefined;
}

async function readShellFrame(page: Page): Promise<ShellFrame> {
    const frame = await page.evaluate(() => {
        // oxlint-disable-next-line unicorn/consistent-function-scoping -- page.evaluate is serialised, so this helper cannot live outside the callback.
        const styleOf = (selector: string): CSSStyleDeclaration | undefined => {
            const element = document.querySelector(selector);
            return element === null ? undefined : getComputedStyle(element);
        };
        const header = styleOf('.app-header');
        const controls = styleOf('.controls');
        const layout = styleOf('.layout');
        const column = styleOf('.canvas-column');
        const toolbar = styleOf('#editor-toolbar');
        const share = styleOf('#btn-share');
        const dialog = styleOf('#png-dialog');
        const warning = document.querySelector('.warning');
        return {
            bodyMargin: getComputedStyle(document.body).margin,
            headerDisplay: header === undefined ? undefined : header.display,
            headerPosition: header === undefined ? undefined : header.position,
            headerBackground: header === undefined ? undefined : header.backgroundColor,
            titleFontWeight: (() => {
                const title = styleOf('.app-title');
                return title === undefined ? undefined : title.fontWeight;
            })(),
            controlsDisplay: controls === undefined ? undefined : controls.display,
            layoutDisplay: layout === undefined ? undefined : layout.display,
            columnMaxWidth: column === undefined ? undefined : column.maxWidth,
            toolbarDisplay: toolbar === undefined ? undefined : toolbar.display,
            shareRadius: share === undefined ? undefined : share.borderRadius,
            warningHidden: Boolean(warning instanceof HTMLElement && warning.hidden),
            modalRadius: dialog === undefined ? undefined : dialog.borderRadius,
        };
    });
    return frame;
}

/**
Assert the shared shell frame is styled on this page. Structural, not pixel-exact: it proves the
header/controls/layout/toolbar/dialog skin came from the chrome sheets (or an app override), so a bare
browser widget default fails here even though the canvas baseline stays green.
*/
export async function assertShellFrame(page: Page): Promise<void> {
    const frame = await readShellFrame(page);

    expect(frame.bodyMargin, 'body has no reset').toBe('0px');
    expect(frame.headerDisplay, '.app-header is not laid out').toBe('flex');
    expect(frame.headerPosition, '.app-header is not sticky').toBe('sticky');
    expect(frame.headerBackground, '.app-header has no surface').not.toBe('rgba(0, 0, 0, 0)');
    expect(frame.titleFontWeight, '.app-title is not bold').toBe('700');
    expect(frame.controlsDisplay, '.controls is not laid out').toBe('flex');
    expect(frame.layoutDisplay, '.layout is not laid out').toBe('flex');
    expect(frame.columnMaxWidth, '.canvas-column has no max width').toMatch(/^\d+px$/u);
    expect(frame.toolbarDisplay, '#editor-toolbar is not laid out').toBe('flex');
    expect(frame.shareRadius, 'the share button has no chrome radius').toBe('8px');
    expect(frame.warningHidden, 'the warning banner is not hidden at boot').toBe(true);
    expect(frame.modalRadius, 'the export dialog has no chrome radius').toMatch(/^\d+px$/u);
}
