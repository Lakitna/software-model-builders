/**
The one `verify summary` row: `verify.ts` prints it and `check-result` parses it, so the producer and
the parser cannot drift. A sibling module, like `gate-constants.ts`, because `verify.ts` executes at
import and the parser must be importable without running the gate.
*/

const FAILED = /FAILED \(exit (?<code>-?\d+)\)/u;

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
    const lines = verifyLogText.split(/\r?\n/u);
    const start = lines.findIndex((line) => line.trim() === 'verify summary');
    if (start === -1) {
        return undefined;
    }
    const rows = lines.slice(start + 1);
    for (const line of rows) {
        const row = line.trim();
        if (row === '') {
            break;
        }
        if (row.split(/\s+/u, 1)[0] !== taskName) {
            continue;
        }
        if (/\bok\b/u.test(row)) {
            return 0;
        }
        const failed = FAILED.exec(row);
        return failed === null ? undefined : Number(failed.groups?.code);
    }
    return undefined;
};
