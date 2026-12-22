/**
 * The page-only shape of `defineComponentTestConfig` (`RISK-tool-e2e-support-11`).
 *
 * The suite this file belongs to needs a page but no app, so the config must carry no `webServer`
 * and no `use.baseURL`, and Playwright's default page must be the one Chromium document at
 * `about:blank`. A `webServer` here would build and serve a `dist/e2e` this package does not have.
 */
import { expect, test } from '@playwright/test';

import config from '../../playwright.config';

test.describe('RISK-tool-e2e-support-11 page-only component config', () => {
    test('omits the server and baseURL and opens the page at about:blank', ({ page }) => {
        expect(config.webServer).toBeUndefined();
        expect(config.use === undefined ? undefined : config.use.baseURL).toBeUndefined();
        expect(page.url()).toBe('about:blank');
    });
});
