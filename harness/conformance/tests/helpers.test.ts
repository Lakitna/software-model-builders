import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { appNames, harnessNames, nonEmpty, packageNames } from '../helpers';

describe('the non-empty helper asserts a gate has a subject', () => {
    it('returns the items unchanged, in order', () => {
        const items = ['beta', 'alpha', 'gamma'];

        expect(nonEmpty(items, 'apps')).toEqual(items);
    });

    it('throws an error naming the collection it was given', () => {
        expect(() => nonEmpty([], 'apps with a style registry')).toThrow(
            /the workspace tier found no apps with a style registry/u
        );
    });
});

describe('the harness-name helper reads the harness tier', () => {
    it('lists every harness member from the harness/ tree', () => {
        expect(harnessNames()).toEqual([
            'board',
            'conformance',
            'gate',
            'node-tool-build',
            'oxlint-config',
            'scaffold',
            'serve',
            'test-config',
            'typescript-config',
            'workspace-state',
        ]);
    });
});

const ROOTS: string[] = [];

/**
 * A throwaway repository root with an empty tier directory, which `build` populates. The real tier
 * is never touched, so a fixture cannot race a gate that iterates it.
 */
function throwawayRoot(tier: 'apps' | 'packages', build: (directory: string) => void): string {
    const root = mkdtempSync(path.join(tmpdir(), `workspace-${tier}-`));
    const directory = path.join(root, tier);
    mkdirSync(directory);
    build(directory);
    ROOTS.push(root);

    return root;
}

afterAll(() => {
    for (const root of ROOTS) {
        rmSync(root, { force: true, recursive: true });
    }
});

describe('the app-name helper classifies a workspace member, not any directory', () => {
    it('keeps the member with package.json and src, and skips a stray directory', () => {
        const root = throwawayRoot('apps', (apps) => {
            mkdirSync(path.join(apps, 'real'));
            writeFileSync(path.join(apps, 'real', 'package.json'), '{}');
            mkdirSync(path.join(apps, 'real', 'src'));
            mkdirSync(path.join(apps, 'stray'));
        });

        expect(appNames(root)).toEqual(['real']);
    });

    it('names a member that has lost src instead of leaving it to a source walk', () => {
        const root = throwawayRoot('apps', (apps) => {
            mkdirSync(path.join(apps, 'broken'));
            writeFileSync(path.join(apps, 'broken', 'package.json'), '{}');
        });

        expect(() => appNames(root)).toThrow('the workspace tier found apps with no src/: broken');
    });

    it('leaves the empty-set floor to report a root with no app at all', () => {
        const root = throwawayRoot('apps', (apps) => {
            mkdirSync(path.join(apps, 'stray'));
        });

        expect(() => nonEmpty(appNames(root), 'apps')).toThrow('the workspace tier found no apps');
    });
});

describe('the package-name helper classifies a workspace member, not any directory', () => {
    it('keeps the member with package.json and skips a stray directory', () => {
        const root = throwawayRoot('packages', (packages) => {
            mkdirSync(path.join(packages, 'real'));
            writeFileSync(path.join(packages, 'real', 'package.json'), '{}');
            mkdirSync(path.join(packages, 'stray'));
        });

        expect(packageNames(root)).toEqual(['real']);
    });
});
