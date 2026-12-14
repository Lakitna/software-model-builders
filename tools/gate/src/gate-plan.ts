/**
Choose the command a gate run spawns and the scope its record carries.

`gate.ts` owns the lock, the record and the child stream; this module owns the one decision about
*what* to run. A `verify` run keeps its old command (`pnpm <gate>`), and a `--full` test run keeps
`pnpm test`. A default test run maps the changed set with `selectTestScope()` and spawns the
selection; an unmappable delta falls back to the full `pnpm test` (fail closed) and records why; a
delta only ledger/docs paths touch spawns no suite and records why. The spawner is a seam so a unit
case observes the command without starting a suite.
*/
import { spawn } from 'node:child_process';

import { selectTestScope, testCommand, type GateScope } from './change-scope';
import type { GateTreeReport } from './gate-record';
import { workspaceMembers, workspaceRootPackage, type WorkspaceMember } from './workspace-members';
import { changedFiles } from '@repo/workspace-state';

/**
The child surface `gate.ts` reads, so a unit case can drive a run without spawning.
*/
export interface GateChild {
    readonly stdout: NodeJS.ReadableStream;
    readonly stderr: NodeJS.ReadableStream;
    on(event: 'close', listener: (code: number) => void): void;
}

/**
A spawner seam: the real `spawn` by default, a recorder in a unit case.
*/
export type GateSpawner = (command: string, ticket: string) => GateChild;

/**
Test seams for a run: the changed set and member list, the root package name the member run excludes,
the spawner, and the committed head, tree report and gate root `startGate` needs for its baseline
pre-check. `planTestRun` ignores the last three.
*/
export interface StartGateSeams {
    readonly changes?: readonly string[];
    readonly members?: readonly WorkspaceMember[];
    readonly rootPackage?: string;
    readonly spawner?: GateSpawner;
    readonly head?: string;
    readonly report?: GateTreeReport;
    readonly gateRoot?: string;
}

export interface TestPlan {
    readonly command?: string;
    readonly scope?: GateScope;
    readonly fallback?: boolean;
}

/**
Choose the command a gate run spawns, and the scope its record carries.
*/
export const planTestRun = (
    gate: string,
    isFull: boolean,
    seams: StartGateSeams = {}
): TestPlan => {
    if (gate !== 'test') {
        return { command: `pnpm ${gate}` };
    }
    if (isFull) {
        return { command: 'pnpm test' };
    }
    const selection = selectTestScope(
        seams.changes ?? changedFiles(),
        seams.members ?? workspaceMembers()
    );
    if (selection.kind === 'unmappable') {
        return {
            command: 'pnpm test',
            fallback: true,
            scope: {
                kind: 'full',
                reason: `the changed scope could not be mapped (${selection.reason}), so the full test gate ran`,
            },
        };
    }
    return {
        command: testCommand(selection.scope, seams.rootPackage ?? workspaceRootPackage()),
        scope: selection.scope,
    };
};

/**
Spawn the planned command with the ticket in the environment, wrapping the child as `GateChild`.
*/
export const defaultSpawner: GateSpawner = (command, ticket) => {
    const child = spawn(command, {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GATE_TICKET: ticket },
    });
    return {
        stdout: child.stdout,
        stderr: child.stderr,
        on: (event, listener) => {
            child.on(event, (code) => {
                listener(code ?? 1);
            });
        },
    };
};
