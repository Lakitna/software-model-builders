import { defineComponentTestConfig } from '@repo/test-config';

/**
 * The page-only GUI suite for the helpers that need a browser but no app.
 *
 * The engine comparator (`compareEngines`) reads two committed PNGs from disk and decodes them in a
 * page, and `waitForSettled` proves a box held still across animation frames — both file-to-file
 * proofs that never boot a builder. So this is the page-only shape: `webServer: false` omits the
 * `build:e2e` server and `use.baseURL`, and the suite drives the one Chromium page at
 * `about:blank`. The helpers that run inside an app still prove themselves in the app suites.
 */
export default defineComponentTestConfig({ port: 8085, webServer: false });
