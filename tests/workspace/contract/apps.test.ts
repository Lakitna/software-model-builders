/**
The config-contract gates read `apps/` through the shared workspace helpers; a member that has
lost `src/` is named with the contract tier's label rather than left to a reader's `ENOENT`.

These committed fixtures build throwaway roots with `mkdtempSync`, mirroring
`harness/conformance/tests/helpers.test.ts`; the real `apps/` is never touched.
*/
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { appNames } from '../../../harness/conformance/helpers';

const ROOTS: string[] = [];

/**
 * A throwaway repository root with an empty `apps/`, which `build` populates.
 */
function throwawayRoot(build: (apps: string) => void): string {
    const root = mkdtempSync(path.join(tmpdir(), 'config-contract-apps-'));
    const apps = path.join(root, 'apps');
    mkdirSync(apps);
    build(apps);
    ROOTS.push(root);

    return root;
}

afterAll(() => {
    for (const root of ROOTS) {
        rmSync(root, { force: true, recursive: true });
    }
});

describe('the app-name helper classifies a workspace member, not any directory', () => {
    it('names a member that has lost src instead of leaving it to a reader', () => {
        const root = throwawayRoot((apps) => {
            mkdirSync(path.join(apps, 'broken'));
            writeFileSync(path.join(apps, 'broken', 'package.json'), '{}');
        });

        expect(() => appNames(root, 'config-contract')).toThrow(
            'the config-contract tier found apps with no src/: broken'
        );
    });
});
