/**
`helpers.ts` reads a spec's `styles:` argument with a scanner, not a parser: these committed
fixtures are that scanner's contract — the four shapes it must read or refuse.
*/
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { appNames, nonEmpty, isShellFrameRegistered, visualStyleIds } from './helpers';

// The app argument is read only by the `STYLES` branch, which none of these fixtures reach, so
// `test-pyramid` is a placeholder that stands in for all three builders.
const APP = 'test-pyramid';

const CASES: readonly (readonly [string, string[][] | undefined])[] = [
    ['styles-spread.txt', undefined],
    ['styles-empty.txt', [[]]],
    ['styles-literal.txt', [['classic']]],
    ['styles-call.txt', undefined],
];

describe('the visual styles reader reads a styles argument, or refuses it', () => {
    it.each(CASES)('%s resolves as its shape allows', (fixture, expected) => {
        const ids = visualStyleIds(APP, `tests/workspace/fixtures/${fixture}`);

        if (expected === undefined) {
            expect(ids).toBeUndefined();

            return;
        }

        expect(ids).toEqual(expected);
    });
});

const SHELL_IMPORT = "import { describeShellFrame } from '@repo/e2e-support';\n";
const SHELL_CALL = 'describeShellFrame({ gotoApp });\n';

describe('the shell registration reader reads an import and a call, not a comment', () => {
    it('accepts a spec that imports the shared suite and calls it', () => {
        expect(isShellFrameRegistered(`${SHELL_IMPORT}${SHELL_CALL}`)).toBe(true);
    });

    it('rejects a call that is only commented out', () => {
        expect(isShellFrameRegistered(`${SHELL_IMPORT}// ${SHELL_CALL}`)).toBe(false);
        expect(isShellFrameRegistered(`${SHELL_IMPORT}/* ${SHELL_CALL} */`)).toBe(false);
    });

    it('rejects a docblock mention of the call', () => {
        expect(isShellFrameRegistered(`${SHELL_IMPORT}/**\n * ${SHELL_CALL}\n */`)).toBe(false);
    });

    it('rejects a call that appears only inside a string literal', () => {
        expect(
            isShellFrameRegistered(`${SHELL_IMPORT}const note = '${SHELL_CALL.trim()}';\n`)
        ).toBe(false);
    });

    it('rejects a call with no import from the shared package', () => {
        expect(isShellFrameRegistered(SHELL_CALL)).toBe(false);
    });
});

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

const ROOTS: string[] = [];

/**
 * A throwaway repository root with an empty `apps/`, which `build` populates. The real `apps/` is
 * never touched, so a fixture cannot race a gate that iterates it.
 */
function throwawayRoot(build: (apps: string) => void): string {
    const root = mkdtempSync(path.join(tmpdir(), 'workspace-apps-'));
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
    it('keeps the member with package.json and src, and skips a stray directory', () => {
        const root = throwawayRoot((apps) => {
            mkdirSync(path.join(apps, 'real'));
            writeFileSync(path.join(apps, 'real', 'package.json'), '{}');
            mkdirSync(path.join(apps, 'real', 'src'));
            mkdirSync(path.join(apps, 'stray'));
        });

        expect(appNames(root)).toEqual(['real']);
    });

    it('names a member that has lost src instead of leaving it to a source walk', () => {
        const root = throwawayRoot((apps) => {
            mkdirSync(path.join(apps, 'broken'));
            writeFileSync(path.join(apps, 'broken', 'package.json'), '{}');
        });

        expect(() => appNames(root)).toThrow('the workspace tier found apps with no src/: broken');
    });

    it('leaves the empty-set floor to report a root with no app at all', () => {
        const root = throwawayRoot((apps) => {
            mkdirSync(path.join(apps, 'stray'));
        });

        expect(() => nonEmpty(appNames(root), 'apps')).toThrow('the workspace tier found no apps');
    });
});
