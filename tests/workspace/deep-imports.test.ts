/**
The two deep-import rules in `.dependency-cruiser.mjs` split by importer tier for one reason: the
same-package exemption in `no-deep-imports-into-packages` keys on a regex capture (`$1`), and a bare
name shared across tiers would let a tool or app named exactly like a package import that package's
internals. This suite runs the repo's real config over a throwaway fixture (no tracked file touched),
so the collision itself is the case: a `tools/build-config` (and an `apps/build-config`) importing
`packages/build-config/src/deep-import-probe.ts` must be a violation.

The cruise is one call; each case reads the same violations, so a regression names the rule and the
edge rather than a count.
*/
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { cruise } from 'dependency-cruiser';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import config from '../../.dependency-cruiser.mjs';

interface Violation {
    readonly from: string;
    readonly to: string;
    readonly rule: { readonly name: string };
}

const fixture = { root: '', violations: [] as Violation[] };

async function put(relativePath: string, content: string): Promise<void> {
    const absolute = path.join(fixture.root, relativePath);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, content);
}

interface CruiseResult {
    readonly summary: { readonly violations: Violation[] };
}

function isCruiseResult(value: unknown): value is CruiseResult {
    return (
        typeof value === 'object' &&
        value !== null &&
        'summary' in value &&
        typeof value.summary === 'object' &&
        value.summary !== null &&
        'violations' in value.summary &&
        Array.isArray(value.summary.violations)
    );
}

function recordViolations(next: Violation[]): void {
    fixture.violations = next;
}

const DEEP = "import { DEEP_IMPORT_PROBE } from '../../build-config/src/deep-import-probe';\n";
const DEEP_FROM_SRC =
    "import { DEEP_IMPORT_PROBE } from '../../../packages/build-config/src/deep-import-probe';\n";
const ENTRY_FROM_SRC =
    "import { TSDOWN_ENTRY } from '../../../packages/build-config/src/tsdown';\n";

beforeAll(async () => {
    fixture.root = await mkdtemp(path.join(tmpdir(), 'deep-imports-'));

    await put(
        'packages/build-config/src/deep-import-probe.ts',
        'export const DEEP_IMPORT_PROBE = true;\n'
    );
    await put('packages/build-config/src/tsdown.ts', 'export const TSDOWN_ENTRY = true;\n');
    await put('packages/other/src/deep.ts', 'export const DEEP = true;\n');
    await put('packages/other/src/consumer.ts', "import { DEEP } from './deep';\nvoid DEEP;\n");
    await put('packages/other/src/cross.ts', `${DEEP}void DEEP_IMPORT_PROBE;\n`);
    await put(
        'packages/other/src/entry.ts',
        "import { TSDOWN_ENTRY } from '../../build-config/src/tsdown';\nvoid TSDOWN_ENTRY;\n"
    );
    await put('tools/build/src/serve.ts', `${DEEP_FROM_SRC}void DEEP_IMPORT_PROBE;\n`);
    await put('tools/build/src/entry.ts', `${ENTRY_FROM_SRC}void TSDOWN_ENTRY;\n`);
    await put('tools/build-config/src/serve.ts', `${DEEP_FROM_SRC}void DEEP_IMPORT_PROBE;\n`);
    await put('apps/build-config/src/main.ts', `${DEEP_FROM_SRC}void DEEP_IMPORT_PROBE;\n`);

    const { output } = await cruise(['apps', 'packages', 'tools'], {
        ...config.options,
        ruleSet: { forbidden: config.forbidden },
        validate: true,
        baseDir: fixture.root,
        outputType: 'json',
    });
    const parsed: unknown = typeof output === 'string' ? JSON.parse(output) : output;

    if (!isCruiseResult(parsed)) {
        throw new Error('dependency-cruiser did not return a cruise result');
    }

    recordViolations(parsed.summary.violations);
}, 30_000);

afterAll(async () => {
    await rm(fixture.root, { recursive: true, force: true });
});

function edges(rule: string): string[] {
    return fixture.violations
        .filter((violation) => violation.rule.name === rule)
        .map((violation) => `${violation.from} → ${violation.to}`)
        .toSorted((a, b) => a.localeCompare(b));
}

describe('deep-import boundaries (RISK-57)', () => {
    it('catches a tool named like a package importing that package internals (RISK-57)', () => {
        expect(edges('no-deep-imports-from-app-or-tool')).toContain(
            'tools/build-config/src/serve.ts → packages/build-config/src/deep-import-probe.ts'
        );
    });

    it('catches an app named like a package importing that package internals (RISK-57)', () => {
        expect(edges('no-deep-imports-from-app-or-tool')).toContain(
            'apps/build-config/src/main.ts → packages/build-config/src/deep-import-probe.ts'
        );
    });

    it('catches a cross-named tool importing package internals (RISK-57)', () => {
        expect(edges('no-deep-imports-from-app-or-tool')).toContain(
            'tools/build/src/serve.ts → packages/build-config/src/deep-import-probe.ts'
        );
    });

    it('keeps a package importing its own sibling allowed (RISK-57)', () => {
        expect(fixture.violations).toEqual(
            expect.not.arrayContaining([
                expect.objectContaining({
                    from: 'packages/other/src/consumer.ts',
                    to: 'packages/other/src/deep.ts',
                }),
            ])
        );
    });

    it('keeps a cross-package deep import a violation (RISK-57)', () => {
        expect(edges('no-deep-imports-into-packages')).toEqual([
            'packages/other/src/cross.ts → packages/build-config/src/deep-import-probe.ts',
        ]);
    });

    it('keeps an app or tool importing a package entry point allowed (RISK-57)', () => {
        // Asserted per importer: an `arrayContaining` over both only reds when both violate, so a
        // regression in one rule's entry arm alone would pass.
        const froms = fixture.violations.map((violation) => violation.from);

        expect(froms).not.toContain('tools/build/src/entry.ts');
        expect(froms).not.toContain('packages/other/src/entry.ts');
    });
});
