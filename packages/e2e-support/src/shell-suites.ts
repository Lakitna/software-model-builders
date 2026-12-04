/**
The shell-behaviour suites every builder registers.

Only the *frame* check is genuinely the same code on every builder: the other per-app specs
(`accessibility`, `keyboard`, `inline-edit`, `export`, `color-picker`, `downloads`) assert different
things in each app — the pyramid checks disclosure wiring, the graph checks WCAG focus/target/reflow
criteria, and the mindsets builder checks its own marker surface. Forcing those into one factory
would be the "mega-factory" the plan rejected, so they stay local; this module holds what is
actually identical.

A builder registers a suite with one call and keeps its own risk citation (the ledger's `Requirements`
row names the requirement) in the spec file (the requirements gate greps the apps' test files, not
this package).
 */

import { test, type Page } from '@playwright/test';

import { assertShellFrame } from './shell';

export interface ShellSuiteConfig {
    /**
    The builder's `gotoApp` — boots the app and waits for its first paint.
    */
    readonly gotoApp: (page: Page) => Promise<void>;
}

/**
REQ-07 — the shared shell chrome is applied around the canvas.

The canvas baseline cannot see the page around it, so this proves the frame came from the chrome
sheets. Structural and computed-style based, not pixel-exact: a builder may differ in metrics.
*/
export function describeShellFrame({ gotoApp }: ShellSuiteConfig): void {
    test.describe('REQ-07 the shared shell frame', () => {
        test('applies the shared chrome around the canvas', async ({ page }) => {
            await gotoApp(page);
            await assertShellFrame(page);
        });
    });
}
