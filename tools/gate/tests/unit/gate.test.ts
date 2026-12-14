/**
`tools/gate/src/gate.ts`'s run planning: a `verify` run and a `--full` test run spawn their full
command, a default test run spawns the changed selection, an unmappable delta falls back to the full
`pnpm test`, and a ledger/docs-only delta spawns no suite and records why. A changed run with no
covering full `test` record at its head also falls back to the full suite before spawning. The
spawner is injected, so the command is observed without running a suite; `treeReport()` still
fingerprints the real checkout.

RISK-tool-gate-22, RISK-tool-gate-24.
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
    { directory: 'apps/shift-left-right', hasManifest: true, hasTestScript: true },
    { directory: 'apps/test-automation-mindsets', hasManifest: true, hasTestScript: true },
    { directory: 'apps/test-pyramid', hasManifest: true, hasTestScript: true },
    { directory: 'packages/svg', hasManifest: true, hasTestScript: true },
    { directory: 'packages/theme', hasManifest: true, hasTestScript: true },
    { directory: 'packages/typescript-config', hasManifest: true, hasTestScript: true },
    { directory: 'packages/ui', hasManifest: true, hasTestScript: true },
    { directory: 'tools/board', hasManifest: true, hasTestScript: true },
    { directory: 'tools/scaffold', hasManifest: true, hasTestScript: false },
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
            close?.(0);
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
    treePaths: { 'apps/test-pyramid/src/index.ts': 'digest-pyramid' },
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
        ...overrides,
    };
    writeFileSync(gateRecordFile(directory, 'test'), JSON.stringify(record));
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

describe('planTestRun (RISK-tool-gate-22)', () => {
    // RISK-tool-gate-22: a verify run keeps its command and a `--full` test run runs `pnpm test`.
    it('keeps the full command for a verify run and a full test run', () => {
        expect(planTestRun('verify', false)).toStrictEqual({ command: 'pnpm verify' });
        expect(planTestRun('test', true)).toStrictEqual({ command: 'pnpm test' });
    });

    // RISK-tool-gate-22: a default test run spawns the selected command and carries its scope.
    it('spawns the selected command for a changed test run', () => {
        const plan = planTestRun('test', false, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
        });

        expect(plan.command).toContain('--filter "...{apps/test-pyramid}"');
        expect(plan.command).toContain('--filter "!model-builders"');
        expect(plan.scope).toMatchObject({ kind: 'changed' });
    });

    // RISK-tool-gate-22: an unmappable delta fails closed to the full test gate and records why.
    it('falls back to the full test gate for an unmappable delta', () => {
        const plan = planTestRun('test', false, { changes: ['package.json'], members: MEMBERS });

        expect(plan.command).toBe('pnpm test');
        expect(plan.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(plan.scope)).toContain('pnpm gate test --full');
    });

    // RISK-tool-gate-22: a ledger/docs-only delta spawns nothing and carries the reason.
    it('plans no command for a ledger or docs-only delta', () => {
        const plan = planTestRun('test', false, {
            changes: ['agent_memory/tests.md'],
            members: MEMBERS,
        });

        expect(plan.command).toBeUndefined();
        expect(plan.scope).toMatchObject({ kind: 'changed', members: [], suites: [] });
    });
});

describe('startGate spawns the planned command (RISK-tool-gate-22)', () => {
    // RISK-tool-gate-22: a `--full` test run spawns `pnpm test` and writes a record with no scope.
    it('spawns pnpm test for a full test run', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), true, {
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toBeUndefined();
    });

    // RISK-tool-gate-22: a default test run spawns the selected command and stores the scope it
    // applied on the record once a covering full baseline exists at the head.
    it('spawns the scoped command and records the scope', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual([
            'pnpm run build:tools && pnpm -r --workspace-concurrency=1 --filter "...{apps/test-pyramid}" --filter "!model-builders" test && pnpm test:site',
        ]);
        const { scope } = readGateRecord(gateDirectory(TICKET), 'test');
        if (scope?.kind !== 'changed') {
            throw new Error('expected the record to carry a changed scope');
        }
        expect(scope.members).toStrictEqual([
            { directory: 'apps/test-pyramid', hasDependents: true },
        ]);
        expect(scope.suites).toStrictEqual(['test:site']);
    });

    // RISK-tool-gate-22: an unmappable delta spawns the full gate and marks the record full with the
    // reason, so a default run that fell back cannot be read as a narrow scope.
    it('spawns the full gate and records a full scope on an unmappable delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            changes: ['package.json'],
            members: MEMBERS,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(record.scope)).toContain('pnpm gate test --full');
    });

    // RISK-tool-gate-22: a ledger/docs-only delta spawns no suite, exits green and records why.
    it('spawns nothing and records the reason for a ledger-only delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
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

describe('startGate baseline pre-check (RISK-tool-gate-24)', () => {
    // RISK-tool-gate-24: with no covering full record at this head the changed run pays the full
    // suite in the same invocation and records a full scope with its reason.
    it('runs the full suite when no green full test record covers the delta', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        mkdirSync(gateRoot, { recursive: true });

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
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

    // RISK-tool-gate-24: a green full record at the same head covering the tree keeps the cheap
    // changed selection.
    it('keeps the changed scope when a green full record at the same head covers the tree', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot);

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
            head: FIXTURE_HEAD,
            report: FIXTURE_REPORT,
            gateRoot,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toHaveLength(1);
        expect(recorder.commands[0]).toContain('--filter "...{apps/test-pyramid}"');
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope?.kind).toBe('changed');
    });

    // RISK-tool-gate-24: a same-head baseline that did not prove a path outside the changed scope
    // falls back to the full suite rather than recording a scoped record for bytes it never saw.
    it('falls back when the baseline tree differs outside the changed scope', () => {
        const recorder = createRecorder();
        const gateRoot = fixtureGateRoot();
        writeBaseline(gateRoot, {
            treePaths: { ...FIXTURE_REPORT.treePaths, 'packages/ui/src/other.ts': 'drifted' },
        });

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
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
});

describe('parseArguments (RISK-tool-gate-22)', () => {
    it('sets isFull for --full', () => {
        expect(parseArguments('test', ['--ticket', 'fixture', '--full'])).toStrictEqual({
            ticket: 'fixture',
            isFull: true,
        });
    });

    it('leaves isFull false for the --changed alias', () => {
        expect(parseArguments('test', ['--ticket', 'fixture', '--changed'])).toStrictEqual({
            ticket: 'fixture',
            isFull: false,
        });
    });

    it('errors when both --full and --changed are given', () => {
        const parsed = parseArguments('test', ['--ticket', 'fixture', '--full', '--changed']);

        expect(parsed.isFull).toBe(true);
        expect(parsed.error).toContain('--full and --changed');
    });

    it('refuses --full for a non-test gate', () => {
        const parsed = parseArguments('verify', ['--ticket', 'fixture', '--full']);

        expect(parsed.isFull).toBe(true);
        expect(parsed.error).toContain('--full is only valid for the test gate');
    });
});

// The record path the start cases quote is the same spelling the gate log prints.
it('quotes the record path the gate writes', () => {
    expect(gateRecordPath('gate-scope-fixture', 'test')).toBe(
        'tmp/gate/gate-scope-fixture/test.exit.json'
    );
});
