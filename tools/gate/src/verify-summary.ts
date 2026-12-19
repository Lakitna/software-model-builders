/**
The one `verify summary` row: `verify.ts` prints it and `check-result` parses it, so the producer and
the parser cannot drift. A sibling module, like `gate-constants.ts`, because `verify.ts` executes at
import and the parser must be importable without running the gate.
*/

const FAILED = /FAILED \(exit (?<code>-?\d+)\)/u;
const ROW = /^\s{2}(?<name>\S+)\s{2,}(?<duration>\S+(?: \S+)?)\s{2,}(?<status>.*)$/u;

export interface SummaryRow {
    readonly name: string;
    readonly duration: string;
    readonly exit: number;
}

/**
`  <name padded to width>  <duration>  <ok | FAILED (exit N)>`; the duration arrives padded to the
summary's six-character column, so this owns only the row's separators and status wording.
*/
export const formatSummaryRow = (
    name: string,
    width: number,
    duration: string,
    exit: number
): string =>
    `  ${name.padEnd(width)}  ${duration}  ${exit === 0 ? 'ok' : `FAILED (exit ${String(exit)})`}`;

/**
Parse the rows below the `verify summary` heading `formatSummaryRow` writes. `undefined` when no
block is present (an absent log or a log that never reached the summary), so a caller names the gap
rather than inventing an empty task list; a present block with no parsable row returns `[]`.
*/
export const parseVerifySummary = (verifyLogText: string): SummaryRow[] | undefined => {
    const lines = verifyLogText.split(/\r?\n/u);
    const start = lines.findIndex((line) => line.trim() === 'verify summary');
    if (start === -1) {
        return undefined;
    }
    const rows: SummaryRow[] = [];
    const tail = lines.slice(start + 1);
    for (const line of tail) {
        if (line.trim() === '') {
            break;
        }
        const match = ROW.exec(line);
        if (match === null) {
            continue;
        }
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const status = match.groups?.status ?? '';
        const failed = FAILED.exec(status);
        let exit: number | undefined;
        if (failed !== null) {
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            exit = Number(failed.groups?.code);
        } else if (/\bok\b/u.test(status)) {
            exit = 0;
        }
        if (exit === undefined) {
            continue;
        }
        rows.push({
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            name: match.groups?.name ?? '',
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            duration: match.groups?.duration ?? '',
            exit,
        });
    }
    return rows;
};

/**
A task's exit code from the `verify summary` block `formatSummaryRow` writes: `0` for an `ok` row,
the code for a `FAILED (exit N)` row, `undefined` when no row or no log names it. Never a fabricated
exit.
*/
export const taskExitOf = (
    verifyLogText: string | undefined,
    taskName: string
): number | undefined => {
    if (verifyLogText === undefined) {
        return undefined;
    }
    const summary = parseVerifySummary(verifyLogText);
    if (summary === undefined) {
        return undefined;
    }
    const row = summary.find((entry) => entry.name === taskName);
    return row === undefined ? undefined : row.exit;
};
