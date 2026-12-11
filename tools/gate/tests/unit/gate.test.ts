/**
`tools/gate/src/gate.ts`'s run planning: an unflagged gate spawns its old full command, a `--changed`
test run spawns the selection, an unmappable delta falls back to the full `pnpm test`, and a
ledger/docs-only delta spawns no suite and records why. The spawner is injected, so the command is
observed without running a suite; `treeReport()` still fingerprints the real checkout.

RISK-tool-gate-22.
*/
import { rmSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

import { afterEach, describe, expect, it } from 'vitest';

import { gateDirectory, gateRecordPath, readGateRecord } from '../../src/gate-record';
import { planTestRun, type GateChild, type GateSpawner } from '../../src/gate-plan';
import { startGate } from '../../src/gate';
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
    // RISK-tool-gate-22: a verify run and an unflagged test run keep their old commands.
    it('keeps the full command for a verify run and an unflagged test run', () => {
        expect(planTestRun('verify', false)).toStrictEqual({ command: 'pnpm verify' });
        expect(planTestRun('test', false)).toStrictEqual({ command: 'pnpm test' });
    });

    // RISK-tool-gate-22: a scoped test run spawns the selected command and carries its scope.
    it('spawns the selected command for a changed test run', () => {
        const plan = planTestRun('test', true, {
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
        const plan = planTestRun('test', true, { changes: ['package.json'], members: MEMBERS });

        expect(plan.command).toBe('pnpm test');
        expect(plan.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(plan.scope)).toContain('pnpm gate test');
    });

    // RISK-tool-gate-22: a ledger/docs-only delta spawns nothing and carries the reason.
    it('plans no command for a ledger or docs-only delta', () => {
        const plan = planTestRun('test', true, {
            changes: ['agent_memory/tests.md'],
            members: MEMBERS,
        });

        expect(plan.command).toBeUndefined();
        expect(plan.scope).toMatchObject({ kind: 'changed', members: [], suites: [] });
    });
});

describe('startGate spawns the planned command (RISK-tool-gate-22)', () => {
    // RISK-tool-gate-22: an unflagged test run still spawns `pnpm test` and writes a full record.
    it('spawns pnpm test for a full test run', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), false, {
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toBeUndefined();
    });

    // RISK-tool-gate-22: a changed test run spawns the selected command and stores the scope it
    // applied on the record.
    it('spawns the scoped command and records the scope', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), true, {
            changes: ['apps/test-pyramid/src/index.ts'],
            members: MEMBERS,
            rootPackage: 'model-builders',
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
    // reason, so a `--changed` run that fell back cannot be read as a narrow scope.
    it('spawns the full gate and records a full scope on an unmappable delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), true, {
            changes: ['package.json'],
            members: MEMBERS,
            spawner: recorder.spawner,
        });
        recorder.finish();

        expect(recorder.commands).toStrictEqual(['pnpm test']);
        const record = readGateRecord(gateDirectory(TICKET), 'test');
        expect(record.scope).toMatchObject({ kind: 'full' });
        expect(JSON.stringify(record.scope)).toContain('pnpm gate test');
    });

    // RISK-tool-gate-22: a ledger/docs-only delta spawns no suite, exits green and records why.
    it('spawns nothing and records the reason for a ledger-only delta', () => {
        const recorder = createRecorder();

        startGate('test', TICKET, path.join(gateDirectory(TICKET), 'unused.lock'), true, {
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

// The record path the start cases quote is the same spelling the gate log prints.
it('quotes the record path the gate writes', () => {
    expect(gateRecordPath('gate-scope-fixture', 'test')).toBe(
        'tmp/gate/gate-scope-fixture/test.exit.json'
    );
});
