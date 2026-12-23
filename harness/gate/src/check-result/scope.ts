/**
The closure check for a scoped `test` record.

A scoped record is a ticket's `test` evidence only when it can convince the reviewer that the
selection it ran covers the delta. The record stores the `scope` it applied; the predicate
(`selectTestScope`) recomputes the selection the current delta needs, and a full `test` record at the
same `head` proves the unchanged remainder. Fail closed: no baseline for a selection that spawned a
member or root suite, an unmappable current delta, or work and changed paths outside the recorded
scope are Blocking and tell the reader to re-run `pnpm gate test` for the ticket, which runs the full
suite itself. A no-suite changed scope (`members: []`, `suites: []`) spawned nothing and needs no
baseline when every whole-tree changed path is in `scope.changed`; one with an unlisted changed path
still requires the same-head full baseline covering the tree outside `scope.changed`. The current
delta always recomputes: one that now selects suite work or cannot be mapped still blocks.

Pure: the caller supplies the records, the changed set, the workspace members and the baseline; this
module reads nothing and writes nothing.
*/
import { isChangedScope, isFullScope, selectTestScope } from '../change-scope';
import { isFullTestBaseline } from '../test-baseline';
import type { CheckContext, Finding } from './analyse';
import { normalizePath } from './parse';

const RERUN_FULL = 're-run `pnpm gate test` for this ticket, which runs the full suite itself';

const finding = (code: string, message: string): Finding => ({
    severity: 'blocking',
    code,
    message,
});

/**
Whether a scoped record needs a covering full baseline: any selection that ran suites, or a
no-suite selection whose whole-tree changed set includes a path outside `recordedChanged`.
*/
const baselineRequired = (
    context: CheckContext,
    recordedChanged: ReadonlySet<string>,
    ranSuites: boolean
): boolean =>
    ranSuites || context.changed.some((road) => !recordedChanged.has(normalizePath(road)));

/**
Every finding the scoped `test` record raises. A record with no `scope`, or `kind: "full"`, reads as
full and raises none; a present-but-malformed scope fails closed; a scoped record is checked against
the delta, and its full baseline is required when its selection ran a member or root suite, or when
a no-suite selection has a whole-tree changed path outside `scope.changed`.
*/
export const scopeFindings = (context: CheckContext): Finding[] => {
    const scopedEntry = (context.records ?? []).find(({ record }) => record.gate === 'test');
    if (scopedEntry === undefined) {
        return [];
    }
    const { scope } = scopedEntry.record;
    if (isFullScope(scope)) {
        return [];
    }
    if (!isChangedScope(scope)) {
        return [
            finding(
                'scope-malformed',
                `the \`test\` record's \`scope\` is malformed, so it cannot be shown to cover the delta; ${RERUN_FULL}`
            ),
        ];
    }
    const ranSuites = scope.members.length > 0 || scope.suites.length > 0;
    if (context.members === undefined) {
        return [
            finding(
                'scope-unmappable',
                `the workspace membership could not be read, so the scoped test record cannot be shown to cover the delta; ${RERUN_FULL}`
            ),
        ];
    }
    const selection = selectTestScope(context.scopeChanged ?? context.changed, context.members);
    if (selection.kind === 'unmappable') {
        return [
            finding(
                'scope-unmappable',
                `the current delta cannot be mapped by the selection predicate (${selection.reason}); ${RERUN_FULL}`
            ),
        ];
    }
    const { scope: current } = selection;
    const recordedMembers = new Set(scope.members.map((member) => member.directory));
    const recordedSuites = new Set(scope.suites);
    const recordedChanged = new Set(scope.changed);
    const missingMembers = current.members
        .filter((member) => !recordedMembers.has(member.directory))
        .map((member) => member.directory);
    const missingSuites = current.suites.filter((suite) => !recordedSuites.has(suite));
    // A changed path under a selected member is work the scoped run had to prove; a path outside
    // every selected member is a no-test path (docs, ledger, config) the run need not cover.
    const selectedDirectories = current.members.map((member) => member.directory);
    const outsidePaths = current.changed.filter(
        (road) =>
            !recordedChanged.has(road) &&
            selectedDirectories.some(
                (directory) => road === directory || road.startsWith(`${directory}/`)
            )
    );
    if (missingMembers.length > 0 || missingSuites.length > 0 || outsidePaths.length > 0) {
        const parts: string[] = [];
        if (missingMembers.length > 0) {
            parts.push(`members ${missingMembers.join(', ')}`);
        }
        if (missingSuites.length > 0) {
            parts.push(`root suites ${missingSuites.join(', ')}`);
        }
        if (outsidePaths.length > 0) {
            parts.push(`changed paths ${outsidePaths.join(', ')}`);
        }
        return [
            finding(
                'scope-under-selects',
                `the scoped test record does not cover the current delta (${parts.join('; ')}); ${RERUN_FULL}`
            ),
        ];
    }
    const baselineRecord = context.baseline === undefined ? undefined : context.baseline.record;
    if (
        baselineRequired(context, recordedChanged, ranSuites) &&
        !isFullTestBaseline(baselineRecord, scopedEntry.record)
    ) {
        return [
            finding(
                'scope-no-baseline',
                `the scoped test record descends from head "${scopedEntry.record.head ?? ''}" with no green full \`test\` record for that head; ${RERUN_FULL}`
            ),
        ];
    }
    return [];
};
