/**
`harness/gate/src/gate.ts`'s run planning: a `verify` run spawns its full command, a `test` run spawns
the changed selection when a green full record at its head covers the tree, an unmappable delta falls
back to the full `pnpm test`, and a ledger/docs-only delta spawns no suite and records why. A changed
run with no covering full `test` record at its head also falls back to the full suite before
spawning. The spawner is injected, so the command is observed without running a suite; `treeReport()`
still fingerprints the real checkout.

RISK-harness-gate-22, RISK-harness-gate-24.
*/
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

import { afterEach, describe, expect, it } from 'vitest';

import {
    gateDirectory,
    gateRecordFile,
    gateRecordPath,
    readGateRecord,
    type GateRecord,
    type GateTreeReport,
} from '../../src/gate-record';
import { planTestRun, type GateChild, type GateSpawner } from '../../src/gate-plan';
import { parseArguments, startGate } from '../../src/gate';
import type { WorkspaceMember } from '../../src/workspace-members';

const TICKET = 'gate-scope-fixture';
const originalExitCode = process.exitCode;

const MEMBERS: WorkspaceMember[] = [
    { directory: 'apps/alpha', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'apps/beta', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'apps/gamma', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'packages/alpha', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'packages/beta', hasManifest: true, hasTestScript: true, hasPackageSuite: true },
    {
        directory: 'harness/typescript-config',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    { directory: 'harness/board', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'harness/bare', hasManifest: true, hasTestScript: false, hasPackageSuite: false },
];

interface Recorder {
    readonly commands: string[];
    readonly spawner: GateSpawner;
    finish: () => void;
}

/**
A spawner that records each command and hands the run a child whose close can be fired from the
case, so `startGate` writes its record synchronously.
*/
const createRecorder = (): Recorder => {
    const commands: string[] = [];
    const pending: (() => void)[] = [];
    const spawner: GateSpawner = (command) => {
        commands.push(command);
        let close: ((code: number) => void) | undefined;
        const child: GateChild = {
            stdout: Readable.from([]),
            stderr: Readable.from([]),
            on: (_event, listener) => {
                close = listener;
            },
        };
        pending.push(() => {
            if (close !== undefined) {
                close(0);
            }
        });
        return child;
    };
    return {
        commands,
        spawner,
        finish: () => {
            const fires = pending.splice(0);
            for (const fire of fires) {
                fire();
            }
        },
    };
};

const FIXTURE_HEAD = 'fixture-head';
const FIXTURE_REPORT: GateTreeReport = {
    tree: 'fixture-tree',
    treePaths: { 'apps/alpha/src/index.ts': 'digest-alpha' },
    untracked: {},
};

/**
A gate root under this ticket's own directory, so the fixture baselines live and are cleaned up with
the real record the run writes.
*/
const fixtureGateRoot = (): string => path.join(gateDirectory(TICKET), 'baselines');

/**
Write a green full `test` record for the fixture head into its own ticket directory under `gateRoot`;
the overrides let a case drift the tree or the head.
*/
const writeBaseline = (gateRoot: string, overrides: Partial<GateRecord> = {}): void => {
    const directory = path.join(gateRoot, 'baseline-ticket');
    mkdirSync(directory, { recursive: true });
    const record: GateRecord = {
        gate: 'test',
        ticket: 'baseline-ticket',
        exit: 0,
        head: FIXTURE_HEAD,
        tree: 'baseline-tree',
        duration: '1s',
        treePaths: FIXTURE_REPORT.treePaths,
        untracked: FIXTURE_REPORT.untracked,
    };
    writeFileSync(
        gateRecordFile(directory, 'test'),
        JSON.stringify(Object.assign(record, overrides))
    );
};

afterEach(async () => {
    process.exitCode = originalExitCode;
    // `startGate` closes its log stream asynchronously; let the flush finish before the fixture
    // directory is removed, or the late write lands in a deleted path.
    await new Promise<void>((resolve) => {
        setTimeout(() => {
            resolve();
        }, 50);
    });
    rmSync(gateDirectory(TICKET), { recursive: true, force: true });
});

describe('planTestRun (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: a verify run keeps its command.
    it('keeps the full command for a verify run', () => {
        expect(planTestRun('verify')).toStrictEqual({ command: 'pnpm verify' });
    });

    // RISK-harness-gate-22: a test run spawns the selected command and carries its scope.
    it('spawns the selected command for a changed test run', () => {
        const plan = planTestRun('test', {
            changes: ['apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
        });

        expect(plan.command).toContain('--filter "...{apps/alpha}"');
        expect(plan.command).toContain('--filter "!example-root"');
        expect(plan.scope).toMatchObject({ kind: 'changed' });
    });

    // RISK-harness-gate-22: an unmappable delta fails closed to the full test gate and records why.
    it('falls back to the full test gate for an unmappable delta', () => {
        const plan = planTestRun('test', { changes: ['package.json'], members: MEMBERS });

        expect(plan.command).toBe('pnpm test');
        expect(plan.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(plan.scope)).toContain('the full test gate runs instead');
    });

    // RISK-harness-gate-22: a ledger/docs-only delta spawns nothing and carries the reason.
    it('plans no command for a ledger or docs-only delta', () => {
        const plan = planTestRun('test', {
            changes: ['agent_memory/tests.md'],
            members: MEMBERS,
        });

        expect(plan.command).toBeUndefined();
        expect(plan.scope).toMatchObject({ kind: 'changed', members: [], suites: [] });
    });

    // RISK-harness-gate-22: the selection input is the ticket's declared ## Work delta, so a
    // sibling refused path or another member outside Work neither vetoes nor widens the selection.
    it('scopes the changed input to the ticket Work delta', () => {
        const plan = planTestRun('test', {
            changes: [
                'apps/alpha/src/index.ts',
                'apps/beta/src/index.ts',
                'harness/gate/src/gate.ts',
            ],
            members: MEMBERS,
            rootPackage: 'example-root',
            ticketBody: ['## Work', '', '1. Edit `apps/alpha/src/index.ts`.', ''].join('\n'),
        });

        expect(plan.command).toBe(
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=1 --filter "...{apps/alpha}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test && pnpm test:site'
        );
        expect(plan.scope).toStrictEqual({
            kind: 'changed',
            changed: ['apps/alpha/src/index.ts'],
            members: [{ directory: 'apps/alpha', hasDependents: true }],
            suites: ['test:site'],
            reason: 'changed scope: 1 member, 1 root suite',
        });
    });

    // RISK-harness-gate-22: with no ticket body the whole changed set is the input, so the same
    // refused sibling path still falls back to the full suite.
    it('keeps the whole-tree fallback when no ticket body is supplied', () => {
        const plan = planTestRun('test', {
            changes: [
                'apps/alpha/src/index.ts',
                'apps/beta/src/index.ts',
                'harness/gate/src/gate.ts',
            ],
            members: MEMBERS,
            rootPackage: 'example-root',
        });

        expect(plan.command).toBe('pnpm test');
        expect(plan.scope).toMatchObject({ kind: 'full' });
    });
});

describe('startGate spawns the planned command (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: a test run spawns the selected command and stores the scope it
    // applied on the record once a covering full baseline exists at the head.
    it('spawns the scoped command and records the scope', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual([
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=1 --filter "...{apps/alpha}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test && pnpm test:site',
        ]);
        const { scope } = readGateRecord(gateDirectory(TICKET), 'test');
        if (scope === undefined || scope.kind !== 'changed') {
            throw new Error('expected the record to carry a changed scope');
        }
        expect(scope.members).toStrictEqual([{ directory: 'apps/alpha', hasDependents: true }]);
        expect(scope.suites).toStrictEqual(['test:site']);
    });

    // RISK-harness-gate-22: startGate passes the ticket body into the plan, so a sibling refused
    // path outside Work does not force the full suite and the record's scope names only the ticket
    // path.
    it('scopes the start plan to the ticket Work delta', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['apps/alpha/src/index.ts', 'harness/gate/src/gate.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            ticketBody: ['## Work', '', '1. Edit `apps/alpha/src/index.ts`.', ''].join('\n'),
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual([
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=1 --filter "...{apps/alpha}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test && pnpm test:site',
        ]);
        const { scope } = readGateRecord(gateDirectory(TICKET), 'test');
        if (scope === undefined || scope.kind !== 'changed') {
            throw new Error('expected the record to carry a changed scope');
        }
        expect(scope.changed).toStrictEqual(['apps/alpha/src/index.ts']);
    });

    // RISK-harness-gate-22: an unmappable delta spawns the full gate and marks the record full with the
    // reason, so a run that fell back cannot be read as a narrow scope.
    it('spawns the full gate and records a full scope on an unmappable delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['package.json'],
            members: MEMBERS,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(record.scope)).toContain('the full test gate runs instead');
    });

    // RISK-harness-gate-22: a ledger/docs-only delta spawns no suite, exits green and records why.
    it('spawns nothing and records the reason for a ledger-only delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['agent_memory/tests.md'],
            members: MEMBERS,
            spawner: recorder.spawner,
        });

        expect(recorder.commands).toStrictEqual([]);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.exit).toBe(0);
        expect(record.scope).toMatchObject({ kind: 'changed', members: [], suites: [] });
    });
});

describe('startGate baseline pre-check (RISK-harness-gate-24)', () => {
    // RISK-harness-gate-24: with no covering full record at this head the changed run pays the full
    // suite in the same invocation and records a full scope with its reason.
    it('runs the full suite when no green full test record covers the delta', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        mkdirSync(gateRoot, { recursive: true });

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toStrictEqual({
            kind: 'full',
            reason: 'no green full test record at this head covers the delta, so the full test gate ran',
        });
    });

    // RISK-harness-gate-24: a green full record at the same head covering the tree keeps the cheap
    // changed selection.
    it('keeps the changed scope when a green full record at the same head covers the tree', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toHaveLength(1);
        expect(recorder.commands[0]).toContain('--filter "...{apps/alpha}"');
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope === undefined ? undefined : record.scope.kind).toBe('changed');
    });

    // RISK-harness-gate-24: a same-head baseline that did not prove a path outside the changed scope
    // falls back to the full suite rather than recording a scoped record for bytes it never saw.
    it('falls back when the baseline tree differs outside the changed scope', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot, {
            treePaths: Object.assign(structuredClone(FIXTURE_REPORT.treePaths), {
                'packages/alpha/src/other.ts': 'drifted',
            }),
        });

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toMatchObject({ kind: 'full' });
    });

    // RISK-harness-gate-24: a no-suite ticket delta beside an unlisted whole-tree changed path
    // still needs a same-head full baseline covering the tree; without one it pays the full suite.
    it('falls back for a no-suite ticket delta with an unlisted changed path and no baseline', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        mkdirSync(gateRoot, { recursive: true });

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['agent_memory/tests.md', 'apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            ticketBody: ['## Work', '', '1. Touch `agent_memory/tests.md`.', ''].join('\n'),
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toStrictEqual({
            kind: 'full',
            reason: 'no green full test record at this head covers the delta, so the full test gate ran',
        });
    });

    // RISK-harness-gate-24: a same-head full baseline covering the whole tree keeps a no-suite
    // ticket delta beside an unlisted changed path.
    it('keeps a no-suite ticket delta when a same-head full baseline covers the whole tree', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), {
            changes: ['agent_memory/tests.md', 'apps/alpha/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'example-root',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            ticketBody: ['## Work', '', '1. Touch `agent_memory/tests.md`.', ''].join('\n'),
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual([]);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toMatchObject({
            kind: 'changed',
            changed: ['agent_memory/tests.md'],
            members: [],
            suites: [],
        });
    });
});

describe('parseArguments (RISK-harness-gate-22)', () => {
    it('parses the ticket with no scope choice', () => {
        expect(parseArguments(['--ticket', 'fixture'])).toStrictEqual({ ticket: 'fixture' });
    });

    it('rejects --full as an unknown argument', () => {
        const parsed = parseArguments(['--ticket', 'fixture', '--full']);

        expect(parsed.error).toContain('unknown argument: --full');
    });

    it('rejects --changed as an unknown argument', () => {
        const parsed = parseArguments(['--ticket', 'fixture', '--changed']);

        expect(parsed.error).toContain('unknown argument: --changed');
    });
});

// The record path the start cases quote is the same spelling the gate log prints.
it('quotes the record path the gate writes', () => {
    expect(gateRecordPath('gate-scope-fixture', 'test')).toBe(
        'tmp/gate/gate-scope-fixture/test.exit.json'
    );
});
