/**
 * REQ-pkg-tscfg-05 — every builder registers the shared shell suite.
 *
 * `@repo/e2e-support`'s `describeShellFrame({ gotoApp })` is the one shell-behaviour suite every
 * builder shares (the page frame around the canvas). Each app's `tests/e2e/shell.spec.ts` is one
 * call to it plus the literal `REQ-07` the requirements gate greps. This lives with the other
 * "structure of an app" gate so a new builder cannot be missing the suite by accident.
 *
 * It checks registration, not browser behaviour — that is the suite's job when it runs.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'apps');

const appNames = readdirSync(APPS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));

describe('REQ-pkg-tscfg-05 every builder registers the shared shell suite', () => {
    it('finds every builder app', () => {
        expect(appNames.length).toBeGreaterThanOrEqual(3);
    });

    it.each(appNames)('%s has a shell spec calling describeShellFrame', (app) => {
        const spec = path.join(APPS, app, 'tests', 'e2e', 'shell.spec.ts');

        expect(existsSync(spec), `${app} has no tests/e2e/shell.spec.ts`).toBe(true);
        expect(readFileSync(spec, 'utf8')).toContain('describeShellFrame(');
    });
});
