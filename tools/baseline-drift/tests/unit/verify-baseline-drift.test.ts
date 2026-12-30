/**
`tools/baseline-drift/src/verify-baseline-drift.ts`: the `verify:baselines` gate fails when a
committed visual baseline moved, unless the run carries the one intentional-reseed signal,
`GATE_BASELINE_RESEED=1`.

The decision is pure, so these cases pin both branches without moving a real baseline: a moved path
reds on exit 1, and the same tree passes only under the exact flag value. RISK-tool-baseline-drift-01.
*/
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it, type TestContext } from 'vitest';

import {
    evaluateBaselineDrift,
    readLiveTickets,
    RESEED_VARIABLE,
    splitSiblingDrift,
} from '../../src/verify-baseline-drift';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const CLI = path.join(ROOT, 'tools', 'dist', 'verify-baseline-drift.js');

const gitAt = (root: string, arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: root, encoding: 'utf8' });

/**
Per-case temporary git repository with one committed baseline moved on disk and a board directory.
Follows `harness/workspace-state/tests/unit/tree-fixture.ts`: no line-ending rewriting, a per-case
`mkdtemp` under the OS temp directory and cleanup registered on the case.
*/
const createDriftFixture = async (
    context: TestContext,
    tickets: Readonly<Record<string, string>> = {}
): Promise<string> => {
    const root = await mkdtemp(path.join(tmpdir(), 'baseline-drift-'));
    context.onTestFinished(async () => {
        await rm(root, { recursive: true, force: true });
    });
    gitAt(root, ['init', '--quiet']);
    gitAt(root, ['config', 'core.autocrlf', 'false']);
    const baseline = path.join(root, SIBLING_PATH);
    await mkdir(path.dirname(baseline), { recursive: true });
    await writeFile(baseline, 'committed baseline\n');
    gitAt(root, ['add', SIBLING_PATH]);
    gitAt(root, [
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
    await writeFile(baseline, 'moved baseline\n');
    await mkdir(path.join(root, '.devtool', 'features'), { recursive: true });
    for (const [ticketFile, body] of Object.entries(tickets)) {
        const target = path.join(root, '.devtool', 'features', ticketFile);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, body);
    }
    return root;
};

const runBaselineDrift = (
    root: string,
    ticketId: string | undefined,
    reseeded = false
): SpawnSyncReturns<string> => {
    const environment: NodeJS.ProcessEnv = structuredClone(process.env);
    delete environment.GATE_TICKET;
    Reflect.deleteProperty(environment, RESEED_VARIABLE);
    if (ticketId !== undefined) {
        environment.GATE_TICKET = ticketId;
    }
    if (reseeded) {
        environment[RESEED_VARIABLE] = '1';
    }
    return spawnSync(process.execPath, [CLI], { cwd: root, encoding: 'utf8', env: environment });
};

const MOVED =
    ' M apps/test-pyramid/tests/e2e/__screenshots__/firefox/visual.spec.ts/style-classic-dark.png\n';
const SIBLING_PATH =
    'apps/shift-left-right/tests/e2e/__screenshots__/firefox/visual.spec.ts/preset-schematic-dark.png';
const SIBLING_LINE = ` M ${SIBLING_PATH}`;
const UNCLAIMED_LINE = MOVED.trimEnd();

const workClaim = (target: string): string => `## Work\n\n1. Edit \`${target}\`.\n`;
const changedClaim = (line: string): string =>
    `## Result\n\n### Changed\n\n\`\`\`text\n${line}\n\`\`\`\n`;

describe('evaluateBaselineDrift (RISK-tool-baseline-drift-01)', () => {
    it('passes when no baseline moved', () => {
        expect(evaluateBaselineDrift('', {})).toStrictEqual({
            exitCode: 0,
            moved: [],
            reseeded: false,
        });
    });

    it('reds when a baseline moved', () => {
        const result = evaluateBaselineDrift(MOVED, {});

        expect(result.exitCode).toBe(1);
        expect(result.moved).toEqual([MOVED.trimEnd()]);
    });

    it('passes a moved baseline under GATE_BASELINE_RESEED=1', () => {
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: '1' })).toStrictEqual({
            exitCode: 0,
            moved: [MOVED.trimEnd()],
            reseeded: true,
        });
    });

    it('does not treat another value as the reseed signal', () => {
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: '0' }).exitCode).toBe(1);
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: 'true' }).exitCode).toBe(1);
    });
});

describe('splitSiblingDrift', () => {
    it('treats a line another ticket claims in ## Work as sibling-owned', () => {
        const split = splitSiblingDrift(`${SIBLING_LINE}\n`, 'mine', [
            { id: 'sibling', body: workClaim(SIBLING_PATH) },
        ]);

        expect(split.ownStatus).toBe('');
        expect(split.siblingLines).toEqual([SIBLING_LINE]);
    });

    it('treats a line another ticket claims in ### Changed as sibling-owned', () => {
        const split = splitSiblingDrift(`${SIBLING_LINE}\n`, 'mine', [
            { id: 'sibling', body: changedClaim(SIBLING_LINE) },
        ]);

        expect(split.ownStatus).toBe('');
        expect(split.siblingLines).toEqual([SIBLING_LINE]);
    });

    it('keeps a line ticket-owned when another ticket only reads or describes it', () => {
        const body = `## Goal\n\nMoves \`${SIBLING_PATH}\`.\n\n## Read first\n\n- \`${SIBLING_PATH}\`\n`;
        const split = splitSiblingDrift(`${SIBLING_LINE}\n`, 'mine', [{ id: 'sibling', body }]);

        expect(split.ownStatus).toBe(SIBLING_LINE);
        expect(split.siblingLines).toEqual([]);
    });

    it('keeps a line ticket-owned when the gated ticket itself claims it', () => {
        const split = splitSiblingDrift(`${SIBLING_LINE}\n`, 'mine', [
            { id: 'mine', body: workClaim(SIBLING_PATH) },
        ]);

        expect(split.ownStatus).toBe(SIBLING_LINE);
        expect(split.siblingLines).toEqual([]);
    });

    it('keeps every line ticket-owned for an unset, empty or owner ticket id', () => {
        const tickets = [{ id: 'sibling', body: workClaim(SIBLING_PATH) }];

        for (const ticketId of [undefined, '', 'owner']) {
            const split = splitSiblingDrift(`${SIBLING_LINE}\n`, ticketId, tickets);

            expect(split.ownStatus).toBe(SIBLING_LINE);
            expect(split.siblingLines).toEqual([]);
        }
    });

    it('keeps every line ticket-owned when no ticket claims it', () => {
        const split = splitSiblingDrift(`${SIBLING_LINE}\n`, 'mine', []);

        expect(split.ownStatus).toBe(SIBLING_LINE);
        expect(split.siblingLines).toEqual([]);
    });

    it('still fails an unclaimed line in a mix without the reseed flag and passes with it', () => {
        const split = splitSiblingDrift(`${SIBLING_LINE}\n${UNCLAIMED_LINE}\n`, 'mine', [
            { id: 'sibling', body: workClaim(SIBLING_PATH) },
        ]);

        expect(split.ownStatus).toBe(UNCLAIMED_LINE);
        expect(split.siblingLines).toEqual([SIBLING_LINE]);
        expect(evaluateBaselineDrift(split.ownStatus, {}).exitCode).toBe(1);
        expect(evaluateBaselineDrift(split.ownStatus, { [RESEED_VARIABLE]: '1' }).exitCode).toBe(0);
    });
});

describe('readLiveTickets (RISK-tool-baseline-drift-04)', () => {
    it('reads only live top-level tickets, skipping done/ and archived/', async (context) => {
        const root = await mkdtemp(path.join(tmpdir(), 'baseline-drift-board-'));
        context.onTestFinished(async () => {
            await rm(root, { recursive: true, force: true });
        });
        const features = path.join(root, '.devtool', 'features');
        await mkdir(path.join(features, 'done'), { recursive: true });
        await mkdir(path.join(features, 'archived'), { recursive: true });
        const liveBody = workClaim(SIBLING_PATH);
        await writeFile(path.join(features, 'live.md'), liveBody);
        await writeFile(path.join(features, 'done', 'finished.md'), workClaim(SIBLING_PATH));
        await writeFile(path.join(features, 'archived', 'old.md'), workClaim(SIBLING_PATH));

        expect(readLiveTickets(root)).toStrictEqual([{ id: 'live', body: liveBody }]);
    });

    it('returns an empty list when the board directory is missing', async (context) => {
        const root = await mkdtemp(path.join(tmpdir(), 'baseline-drift-noboard-'));
        context.onTestFinished(async () => {
            await rm(root, { recursive: true, force: true });
        });

        expect(readLiveTickets(root)).toStrictEqual([]);
    });
});

describe('verify-baseline-drift entry wiring (RISK-tool-baseline-drift-04)', () => {
    it('exits 0 and logs the ignored note when a live sibling claims the path in ## Work', async (context) => {
        const root = await createDriftFixture(context, { 'sibling.md': workClaim(SIBLING_PATH) });
        const result = runBaselineDrift(root, 'mine');

        expect(result.status).toBe(0);
        expect(result.stdout).toContain(
            `${SIBLING_LINE} (claimed by another live ticket; ignored)`
        );
    });

    it('exits 0 and logs the ignored note when a live sibling claims the path in ### Changed', async (context) => {
        const root = await createDriftFixture(context, {
            'sibling.md': changedClaim(SIBLING_LINE),
        });
        const result = runBaselineDrift(root, 'mine');

        expect(result.status).toBe(0);
        expect(result.stdout).toContain(
            `${SIBLING_LINE} (claimed by another live ticket; ignored)`
        );
    });

    it('exits 1 for an unset, empty or owner ticket id although a sibling claims the path', async (context) => {
        for (const ticketId of [undefined, '', 'owner']) {
            const root = await createDriftFixture(context, {
                'sibling.md': workClaim(SIBLING_PATH),
            });
            const result = runBaselineDrift(root, ticketId);

            expect(result.status).toBe(1);
        }
    });

    it('does not let a done or archived ticket claim exclude the moved line', async (context) => {
        for (const location of ['done', 'archived']) {
            const root = await createDriftFixture(context, {
                [`${location}/old.md`]: workClaim(SIBLING_PATH),
            });
            const result = runBaselineDrift(root, 'mine');

            expect(result.status).toBe(1);
            expect(result.stdout).not.toContain('(claimed by another live ticket; ignored)');
        }
    });

    it('fails an unclaimed moved line without the reseed flag and passes with it', async (context) => {
        const root = await createDriftFixture(context);

        expect(runBaselineDrift(root, 'mine').status).toBe(1);
        expect(runBaselineDrift(root, 'mine', true).status).toBe(0);
    });
});
