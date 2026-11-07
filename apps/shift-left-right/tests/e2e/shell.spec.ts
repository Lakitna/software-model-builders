import { test } from '@playwright/test';

import { assertShellFrame } from '@repo/e2e-support';

import { gotoApp } from './helpers';

/**
 * The page frame, not the canvas: the canvas baseline cannot see the shell around it, so this
 * proves the shared chrome is applied. See `assertShellFrame` in `@repo/e2e-support`.
 */
test('REQ-07 the shared shell chrome is applied', async ({ page }) => {
    await gotoApp(page);
    await assertShellFrame(page);
});
