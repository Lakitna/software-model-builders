/**
The I/O half of `check-result`: read the ticket, its gate records, the working-tree signals and the
two task logs, and assemble the context `analyseResult()` checks. Read-only: no gate, test, build or
write.
*/
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { GATES } from '../gate-constants';
import {
    gateDirectory,
    gateLogName,
    gateRecordPath,
    parallelLogDirectory,
    taskLogName,
} from '../gate-record';
import {
    changedFiles,
    fileMtime,
    treePathDrift,
    treeReport,
    untrackedDrift,
} from '@repo/workspace-state';
import { collectRequirements, collectRisks } from '../verify-risks';
import { taskExitOf } from '../verify-summary';
import { findFullTestBaseline } from '../test-baseline';
import { workspaceMembers } from '../workspace-members';
import type { WorkspaceMember } from '../workspace-members';
import type { CitationResolution, CheckContext, TaskLog } from './analyse';
import type { GateRecordEntry } from './parse';
import { extractCitations, linesOf, parseResult, trackedPathsOf } from './parse';

export const BOARD = ['.devtool/features', '.devtool/features/done', '.devtool/features/archived'];

/**
The tasks whose logs the Result quotes for the checks a gate cannot make. A task that printed is a
finding only when its `verify summary` row in `verify.log` exited non-zero; a passing task may print
(for example `verify:baselines` under `GATE_BASELINE_RESEED=1` listing the moved paths). Each file is
derived from the task name through `taskLogName`, the same mapping `verify.ts` writes with.
*/
export const LOG_TASKS: readonly string[] = ['verify:encoding', 'verify:baselines'];

export const findTicketFile = (root: string, ticketId: string): string | undefined => {
    for (const directory of BOARD) {
        const relative = `${directory}/${ticketId}.md`;
        try {
            readFileSync(path.resolve(root, relative), 'utf8');
            return relative;
        } catch {
            // Try the next board location.
        }
    }
};

const readOptional = (root: string, relative: string): string | undefined => {
    try {
        return readFileSync(path.resolve(root, relative), 'utf8');
    } catch {
        // Absence is no evidence; the caller treats the undefined return as a missing artefact.
    }
};

// A log reason names a repo source/doc path, so a dotted host with a port (`example.com:3000`) is not
// a match: require the `references/parse.ts` extension allowlist and boundary, with an optional
// directory path so a bare `file.ts:12` still reads.
const PATH_LINE =
    /(?<![\w./\\-])(?:[\w.-]+\/)*[\w.-]+\.(?:md|mjs|cjs|js|jsx|ts|tsx|json|jsonc|ya?ml|css|html|txt):\d+(?::\d+)?/u;

/**
A failing task's one-line reason. The first line that names a `path:line` wins, so a bare section
header (`Unused exports (1)`) above the real failure does not hide it; otherwise the first meaningful
line (the pre-existing rule) is the answer. A missing log is `found: false`, never a reason.
*/
export const logEntry = (
    root: string,
    ticketId: string,
    name: string,
    verifyLogText: string | undefined
): TaskLog => {
    const relative = path.join(parallelLogDirectory(ticketId, root), taskLogName(name));
    const text = readOptional(root, relative);
    if (text === undefined) {
        return { name, found: false, problem: undefined };
    }
    const exit = taskExitOf(verifyLogText, name);
    if (exit === 0) {
        return { name, found: true, problem: undefined };
    }
    const meaningful = linesOf(text)
        .map((line) => line.trim())
        .filter((line) => line !== '' && !line.startsWith('$ '));
    const first = meaningful.find((line) => PATH_LINE.test(line)) ?? meaningful.at(0);
    const problem = exit === undefined ? first : (first ?? `task exited ${String(exit)}`);
    return { name, found: true, problem };
};

const citationResolution = (
    root: string,
    citation: { path: string; line: number }
): CitationResolution => {
    const text = readOptional(root, citation.path);
    if (text === undefined) {
        return Object.assign(structuredClone(citation), { resolved: false });
    }
    return Object.assign(structuredClone(citation), {
        resolved: citation.line >= 1 && citation.line <= linesOf(text).length,
    });
};

const isRecordShape = (value: unknown): value is GateRecordEntry['record'] =>
    typeof value === 'object' && value !== null;

/**
Read the ticket, its gate records, the working-tree signals and the two task logs. Read-only: no
gate, test, build or write.
*/
export const collectResult = async ({
    root = process.cwd(),
    ticketId,
}: {
    readonly root?: string;
    readonly ticketId: string;
}): Promise<CheckContext & { readonly ticketFile?: string }> => {
    const ticketFile = findTicketFile(root, ticketId);
    const ticketBody =
        ticketFile === undefined ? '' : readFileSync(path.resolve(root, ticketFile), 'utf8');
    const records: GateRecordEntry[] = [];
    for (const gate of GATES) {
        const relative = gateRecordPath(ticketId, gate);
        const text = readOptional(root, relative);
        if (text !== undefined) {
            try {
                const record: unknown = JSON.parse(text);
                if (isRecordShape(record)) {
                    records.push({ gate, path: relative, record });
                }
            } catch {
                // A malformed record is absent evidence; the missing-record finding names it.
            }
        }
    }
    const tracked = trackedPathsOf(records);
    // One report for the whole collection: the coarse tree and the untracked map a record is compared
    // against come from the same read of the checkout.
    const report = treeReport(root);
    const drift = [
        ...new Set(
            records.flatMap(({ record }) => [
                ...treePathDrift(record.treePaths, root),
                ...untrackedDrift(record.untracked, report.untracked),
            ])
        ),
    ];
    const changed = changedFiles(root);
    const fileMtimes: Record<string, string | undefined> = {};
    const mtimeCandidates = new Set([...changed, ...tracked]);
    for (const file of mtimeCandidates) {
        fileMtimes[file] = fileMtime(file, root) ?? undefined;
    }
    const result = parseResult(ticketBody);
    const resultText = result.found ? (result.body ?? '') : '';
    const riskLedger = await collectRisks(root);
    const requirementLedger = await collectRequirements(root);
    const citations = new Map<string, { path: string; line: number }>();
    for (const citation of extractCitations(resultText)) {
        citations.set(`${citation.path}:${String(citation.line)}`, citation);
    }
    const verifyLog = readOptional(
        root,
        path.join(gateDirectory(ticketId, root), gateLogName('verify'))
    );
    // A scoped `test` record needs the workspace membership to recompute the selection and a full
    // record at the same `head` as its baseline. Read them only when a scoped record exists, so an
    // older or full record does not depend on the workspace files.
    const scopedTest = records.find(
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        ({ record }) => record.gate === 'test' && record.scope?.kind === 'changed'
    );
    let members: readonly WorkspaceMember[] | undefined;
    let baseline: GateRecordEntry | undefined;
    if (scopedTest !== undefined) {
        try {
            members = workspaceMembers(root);
        } catch {
            // An unreadable workspace cannot prove coverage; the check fails closed.
        }
        const found = findFullTestBaseline(
            path.dirname(gateDirectory(ticketId, root)),
            scopedTest.record
        );
        baseline =
            found === undefined
                ? undefined
                : {
                      gate: 'test',
                      path: gateRecordPath(found.ticket, 'test'),
                      record: found.record,
                  };
    }
    return {
        ticketId,
        ticketFile,
        ticketBody,
        records,
        baseline,
        members,
        drift,
        changed,
        actualTree: report.tree,
        fileMtimes,
        declarations: {
            risks: new Set(riskLedger.declared.keys()),
            requirements: new Set(requirementLedger.declared.keys()),
        },
        citationResolutions: citations
            .values()
            .map((citation) => citationResolution(root, citation))
            .toArray(),
        logs: LOG_TASKS.map((name) => logEntry(root, ticketId, name, verifyLog)),
    };
};
