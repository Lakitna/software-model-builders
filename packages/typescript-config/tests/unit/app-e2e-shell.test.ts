/**
 * RISK-pkg-tscfg-06 — every builder registers the shared shell suite.
 *
 * `@repo/e2e-support`'s `describeShellFrame({ gotoApp })` is the one shell-behaviour suite every
 * builder shares (the page frame around the canvas). Each app's `tests/e2e/shell.spec.ts` is one
 * call to it plus its own id citation the requirements gate greps. This lives with
 * the other "structure of an app" gate so a new builder cannot be missing the suite by accident.
 *
 * It checks registration, not browser behaviour — that is the suite's job when it runs.
 */
import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { appFile, appNames } from './apps';

const APP_NAMES = appNames();

describe('RISK-pkg-tscfg-06 every builder registers the shared shell suite', () => {
    it('finds every builder app', () => {
        expect(APP_NAMES.length).toBeGreaterThanOrEqual(3);
    });

    it.each(APP_NAMES)('%s has a shell spec calling describeShellFrame', (app) => {
        const spec = appFile(app, 'tests', 'e2e', 'shell.spec.ts');

        expect(existsSync(spec), `${app} has no tests/e2e/shell.spec.ts`).toBe(true);
        expect(readFileSync(spec, 'utf8')).toContain('describeShellFrame(');
    });
});
