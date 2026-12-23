/**
`harness/gate/src/check-result.ts`: the read-only structural check of a ticket's `## Result` against its
own gate record and the working tree. The Developer runs it after writing the Result; the Reviewer
runs it first and treats its findings as the agenda, never the verdict.

A valid Result passes; a missing or foreign record, ticket-path drift, a claimed-but-unchanged or
unclaimed file, an unresolved `path:line`, an undeclared `RISK-*`/`REQ-*`, an unanswered checklist
item, a docs-only claim beside a non-doc change, and a failing encoding/baseline log each block.
Sibling drift in a shared tree is reported, not failed. RISK-harness-gate-05.
*/
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { analyseResult, parseResult } from '../../src/check-result';
import { LOG_TASKS } from '../../src/check-result/collect';
import { extractPathTokens } from '../../src/check-result/parse';
import { gateLogName, parallelLogDirectory, taskLogName } from '../../src/gate-record';
import { treeReport } from '@repo/harness-workspace-state';
import { formatSummaryRow, taskExitOf } from '../../src/verify-summary';

interface Finding {
    severity: 'blocking' | 'reported';
    code: string;
    message: string;
}

interface Report {
    findings: Finding[];
    blocking: number;
    reported: number;
}

const SCRIPT = fileURLToPath(new URL('../../../dist/check-result.js', import.meta.url));
const TICKET = 'check-result-ticket';
const STAMP = '2026-12-06T18:00:00.000Z';
const SOURCE = 'harness/gate/src/check-result.ts';
const SPEC = 'harness/gate/tests/unit/check-result.test.ts';

const DEFAULT_CHANGED = [SOURCE, SPEC];
const DEFAULT_CHECKLIST = [
    `- The script names a blocking finding (\`${SPEC}\`) — verified: \`analyseResult\` returns it.`,
];
const DEFAULT_TICKET_CHECKLIST = [`- The script names a blocking finding (\`${SPEC}\`).`];

/**
The ticket body as the Developer writes it: the Work edit targets, the ticket's own checklist, and
the Result under test.
*/
const ticketBody = (
    options: {
        changed?: string[];
        changedBullets?: string[];
        checklist?: string[];
        ticketChecklist?: string[];
        work?: string[];
        extra?: string;
        result?: boolean;
    } = {}
): string => {
    const {
        changed = DEFAULT_CHANGED,
        changedBullets = [],
        checklist = DEFAULT_CHECKLIST,
        ticketChecklist = DEFAULT_TICKET_CHECKLIST,
        work = [`1. Add \`${SOURCE}\` and \`${SPEC}\`.`],
        extra = '',
        result = true,
    } = options;
    const lines = [
        '# Check result',
        '',
        '## Work',
        '',
        ...work,
        '',
        '## Manual checklist',
        '',
        ...ticketChecklist,
        '',
    ];
    if (!result) {
        return lines.join('\n');
    }
    lines.push(
        `## Result — ${STAMP}`,
        '',
        '### Changed',
        '',
        ...changedBullets,
        ...(changedBullets.length > 0 ? [''] : []),
        '```text',
        ...changed.map((file) => ` M ${file}`),
        '```',
        '',
        '### Manual checklist',
        '',
        ...checklist,
        ''
    );
    if (extra !== '') {
        lines.push(extra, '');
    }
    return lines.join('\n');
};

const verifyRecord = (overrides: Record<string, unknown> = {}) => {
    const record = {
        gate: 'verify',
        ticket: TICKET,
        exit: 0,
        tree: 'aaaa1111bbbb',
        startedAt: STAMP,
        treePaths: {
            [SOURCE]: 'aaa',
            [SPEC]: 'bbb',
        },
    };
    return {
        gate: 'verify',
        path: `tmp/gate/${TICKET}/verify.exit.json`,
        record: Object.assign(record, overrides),
    };
};

const context = (overrides: Record<string, unknown> = {}) => {
    const baseContext = {
        ticketId: TICKET,
        ticketBody: ticketBody(),
        records: [verifyRecord()],
        drift: [],
        changed: [...DEFAULT_CHANGED],
        actualTree: 'aaaa1111bbbb',
        fileMtimes: {},
        declarations: { risks: new Set(['RISK-harness-gate-05']), requirements: new Set<string>() },
        logs: [
            { name: 'verify:encoding', found: true, problem: undefined },
            { name: 'verify:baselines', found: true, problem: undefined },
        ],
        citationResolutions: [],
    };
    return Object.assign(baseContext, overrides);
};

const blocking = (report: Report) =>
    report.findings.filter((finding) => finding.severity === 'blocking');

describe('check-result analysis (RISK-harness-gate-05)', () => {
    it('passes a Result its own record and working tree back', () => {
        expect(analyseResult(context())).toMatchObject({ blocking: 0 });
    });

    it('blocks a missing gate record', () => {
        const report = analyseResult(context({ records: [] }));

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ severity: 'blocking', code: 'missing-record' })
        );
    });

    it('blocks a record that names another ticket', () => {
        const report = analyseResult(
            context({ records: [verifyRecord({ ticket: 'someone-else' })] })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'foreign-record' })
        );
    });

    it('blocks ticket-path drift and reports sibling drift', () => {
        const report = analyseResult(context({ drift: [SOURCE, 'icons/pixel.png'] }));

        expect(blocking(report)).toContainEqual(expect.objectContaining({ code: 'ticket-drift' }));
        expect(
            blocking(report)
                .map((finding) => finding.message)
                .join(' ')
        ).toContain(SOURCE);
        expect(report.findings).toContainEqual(
            expect.objectContaining({ severity: 'reported', code: 'sibling-drift' })
        );
    });

    it('blocks drift on a root RISKS.md beside nested RISKS.md files', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ changed: ['RISKS.md', SOURCE, SPEC] }),
                changed: ['RISKS.md', SOURCE, SPEC],
                records: [
                    verifyRecord({
                        treePaths: {
                            'RISKS.md': 'root',
                            'apps/x/tests/RISKS.md': 'nested-apps',
                            'harness/gate/tests/RISKS.md': 'nested-gate',
                            [SOURCE]: 'aaa',
                            [SPEC]: 'bbb',
                        },
                    }),
                ],
                drift: ['RISKS.md'],
            })
        );

        expect(blocking(report)).toContainEqual(expect.objectContaining({ code: 'ticket-drift' }));
        expect(
            blocking(report)
                .map((finding) => finding.message)
                .join(' ')
        ).toContain('RISKS.md');
    });

    it('blocks an omitted root package.json claim beside a nested package.json', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ work: ['1. Touch `package.json`.'] }),
                changed: [...DEFAULT_CHANGED, 'package.json'],
                records: [
                    verifyRecord({
                        treePaths: {
                            [SOURCE]: 'aaa',
                            [SPEC]: 'bbb',
                            'apps/x/package.json': 'nested',
                        },
                    }),
                ],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'unclaimed-change' })
        );
        expect(
            blocking(report)
                .map((finding) => finding.message)
                .join(' ')
        ).toContain('package.json');
    });

    it('reads a nested package.json as the whole path in ### Changed and ## Work', () => {
        const nested = 'apps/alpha/package.json';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    work: [`1. Touch \`${nested}\`.`],
                    changed: [SOURCE, SPEC, nested],
                    changedBullets: [`- \`${nested}\` — one row`],
                }),
                changed: [SOURCE, SPEC, nested],
                records: [
                    verifyRecord({
                        treePaths: {
                            [SOURCE]: 'aaa',
                            [SPEC]: 'bbb',
                            [nested]: 'ccc',
                        },
                    }),
                ],
            })
        );

        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'claimed-unchanged' })
        );
        expect(extractPathTokens(`Touch \`${nested}\`.`)).toEqual(new Set([nested]));
    });

    it('reads a dotted .ts.tmpl path as the whole path in ### Changed, ## Work and drift (RISK-harness-gate-33)', () => {
        const template = 'tools/demo/template/playwright.config.ts.tmpl';
        const truncated = 'tools/demo/template/playwright.config.ts';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    work: [`1. Touch \`${template}\`.`],
                    changed: [SOURCE, SPEC, template],
                    changedBullets: [`- \`${template}\` — one row`],
                }),
                changed: [SOURCE, SPEC, template],
                records: [
                    verifyRecord({
                        treePaths: {
                            [SOURCE]: 'aaa',
                            [SPEC]: 'bbb',
                            [template]: 'ccc',
                        },
                    }),
                ],
                drift: [template],
            })
        );

        expect(extractPathTokens(`Touch \`${template}\`.`)).toEqual(new Set([template]));
        expect(extractPathTokens(`Touch \`${template}\`.`)).not.toContain(truncated);
        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'claimed-unchanged' })
        );
        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'unclaimed-change' })
        );
        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ severity: 'blocking', code: 'ticket-drift' })
        );
        expect(report.findings).not.toContainEqual(
            expect.objectContaining({ severity: 'reported', code: 'sibling-drift' })
        );
    });

    it('reads a bare .tmpl name as a whole path token (RISK-harness-gate-33)', () => {
        expect(extractPathTokens('Touch `model.tmpl`.')).toEqual(new Set(['model.tmpl']));
    });

    it('does not count a Work git-show or path:line read as a claim', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    work: [
                        '1. Quote `git show ee871fc^:packages/alpha/src/pointer.ts` and read `packages/alpha/src/pointer.ts:107-111` against the current `packages/alpha/src/pointer.ts:107-111`.',
                    ],
                }),
                changed: [...DEFAULT_CHANGED, 'packages/alpha/src/pointer.ts'],
            })
        );

        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'unclaimed-change' })
        );
    });

    it('does not count a Work HEAD:root-file read as a claim', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    work: [
                        '1. Quote `git show HEAD:package.json` and `git show HEAD:README.md`, then read `git show HEAD:packages/alpha/src/pointer.ts`.',
                    ],
                }),
                changed: [
                    ...DEFAULT_CHANGED,
                    'package.json',
                    'README.md',
                    'packages/alpha/src/pointer.ts',
                ],
            })
        );

        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'unclaimed-change' })
        );
    });

    it('blocks an added file written after the record started', () => {
        const report = analyseResult(
            context({
                records: [verifyRecord({ treePaths: {} })],
                fileMtimes: { [SOURCE]: '2026-12-06T18:01:00.000Z' },
            })
        );

        expect(blocking(report)).toContainEqual(expect.objectContaining({ code: 'added-drift' }));
    });

    // RISK-harness-gate-05: `changedFiles()` still names agent_memory because scope and encoding read
    // it, so a post-record memory write must be filtered out of added-path detection by the
    // fingerprint exclusion predicate rather than block a record whose treePaths never held it.
    it('does not block a memory write after the record started', () => {
        const memoryPath = 'agent_memory/build.md';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: [...DEFAULT_CHANGED, memoryPath],
                    work: [`1. Extend \`${memoryPath}\` and \`${SOURCE}\`.`],
                }),
                changed: [...DEFAULT_CHANGED, memoryPath],
                records: [verifyRecord({ treePaths: { [SOURCE]: 'aaa', [SPEC]: 'bbb' } })],
                fileMtimes: { [memoryPath]: '2026-12-06T18:01:00.000Z' },
            })
        );

        expect(blocking(report)).toEqual([]);
    });

    it('still blocks a non-memory new file written after the record started', () => {
        const addedPath = 'harness/gate/src/added-after-record.ts';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: [...DEFAULT_CHANGED, addedPath],
                    work: [`1. Add \`${addedPath}\` and \`${SOURCE}\`.`],
                }),
                changed: [...DEFAULT_CHANGED, addedPath],
                records: [verifyRecord({ treePaths: { [SOURCE]: 'aaa', [SPEC]: 'bbb' } })],
                fileMtimes: { [addedPath]: '2026-12-06T18:01:00.000Z' },
            })
        );

        expect(blocking(report)).toContainEqual(expect.objectContaining({ code: 'added-drift' }));
    });

    it('blocks a changed untracked ticket path', () => {
        const untrackedPath = 'harness/gate/tests/unit/added-after-gate.test.ts';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ changed: [SOURCE, untrackedPath] }),
                changed: [SOURCE, untrackedPath],
                records: [verifyRecord({ treePaths: { [SOURCE]: 'aaa', [SPEC]: 'bbb' } })],
                drift: [untrackedPath],
                fileMtimes: {},
            })
        );

        const named = blocking(report).filter((finding) => finding.message.includes(untrackedPath));
        expect(named).toHaveLength(1);
        expect(named[0]).toMatchObject({ code: 'ticket-drift' });
        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'added-drift' })
        );
    });

    it('blocks a claimed file git status does not list and an unclaimed changed file', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: [SOURCE, 'harness/gate/src/ghost.ts'],
                }),
                changed: [...DEFAULT_CHANGED],
            })
        );
        const messages = blocking(report)
            .map((finding) => finding.message)
            .join('\n');

        expect(messages).toContain('harness/gate/src/ghost.ts');
        expect(messages).toContain(SPEC);
    });

    it('does not mint a bare RISKS.md from a full path in ### Changed', () => {
        const fullPath = 'harness/gate/tests/RISKS.md';
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: [fullPath],
                    changedBullets: [`- \`${fullPath}\` — one row`],
                }),
                changed: [fullPath],
                records: [verifyRecord({ treePaths: { [fullPath]: 'ccc' } })],
            })
        );

        expect(blocking(report)).not.toContainEqual(
            expect.objectContaining({ code: 'claimed-unchanged' })
        );

        const bare = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: DEFAULT_CHANGED,
                    changedBullets: ['- `RISKS.md` — one row'],
                }),
            })
        );

        expect(blocking(bare)).toContainEqual(
            expect.objectContaining({ code: 'claimed-unchanged' })
        );
        expect(
            blocking(bare)
                .map((finding) => finding.message)
                .join(' ')
        ).toContain('RISKS.md');
    });

    it('blocks an unresolved path:line citation', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ extra: `See \`${SOURCE}:999\`.` }),
                citationResolutions: [{ path: SOURCE, line: 999, resolved: false }],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'unresolved-citation' })
        );
    });

    it('blocks a RISK id no ledger declares', () => {
        // Built from parts so the real requirement gate does not read the fixture as a citation.
        const unknownRisk = ['RISK', '99'].join('-');
        const report = analyseResult(
            context({ ticketBody: ticketBody({ extra: `This cites \`${unknownRisk}\`.` }) })
        );

        expect(blocking(report)).toContainEqual(expect.objectContaining({ code: 'unknown-risk' }));
    });

    it('blocks a REQ id no ledger declares', () => {
        // Built from parts so the real requirement gate does not read the fixture as a citation.
        const unknownRequirement = ['REQ', 'harness-gate', '99'].join('-');
        const report = analyseResult(
            context({ ticketBody: ticketBody({ extra: `This cites \`${unknownRequirement}\`.` }) })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'unknown-requirement' })
        );
    });

    it('blocks an unanswered checklist item', () => {
        const report = analyseResult(
            context({ ticketBody: ticketBody({ checklist: ['- An item nobody answered.'] }) })
        );
        const messages = blocking(report)
            .map((finding) => finding.message)
            .join('\n');

        expect(messages).toContain('An item nobody answered.');
    });

    it('blocks a docs-only claim beside a changed non-doc file', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    extra: 'The test gate is skipped — docs-only change.',
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'docs-only-mismatch' })
        );
    });

    it('blocks a missing Result section', () => {
        const report = analyseResult(context({ ticketBody: ticketBody({ result: false }) }));

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'missing-result' })
        );
    });

    it('passes an explicit none checklist answer on a docs-only Result', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: ['ARCHITECTURE.md'],
                    checklist: ['- none — nothing to answer.'],
                    ticketChecklist: [],
                    extra: 'The test gate is skipped — docs-only change.',
                }),
                changed: ['ARCHITECTURE.md'],
                records: [verifyRecord({ treePaths: { 'ARCHITECTURE.md': 'aaa' } })],
            })
        );

        expect(blocking(report)).toEqual([]);
    });

    it('blocks an explicit none answer when the ticket lists a real item', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    checklist: ['- none — nothing to answer.'],
                    ticketChecklist: ['- Show the screenshot to the owner.'],
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'unanswered-checklist' })
        );
    });

    it('blocks a Result shorter than a two-item ticket checklist', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    checklist: ['- The first item — verified.'],
                    ticketChecklist: ['- The first item.', '- The second item.'],
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'checklist-short' })
        );
    });

    it('does not block a docs-only claim beside a cited changed non-doc sibling', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({
                    changed: ['ARCHITECTURE.md'],
                    extra: 'The test gate is skipped — docs-only change. See `harness/gate/src/tree-state.mjs:98`.',
                }),
                changed: ['ARCHITECTURE.md', 'harness/gate/src/tree-state.mjs'],
                records: [
                    verifyRecord({
                        treePaths: {
                            'ARCHITECTURE.md': 'aaa',
                            'harness/gate/src/tree-state.mjs': 'bbb',
                        },
                    }),
                ],
                citationResolutions: [
                    { path: 'harness/gate/src/tree-state.mjs', line: 98, resolved: true },
                ],
            })
        );

        expect(blocking(report).map((finding) => finding.code)).not.toContain('docs-only-mismatch');
    });

    it('does not block a cited changed sibling outside ### Changed', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ extra: 'See `harness/gate/src/tree-state.mjs:98`.' }),
                changed: [...DEFAULT_CHANGED, 'harness/gate/src/tree-state.mjs'],
                citationResolutions: [
                    { path: 'harness/gate/src/tree-state.mjs', line: 98, resolved: true },
                ],
            })
        );

        expect(blocking(report).map((finding) => finding.code)).not.toContain('unclaimed-change');
    });

    it('does not block a negated docs-only claim beside a non-doc change', () => {
        const report = analyseResult(
            context({
                ticketBody: ticketBody({ extra: 'This is not a docs-only change.' }),
            })
        );

        expect(blocking(report).map((finding) => finding.code)).not.toContain('docs-only-mismatch');
    });

    it('blocks a failing encoding or baseline task log', () => {
        const report = analyseResult(
            context({
                logs: [
                    { name: 'verify:encoding', found: true, problem: 'U+FFFD found' },
                    { name: 'verify:baselines', found: true, problem: undefined },
                ],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ severity: 'blocking', code: 'log-finding' })
        );
    });

    it('blocks a record whose exit is not zero', () => {
        const report = analyseResult(context({ records: [verifyRecord({ exit: 1 })] }));

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ severity: 'blocking', code: 'record-exit' })
        );
    });
});

/**
The scoped-record closure check: a `test` record that proved a changed scope is the ticket's evidence
only when a full `test` record proves the same `head` and the recorded `scope` covers the delta the
selection predicate maps. RISK-harness-gate-22.
*/
const MEMBERS = [
    { directory: 'apps/x', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
];

const changedScope = () => ({
    kind: 'changed',
    changed: ['apps/x/src/a.ts'],
    members: [{ directory: 'apps/x', hasDependents: true }],
    suites: ['test:site'],
    reason: 'changed scope: 1 member, 1 root suite',
});

const scopedTestRecord = () => ({
    gate: 'test',
    path: `tmp/gate/${TICKET}/test.exit.json`,
    record: {
        gate: 'test',
        ticket: TICKET,
        exit: 0,
        head: 'abc123',
        tree: 'cccc2222dddd',
        startedAt: STAMP,
        treePaths: { 'apps/x/src/a.ts': 'aaa' },
        scope: changedScope(),
    },
});

const fullBaseline = {
    gate: 'test',
    path: 'tmp/gate/baseline-ticket/test.exit.json',
    record: {
        gate: 'test',
        ticket: 'baseline-ticket',
        exit: 0,
        head: 'abc123',
        tree: 'base1111',
        duration: '1m 0s',
        treePaths: {},
    },
};

const scopedBase = () => ({
    ticketBody: ticketBody({
        changed: ['apps/x/src/a.ts'],
        work: ['1. Add `apps/x/src/a.ts`.'],
    }),
    changed: ['apps/x/src/a.ts'],
    records: [scopedTestRecord()],
    members: MEMBERS,
    baseline: fullBaseline,
});

const scopedContext = (overrides: Record<string, unknown> = {}) =>
    context(Object.assign(scopedBase(), overrides));

const baselineWithRecord = (overrides: Record<string, unknown>) =>
    Object.assign(structuredClone(fullBaseline), {
        record: Object.assign(structuredClone(fullBaseline.record), overrides),
    });

const testRecordWith = (overrides: Record<string, unknown>) => {
    const record = scopedTestRecord();
    return Object.assign(structuredClone(record), {
        record: Object.assign(structuredClone(record.record), overrides),
    });
};

describe('scoped test record closure (RISK-harness-gate-22)', () => {
    it('passes a scoped record whose scope covers the delta against a full baseline', () => {
        const report = analyseResult(scopedContext());

        expect(blocking(report)).toEqual([]);
    });

    // RISK-harness-gate-22: a sibling refused path in the working tree is outside the ticket Work
    // delta, so the scoped closure recomputes from the ticket-scoped set and passes.
    it('passes a scoped record when a sibling refused path is outside the ticket delta', () => {
        const report = analyseResult(
            scopedContext({
                changed: ['apps/x/src/a.ts', 'harness/gate/src/gate.ts'],
                scopeChanged: ['apps/x/src/a.ts'],
            })
        );

        expect(blocking(report)).toEqual([]);
    });

    // RISK-harness-gate-22: with no ticket-scoped set the recomputation falls back to the whole
    // changed set, so the sibling refused path still blocks.
    it('blocks a scoped record when a sibling refused path has no ticket-scoped delta', () => {
        const report = analyseResult(
            scopedContext({
                changed: ['apps/x/src/a.ts', 'harness/gate/src/gate.ts'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-unmappable' })
        );
    });

    // RISK-harness-gate-22: a ticket path in the scoped delta that the recorded scope omits still
    // blocks, so scoping the input never excuses under-selection.
    it('blocks when a ticket-scoped change is outside the recorded scope', () => {
        const report = analyseResult(
            scopedContext({
                ticketBody: ticketBody({
                    changed: ['apps/x/src/a.ts', 'apps/x/src/b.ts'],
                    work: ['1. Add `apps/x/src/a.ts` and `apps/x/src/b.ts`.'],
                }),
                changed: ['apps/x/src/a.ts', 'apps/x/src/b.ts', 'harness/gate/src/gate.ts'],
                scopeChanged: ['apps/x/src/a.ts', 'apps/x/src/b.ts'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-under-selects' })
        );
    });

    // RISK-harness-gate-22: the baseline coverage rule stays whole-tree, so a same-head baseline
    // differing on a sibling path outside scope.changed still blocks.
    it('blocks when a same-head baseline differs on a sibling path outside the ticket delta', () => {
        const report = analyseResult(
            scopedContext({
                changed: ['apps/x/src/a.ts', 'harness/gate/src/gate.ts'],
                scopeChanged: ['apps/x/src/a.ts'],
                baseline: baselineWithRecord({
                    treePaths: { 'harness/gate/src/gate.ts': 'sibling' },
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a changed path outside the recorded scope', () => {
        const report = analyseResult(
            scopedContext({
                ticketBody: ticketBody({
                    changed: ['apps/x/src/a.ts', 'apps/x/src/b.ts'],
                    work: ['1. Add `apps/x/src/a.ts` and `apps/x/src/b.ts`.'],
                }),
                changed: ['apps/x/src/a.ts', 'apps/x/src/b.ts'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-under-selects' })
        );
        expect(
            blocking(report)
                .map((entry) => entry.message)
                .join(' ')
        ).toContain('runs the full suite itself');
    });

    // The post-run guard: `startGate` now pre-empts the pre-run known case by running the full suite,
    // so this case is a record written when a baseline existed whose baseline is now gone.
    it('blocks a scoped record with no full baseline', () => {
        const report = analyseResult(scopedContext({ baseline: undefined }));

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
        expect(
            blocking(report)
                .map((entry) => entry.message)
                .join(' ')
        ).toContain('runs the full suite itself');
    });

    it('blocks a same-head baseline whose record is not green', () => {
        const report = analyseResult(
            scopedContext({
                baseline: baselineWithRecord({ exit: 1 }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a same-head baseline that is itself scoped', () => {
        const scope = changedScope();
        const report = analyseResult(
            scopedContext({
                baseline: baselineWithRecord({ scope }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a same-head baseline with a null scope rather than throwing', () => {
        const report = analyseResult(
            scopedContext({
                // oxlint-disable-next-line unicorn/no-null -- a malformed record is the case under test.
                baseline: baselineWithRecord({ scope: null }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a baseline for a different head', () => {
        const report = analyseResult(
            scopedContext({
                baseline: baselineWithRecord({ head: 'other' }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a same-head baseline whose tree differs outside the recorded scope', () => {
        const report = analyseResult(
            scopedContext({
                baseline: baselineWithRecord({
                    treePaths: { 'apps/x/src/reverted.ts': 'old' },
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks when the workspace membership could not be read', () => {
        const report = analyseResult(scopedContext({ members: undefined }));

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-unmappable' })
        );
    });

    it('blocks when the current delta cannot be mapped by the selection predicate', () => {
        const report = analyseResult(
            scopedContext({
                ticketBody: ticketBody({
                    changed: ['package.json'],
                    work: ['1. Touch `package.json`.'],
                }),
                changed: ['package.json'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-unmappable' })
        );
    });

    it('blocks a recorded scope that omits a selected member', () => {
        const scope = Object.assign(changedScope(), { members: [] });
        const report = analyseResult(
            scopedContext({
                records: [testRecordWith({ scope })],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-under-selects' })
        );
        expect(
            blocking(report)
                .map((entry) => entry.message)
                .join(' ')
        ).toContain('apps/x');
    });

    it('blocks a recorded scope that omits a selected root suite', () => {
        const scope = Object.assign(changedScope(), { suites: [] });
        const report = analyseResult(
            scopedContext({
                records: [testRecordWith({ scope })],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-under-selects' })
        );
        expect(
            blocking(report)
                .map((entry) => entry.message)
                .join(' ')
        ).toContain('test:site');
    });

    it.each([
        // oxlint-disable-next-line unicorn/no-null -- a null scope is a malformed-record case.
        ['a null scope', null],
        ['a scope with an unknown kind', { kind: 'garbage' }],
        ['a changed scope missing its fields', { kind: 'changed' }],
        ['a string scope', 'changed'],
    ])('blocks a record with %s instead of reading it as full', (_label, scope) => {
        const report = analyseResult(
            scopedContext({
                records: [testRecordWith({ scope })],
                baseline: undefined,
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-malformed' })
        );
    });

    it('reads a record with no scope as full', () => {
        const report = analyseResult(
            scopedContext({
                records: [testRecordWith({ scope: undefined })],
                baseline: undefined,
            })
        );

        expect(blocking(report)).toEqual([]);
    });
});

const NO_SUITE_SCOPE = {
    kind: 'changed',
    changed: ['agent_memory/tests.md'],
    members: [],
    suites: [],
    reason: 'no test suite reads the changed paths (ledger, docs or config only)',
};

const noSuiteTestRecord = () => ({
    gate: 'test',
    path: `tmp/gate/${TICKET}/test.exit.json`,
    record: {
        gate: 'test',
        ticket: TICKET,
        exit: 0,
        head: 'abc123',
        tree: 'cccc2222dddd',
        startedAt: STAMP,
        treePaths: { 'agent_memory/tests.md': 'aaa' },
        scope: NO_SUITE_SCOPE,
    },
});

const noSuiteRecordWith = (overrides: Record<string, unknown>) => {
    const record = noSuiteTestRecord();
    return Object.assign(structuredClone(record), {
        record: Object.assign(structuredClone(record.record), overrides),
    });
};

const noSuiteBase = () => ({
    ticketBody: ticketBody({
        changed: ['agent_memory/tests.md'],
        work: ['1. Touch `agent_memory/tests.md`.'],
    }),
    changed: ['agent_memory/tests.md'],
    records: [noSuiteTestRecord()],
    members: MEMBERS,
    baseline: undefined,
});

const noSuiteContext = (overrides: Record<string, unknown> = {}) =>
    context(Object.assign(noSuiteBase(), overrides));

describe('no-suite changed record closure (RISK-harness-gate-36)', () => {
    it('passes a no-suite changed scope without a full baseline', () => {
        const report = analyseResult(noSuiteContext());

        expect(blocking(report)).toEqual([]);
    });

    // RISK-harness-gate-36: a docs-only ticket delta beside a sibling member path in the whole
    // tree does not escape closure: an unlisted changed path needs a covering full baseline.
    it('blocks a no-suite ticket delta when an unlisted changed path has no full baseline', () => {
        const report = analyseResult(
            noSuiteContext({
                changed: ['agent_memory/tests.md', 'apps/x/src/a.ts'],
                scopeChanged: ['agent_memory/tests.md'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('blocks a no-suite ticket delta when a same-head baseline differs on the unlisted path', () => {
        const report = analyseResult(
            noSuiteContext({
                changed: ['agent_memory/tests.md', 'apps/x/src/a.ts'],
                scopeChanged: ['agent_memory/tests.md'],
                records: [
                    noSuiteRecordWith({
                        treePaths: {
                            'agent_memory/tests.md': 'aaa',
                            'apps/x/src/a.ts': 'new',
                        },
                    }),
                ],
                baseline: baselineWithRecord({
                    treePaths: {
                        'agent_memory/tests.md': 'aaa',
                        'apps/x/src/a.ts': 'old',
                    },
                }),
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-no-baseline' })
        );
    });

    it('passes a no-suite ticket delta when a same-head baseline covers the whole tree', () => {
        const report = analyseResult(
            noSuiteContext({
                changed: ['agent_memory/tests.md', 'apps/x/src/a.ts'],
                scopeChanged: ['agent_memory/tests.md'],
                records: [
                    noSuiteRecordWith({
                        treePaths: {
                            'agent_memory/tests.md': 'aaa',
                            'apps/x/src/a.ts': 'new',
                        },
                    }),
                ],
                baseline: baselineWithRecord({
                    treePaths: {
                        'agent_memory/tests.md': 'aaa',
                        'apps/x/src/a.ts': 'new',
                    },
                }),
            })
        );

        expect(blocking(report)).toEqual([]);
    });

    it('blocks a no-suite changed scope when the current delta selects a member', () => {
        const report = analyseResult(
            noSuiteContext({
                ticketBody: ticketBody({
                    changed: ['apps/x/src/a.ts'],
                    work: ['1. Add `apps/x/src/a.ts`.'],
                }),
                changed: ['apps/x/src/a.ts'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-under-selects' })
        );
    });

    it('blocks a no-suite changed scope when the current delta cannot be mapped', () => {
        const report = analyseResult(
            noSuiteContext({
                ticketBody: ticketBody({
                    changed: ['package.json'],
                    work: ['1. Touch `package.json`.'],
                }),
                changed: ['package.json'],
            })
        );

        expect(blocking(report)).toContainEqual(
            expect.objectContaining({ code: 'scope-unmappable' })
        );
    });
});

const sectionOf = (result: ReturnType<typeof parseResult>, name: string): string | undefined =>
    result.sections === undefined ? undefined : result.sections.get(name);

describe('parseResult (RISK-harness-gate-05)', () => {
    it('reads the latest Result section and its subsections', () => {
        const result = parseResult(
            ['## Result — one', '### Changed', 'old', '## Result — two', '### Changed', 'new'].join(
                '\n'
            )
        );

        expect(result.stamp).toBe('two');
        expect(sectionOf(result, 'Changed')).toContain('new');
        expect(sectionOf(result, 'Changed')).not.toContain('old');
    });

    it('slices the Result body at the next ## heading', () => {
        const result = parseResult(
            [
                '## Result — one',
                '',
                '### Changed',
                '',
                'a file changed',
                '',
                '## Notes',
                '',
                `See \`${SOURCE}:99999\`.`,
            ].join('\n')
        );

        expect(result.body).toContain('a file changed');
        expect(result.body).not.toContain('## Notes');
        expect(result.body).not.toContain('99999');
        expect(sectionOf(result, 'Notes')).toBeUndefined();
    });
});

/**
The `verify summary` producer and parser share one module; a row the producer formats must parse back
to the exit it was given, so a change to the status token reds here rather than silently starving
`taskExitOf` and reporting the log's first line as the task's problem.
*/
const summaryLog = (rows: [string, number][]): string =>
    [
        'verify summary',
        ...rows.map(([name, exit]) => formatSummaryRow(name, 20, '1s'.padStart(6), exit)),
        '',
        '',
    ].join('\n');

describe('verify summary round-trip (RISK-harness-gate-05)', () => {
    it('parses an ok row and a FAILED row back to their exits', () => {
        const log = summaryLog([
            ['verify:encoding', 0],
            ['verify:baselines', 2],
        ]);

        expect(taskExitOf(log, 'verify:encoding')).toBe(0);
        expect(taskExitOf(log, 'verify:baselines')).toBe(2);
    });

    it('returns undefined for a task no row names', () => {
        expect(
            taskExitOf(summaryLog([['verify:encoding', 0]]), 'verify:baselines')
        ).toBeUndefined();
    });
});

/**
RISK-harness-gate-17: `check-result` reads each parallel task log by a name derived from the task, and `verify.ts`
writes each log by the same derivation. The two lists are edited together; a task renamed in
`PHASES` that misses `LOG_TASKS` (or vice versa) reds here rather than leaving a failed encoding or
baseline task unread.
*/
describe('parallel task log names (RISK-harness-gate-17)', () => {
    it('derives every collected log from a PHASES task name', () => {
        const source = readFileSync(new URL('../../src/verify.ts', import.meta.url), 'utf8');
        const phaseNames = Array.from(
            source.matchAll(/\{\s*name:\s*'(?<name>[^']+)',\s*command:/gu),
            (match) => {
                const { groups } = match;
                return groups === undefined ? '' : groups.name;
            }
        );

        expect(phaseNames).toContain('verify:encoding');
        for (const name of LOG_TASKS) {
            expect(phaseNames).toContain(name);
        }
    });

    it('derives every collected log path through taskLogName, with no task filename literal', () => {
        const source = readFileSync(
            new URL('../../src/check-result/collect.ts', import.meta.url),
            'utf8'
        );

        expect(source).toContain('taskLogName(');
        expect(source).toContain('parallelLogDirectory(');
        // A re-introduced `verify-encoding.log` / `verify-baselines.log` or `verify-parallel` literal
        // is the exact copy the shared helpers replace, so no task filename may be spelled here.
        expect(source).not.toMatch(/verify-(?:encoding|baselines)\.log/u);
        expect(source).not.toMatch(/['"]verify-parallel['"]/u);
    });
});

/**
The CLI half: the exit code and the named finding are what the Developer and Reviewer act on, so one
throwaway git repository proves them against the real `treeReport()` tree and maps.
*/
const fixture = { root: '' };

const git = (arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: fixture.root, encoding: 'utf8' });

const scriptPath = () => path.join(fixture.root, 'harness', 'gate', 'src', 'check-result.ts');

const cliTicketBody = (
    options: {
        changed?: string[];
        checklist?: string[];
        extra?: string;
        work?: string[];
    } = {}
): string => {
    const {
        changed = [SOURCE],
        checklist = DEFAULT_CHECKLIST,
        extra = '',
        work = [`1. Add \`${SOURCE}\`.`],
    } = options;
    const lines = [
        '# Check result',
        '',
        '## Work',
        '',
        ...work,
        '',
        '## Manual checklist',
        '',
        `- The script names a blocking finding (\`${SOURCE}\`).`,
        '',
        `## Result — ${STAMP}`,
        '',
        '### Changed',
        '',
        '```text',
        ...changed.map((file) => ` M ${file}`),
        '```',
        '',
        '### Manual checklist',
        '',
        ...checklist,
        '',
    ];
    if (extra !== '') {
        lines.push(extra, '');
    }
    return lines.join('\n');
};

const writeTicket = async (id: string, body: string): Promise<void> => {
    await writeFile(path.join(fixture.root, '.devtool', 'features', `${id}.md`), body);
};

const writeRecord = async (
    id: string,
    options: { readonly untracked?: boolean; readonly startedAt?: string } = {}
): Promise<void> => {
    const directory = path.join(fixture.root, 'tmp', 'gate', id);
    await mkdir(directory, { recursive: true });
    const report = treeReport(fixture.root);
    const record: Record<string, unknown> = {
        gate: 'verify',
        ticket: id,
        exit: 0,
        startedAt: options.startedAt ?? new Date().toISOString(),
        tree: report.tree,
        treePaths: report.treePaths,
    };
    if (options.untracked === true) {
        record.untracked = report.untracked;
    }
    await writeFile(path.join(directory, 'verify.exit.json'), JSON.stringify(record));
};

/**
The runner's `verify summary` block, which `check-result` reads to learn each task's exit. The rows
come from the producer's formatter, so the fixture cannot drift from a real `verify.log`.
*/
const gitCommitFixture = (message: string): void => {
    git(['add', '-A']);
    git([
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '--allow-empty',
        '-m',
        message,
    ]);
};

/**
A scoped `test` record: the tree report proves the checkout, and `scope` stores the selection the run
applied. `head` must match the full baseline the closure check looks for.
*/
const writeScopedTestRecord = async (id: string, scope: unknown, head: string): Promise<void> => {
    const directory = path.join(fixture.root, 'tmp', 'gate', id);
    await mkdir(directory, { recursive: true });
    const report = treeReport(fixture.root);
    await writeFile(
        path.join(directory, 'test.exit.json'),
        JSON.stringify({
            gate: 'test',
            ticket: id,
            exit: 0,
            startedAt: new Date().toISOString(),
            head,
            tree: report.tree,
            treePaths: report.treePaths,
            untracked: report.untracked,
            scope,
        })
    );
};

/**
A green full `test` record in a sibling ticket directory, the baseline a scoped record descends from.
It proves the same working tree the scoped record was taken on (the scenario where the full gate ran
on the dirty tree, then a scoped run followed), so only the selection's coverage is under test here;
the reverted-path tree mismatch is a unit case.
*/
const writeFullBaseline = async (head: string): Promise<void> => {
    const directory = path.join(fixture.root, 'tmp', 'gate', 'baseline-ticket');
    await mkdir(directory, { recursive: true });
    const report = treeReport(fixture.root);
    await writeFile(
        path.join(directory, 'test.exit.json'),
        JSON.stringify({
            gate: 'test',
            ticket: 'baseline-ticket',
            exit: 0,
            startedAt: new Date().toISOString(),
            head,
            tree: 'base-tree',
            duration: '1m 0s',
            treePaths: report.treePaths,
            untracked: report.untracked,
        })
    );
};

const writeVerifyLog = async (
    id: string,
    rows: { name: string; exit: number }[]
): Promise<void> => {
    const directory = path.join(fixture.root, 'tmp', 'gate', id);
    await mkdir(directory, { recursive: true });
    const summary = rows.map(({ name, exit }) =>
        formatSummaryRow(name, 20, '1s'.padStart(6), exit)
    );
    await writeFile(
        path.join(directory, gateLogName('verify')),
        ['verify summary', ...summary, '', ''].join('\n')
    );
};

const writeEncodingLog = async (id: string, text: string): Promise<void> => {
    const directory = path.join(
        fixture.root,
        'tmp',
        'gate',
        id,
        path.basename(parallelLogDirectory(id))
    );
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, taskLogName('verify:encoding')), text);
};

const run = (id: string, arguments_: string[] = []) =>
    spawnSync(process.execPath, [SCRIPT, id, ...arguments_], {
        cwd: fixture.root,
        encoding: 'utf8',
    });

const isReport = (value: unknown): value is Report =>
    typeof value === 'object' &&
    value !== null &&
    'blocking' in value &&
    'findings' in value &&
    typeof value.blocking === 'number' &&
    Array.isArray(value.findings);

beforeAll(async () => {
    fixture.root = await mkdtemp(path.join(tmpdir(), 'check-result-'));
    git(['init', '--quiet']);
    git(['config', 'core.autocrlf', 'false']);
    await mkdir(path.join(fixture.root, 'harness', 'gate', 'src'), { recursive: true });
    await mkdir(path.join(fixture.root, '.devtool', 'features'), { recursive: true });
    // A committed workspace so the scoped-record cases can recompute the selection and find a
    // full baseline; the non-scoped cases never read these.
    await mkdir(path.join(fixture.root, 'apps', 'x', 'src'), { recursive: true });
    await writeFile(
        path.join(fixture.root, 'pnpm-workspace.yaml'),
        "packages:\n    - 'apps/*'\n    - 'packages/*'\n    - 'tools/*'\n"
    );
    await writeFile(
        path.join(fixture.root, 'apps', 'x', 'package.json'),
        JSON.stringify({ name: 'x', scripts: { test: 'vitest run' } })
    );
    await writeFile(path.join(fixture.root, '.gitignore'), 'tmp/\n.devtool/\n');
    await writeFile(scriptPath(), 'first\n');
    git(['add', '.']);
    git([
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
});

afterAll(async () => {
    await rm(fixture.root, { recursive: true, force: true });
});

describe('check-result CLI (RISK-harness-gate-05)', () => {
    it('exits 0 for a Result its record and working tree back', async () => {
        const id = 'valid-ticket';
        await writeFile(scriptPath(), 'valid\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);

        const result = run(id);

        expect(result.status).toBe(0);
        expect(result.stdout).toContain('0 blocking');
    });

    it('does not block a passing task that prints', async () => {
        const id = 'passing-print-ticket';
        await writeFile(scriptPath(), 'passing\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);
        await writeVerifyLog(id, [
            { name: 'verify:encoding', exit: 0 },
            { name: 'verify:baselines', exit: 0 },
        ]);
        await writeEncodingLog(id, 'a moved path\n');

        const result = run(id);

        expect(result.status).toBe(0);
        expect(result.stdout).not.toContain('log-finding');
    });

    it("blocks a failing task's output", async () => {
        const id = 'failing-print-ticket';
        await writeFile(scriptPath(), 'failing\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);
        await writeVerifyLog(id, [
            { name: 'verify:encoding', exit: 1 },
            { name: 'verify:baselines', exit: 0 },
        ]);
        await writeEncodingLog(id, 'U+FFFD found\n');

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain('log-finding');
        expect(result.stdout).toContain('verify:encoding');
    });

    it('blocks a task log when no summary row names its exit', async () => {
        const id = 'no-exit-ticket';
        await writeFile(scriptPath(), 'no-exit\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);
        await writeEncodingLog(id, 'U+FFFD found\n');

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain('log-finding');
        expect(result.stdout).toContain('verify:encoding');
    });

    it('exits 1 naming a ticket path that moved after the record', async () => {
        const id = 'drifted-ticket';
        await writeFile(scriptPath(), 'drift-before\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);
        await writeFile(scriptPath(), 'drift-after\n');

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain(SOURCE);
    });

    it('emits the findings as JSON', async () => {
        const id = 'json-ticket';
        await writeFile(scriptPath(), 'json\n');
        await writeTicket(id, cliTicketBody({ checklist: ['- An unanswered item.'] }));
        await writeRecord(id);

        const result = run(id, ['--json']);
        const parsed: unknown = JSON.parse(result.stdout);
        if (!isReport(parsed)) {
            throw new Error('the CLI did not emit a report');
        }

        expect(result.status).toBe(1);
        expect(parsed.blocking).toBeGreaterThan(0);
        expect(parsed.findings).toContainEqual(
            expect.objectContaining({ code: 'unanswered-checklist' })
        );
    });

    it('does not read a URL authority and port as a citation', async () => {
        const id = 'url-ticket';
        await writeFile(scriptPath(), 'url\n');
        await writeTicket(
            id,
            cliTicketBody({ extra: 'See https://example.com:8080/docs for details.' })
        );
        await writeRecord(id);

        const result = run(id);

        expect(result.status).toBe(0);
        expect(result.stdout).not.toContain('example.com:8080');
    });

    it('exits 1 naming an unresolved root-file citation', async () => {
        const id = 'root-citation-ticket';
        await writeFile(scriptPath(), 'root\n');
        await writeFile(path.join(fixture.root, 'package.json'), '{}\n');
        await writeTicket(
            id,
            cliTicketBody({
                extra: 'See `package.json:999`.',
            })
        );
        await writeRecord(id);

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain('package.json:999');
    });

    // The tracked map cannot name a spec added after the gate; the untracked map can. The record is
    // written from the gate's own producer, so only a live report notices the new file.
    it('names an untracked file added after the record', async () => {
        const id = 'untracked-drift-ticket';
        const extra = path.join(fixture.root, 'scratch-untracked.txt');
        await writeFile(scriptPath(), 'untracked-ok\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id, { untracked: true });
        await writeFile(extra, 'after\n');

        try {
            const result = run(id);

            // The added path is outside the ticket's write set, so it is reported, not blocking —
            // but only the untracked map can name it; `treePaths` holds tracked paths only.
            expect(result.status).toBe(0);
            expect(result.stdout).toContain('scratch-untracked.txt');
            expect(result.stdout).toContain('sibling-drift');
        } finally {
            await rm(extra, { force: true });
        }
    });

    // A post-gate fix adds a ticket spec and lists it in `### Changed`; the mtime branch owns the
    // write, so the untracked map's drift for that same path is not named a second time.
    it('reports a ticket file added after the record once', async () => {
        const id = 'added-after-gate-ticket';
        const untrackedPath = 'harness/gate/tests/unit/added-after-gate.test.ts';
        const addedFile = path.join(fixture.root, untrackedPath);
        await writeFile(scriptPath(), 'added-once\n');
        await writeTicket(id, cliTicketBody({ changed: [SOURCE, untrackedPath] }));
        await writeRecord(id, { untracked: true, startedAt: '2026-12-01T00:00:00.000Z' });

        try {
            await mkdir(path.dirname(addedFile), { recursive: true });
            await writeFile(addedFile, 'after\n');

            const result = run(id, ['--json']);
            const parsed: unknown = JSON.parse(result.stdout);
            if (!isReport(parsed)) {
                throw new Error('the CLI did not emit a report');
            }
            const named = parsed.findings.filter(
                (finding) =>
                    finding.severity === 'blocking' && finding.message.includes(untrackedPath)
            );

            expect(result.status).toBe(1);
            expect(named.map((finding) => finding.code)).toEqual(['added-drift']);
        } finally {
            await rm(addedFile, { force: true });
        }
    });

    it('stays green for a record without untracked', async () => {
        const id = 'no-untracked-ticket';
        await writeFile(scriptPath(), 'no-untracked\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);

        const result = run(id);

        expect(result.status).toBe(0);
    });

    // RISK-harness-gate-36: a no-suite changed record spawned no suite, so it needs no full baseline
    // while the current delta still maps to no test work.
    it('accepts a no-suite test record without a full baseline', async () => {
        const id = 'no-suite-ticket';
        const memoryPath = 'agent_memory/tests.md';
        gitCommitFixture('clean for a no-suite record');
        await mkdir(path.join(fixture.root, 'agent_memory'), { recursive: true });
        await writeFile(path.join(fixture.root, memoryPath), 'ledger\n');
        await writeTicket(
            id,
            cliTicketBody({
                changed: [memoryPath],
                work: [`1. Touch \`${memoryPath}\`.`],
            })
        );
        const head = git(['rev-parse', 'HEAD']).trim();
        await writeScopedTestRecord(id, NO_SUITE_SCOPE, head);

        const result = run(id);

        expect(result.status).toBe(0);
        expect(result.stdout).not.toContain('scope-no-baseline');
    });

    it('accepts a scoped record whose scope covers the delta against a full baseline', async () => {
        const id = 'scoped-inside-ticket';
        const appSource = 'apps/x/src/a.ts';
        gitCommitFixture('clean for a scoped record');
        await writeFile(path.join(fixture.root, 'apps', 'x', 'src', 'a.ts'), 'inside\n');
        await writeTicket(id, cliTicketBody({ changed: [appSource] }));
        const head = git(['rev-parse', 'HEAD']).trim();
        await writeFullBaseline(head);
        await writeScopedTestRecord(
            id,
            {
                kind: 'changed',
                changed: [appSource],
                members: [{ directory: 'apps/x', hasDependents: true }],
                suites: ['test:site'],
                reason: 'changed scope: 1 member, 1 root suite',
            },
            head
        );

        const result = run(id);

        expect(result.status).toBe(0);
    });

    it('blocks a null-scope test record as malformed rather than throwing', async () => {
        const id = 'null-scope-ticket';
        await writeFile(scriptPath(), 'null-scope\n');
        await writeTicket(id, cliTicketBody());
        await writeRecord(id);
        const head = git(['rev-parse', 'HEAD']).trim();
        const nullScope: unknown = JSON.parse('null');
        await writeScopedTestRecord(id, nullScope, head);

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain('scope-malformed');
    });

    it('blocks a scoped record whose scope omits a changed path', async () => {
        const id = 'scoped-outside-ticket';
        const first = 'apps/x/src/a.ts';
        const second = 'apps/x/src/b.ts';
        gitCommitFixture('clean for the outside-scope record');
        await writeFile(path.join(fixture.root, 'apps', 'x', 'src', 'a.ts'), 'outside-a\n');
        await writeFile(path.join(fixture.root, 'apps', 'x', 'src', 'b.ts'), 'outside-b\n');
        await writeTicket(id, cliTicketBody({ changed: [first, second] }));
        const head = git(['rev-parse', 'HEAD']).trim();
        await writeFullBaseline(head);
        await writeScopedTestRecord(
            id,
            {
                kind: 'changed',
                changed: [first],
                members: [{ directory: 'apps/x', hasDependents: true }],
                suites: ['test:site'],
                reason: 'changed scope: 1 member, 1 root suite',
            },
            head
        );

        const result = run(id);

        expect(result.status).toBe(1);
        expect(result.stdout).toContain('scope-under-selects');
        expect(result.stdout).toContain('runs the full suite itself');
    });

    it('scopes a sibling refused path out of the closure recomputation when Work omits it', async () => {
        const id = 'scoped-sibling-outside-work';
        const appSource = 'apps/x/src/a.ts';
        gitCommitFixture('clean for the sibling scoped record');
        await writeFile(path.join(fixture.root, appSource), 'sibling-inside-a\n');
        await writeFile(
            path.join(fixture.root, 'harness', 'gate', 'src', 'sibling.ts'),
            'sibling\n'
        );
        await writeTicket(
            id,
            cliTicketBody({ changed: [appSource], work: [`1. Add \`${appSource}\`.`] })
        );
        const head = git(['rev-parse', 'HEAD']).trim();
        await writeFullBaseline(head);
        await writeScopedTestRecord(
            id,
            {
                kind: 'changed',
                changed: [appSource],
                members: [{ directory: 'apps/x', hasDependents: true }],
                suites: ['test:site'],
                reason: 'changed scope: 1 member, 1 root suite',
            },
            head
        );

        const result = run(id);

        expect(result.status).toBe(0);
        expect(result.stdout).not.toContain('scope-unmappable');
    });
});
