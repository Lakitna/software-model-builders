/**
Run one gate and leave a durable record of what it proved.

Usage: node scripts/gate.mjs <verify|test> --ticket <board-ticket-id>

A gate runs long enough that an agent's turn can end while it is still going, and an interrupted
terminal loses the exit code — so the record on disk, not the scrollback, is the evidence.
`tmp/gate/<ticket>/<gate>.log` holds the full output; `tmp/gate/<ticket>/<gate>.exit.json` holds
`{ gate, ticket, exit, startedAt, finishedAt, head, tree }`.

The ticket id is required: the directory belongs to one ticket, so two agents running gates on the
same working tree cannot overwrite each other's evidence. `owner` is the one id for runs that belong
to no ticket (the owner's own `pnpm verify`); an agent always passes its ticket id.

A missing record means the gate was never run. A record whose `tree` differs from the working tree
on disk proves nothing about the current code: re-run it. A fingerprint that cannot be built (git
missing, or a `git diff`/`ls-files` that fails) refuses the run — no gate is spawned and no record is
written, because a degraded value would prove nothing either.
*/
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const GATES = ['verify', 'test'];
const TICKET = /^[a-z0-9][a-z0-9-]*$/u;

const readGit = (arguments_) => {
    try {
        return execFileSync('git', arguments_, { encoding: 'utf8' }).trim();
    } catch {
        // Not a git checkout, or git is missing: an empty `head` is honest enough. Never reuse this
        // swallowing reader for the fingerprint — a degraded `tree` would claim content it never saw.
        return '';
    }
};

/**
Read a git command's stdout exactly as written, byte-preserving and untrimmed: a path list must not be
read as git's *display* text (which quotes non-ASCII and control characters), and trailing whitespace
inside a diff is content. A failing call throws, so the gate refuses to run rather than record a
fingerprint that proves nothing: `main()` turns it into exit 2 and no gate is spawned.
*/
const readGitExact = (arguments_) => {
    try {
        return execFileSync('git', arguments_, { encoding: 'utf8' });
    } catch (error) {
        throw new Error(`cannot fingerprint the working tree: git ${arguments_.join(' ')} failed`, {
            cause: error,
        });
    }
};

const formatDuration = (milliseconds) => {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`;
};

/**
Fingerprint the working tree a run is about to prove.

`git status --porcelain` alone names paths and status letters, so it cannot see a content edit inside a
file that is already dirty. Four deterministic parts close that gap: the status text (the path set and
the staged/unstaged split), the unstaged tracked diff, the staged diff, and one `\0`-separated line per
untracked file holding its path and the sha256 of its bytes, sorted so the input is order-independent.
The untracked list is read NUL-separated (`-z`) and untrimmed, so a path git would quote or a name with
leading/trailing spaces is still the file on disk. `tmp/` is gitignored, so the gate's own scratch
never contributes.
*/
export const treeFingerprint = () => {
    const parts = [
        readGitExact(['status', '--porcelain']),
        readGitExact(['diff']),
        readGitExact(['diff', '--cached']),
    ];
    const untracked = readGitExact(['ls-files', '--others', '--exclude-standard', '-z'])
        .split('\0')
        .filter((file) => file !== '')
        .toSorted((left, right) => (left < right ? -1 : Number(left > right)));
    for (const file of untracked) {
        const content = readFileSync(file);
        parts.push(`${file}\0${createHash('sha256').update(content).digest('hex')}`);
    }
    return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 12);
};

const fail = (message) => {
    console.error(message);
    console.error(`usage: node scripts/gate.mjs <${GATES.join('|')}> --ticket <board-ticket-id>`);
    console.error(
        '       `owner` is for runs that belong to no ticket; an agent always passes its ticket id.'
    );
    process.exitCode = 2;
};

/**
Read `--ticket <id>` / `--ticket=<id>` from the arguments after the gate name, or explain why not.
*/
const parseTicket = (arguments_) => {
    const values = [];
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket') {
            const value = arguments_[index + 1];
            if (value === undefined || value.startsWith('--')) {
                return { error: 'error: --ticket needs a value' };
            }
            values.push(value);
            index += 1;
        } else if (argument.startsWith('--ticket=')) {
            values.push(argument.slice('--ticket='.length));
        } else {
            return { error: `error: unknown argument: ${argument}` };
        }
    }
    if (values.length === 0) {
        return { error: 'error: --ticket is required' };
    }
    if (values.length > 1) {
        return { error: 'error: --ticket may only be given once' };
    }
    const [ticket] = values;
    return TICKET.test(ticket)
        ? { ticket }
        : { error: `error: --ticket must be a path-safe ticket id, got "${ticket}"` };
};

const runGate = (gate, ticket) => {
    const record = {
        gate,
        ticket,
        exit: undefined,
        startedAt: new Date().toISOString(),
        finishedAt: undefined,
        durationMs: undefined,
        duration: undefined,
        head: readGit(['rev-parse', 'HEAD']),
        // Identifies the working tree the run proved: the paths and the content of every tracked
        // change (staged and unstaged) and of every untracked file the run saw.
        tree: treeFingerprint(),
    };

    // Nothing is written until the fingerprint exists: a failed git call must leave no directory, no
    // empty log and no record, because a degraded tree value would prove nothing.
    const directory = path.resolve('tmp', 'gate', ticket);
    mkdirSync(directory, { recursive: true });
    const log = createWriteStream(path.join(directory, `${gate}.log`));

    const child = spawn(`pnpm ${gate}`, {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GATE_TICKET: ticket },
    });
    const startedMs = Date.now();

    for (const stream of [child.stdout, child.stderr]) {
        stream.on('data', (chunk) => {
            process.stdout.write(chunk);
            log.write(chunk);
        });
    }

    child.on('close', (code = 1) => {
        const elapsedMs = Date.now() - startedMs;
        record.exit = code;
        record.finishedAt = new Date().toISOString();
        record.durationMs = elapsedMs;
        record.duration = formatDuration(elapsedMs);
        log.end();
        writeFileSync(
            path.join(directory, `${gate}.exit.json`),
            `${JSON.stringify(record, undefined, 4)}\n`
        );
        console.log(
            `\nGATE ${gate} EXIT=${record.exit} tree=${record.tree} -> tmp/gate/${ticket}/${gate}.exit.json`
        );
        process.exitCode = record.exit;
    });
};

const main = () => {
    const gate = process.argv.at(2);
    if (!GATES.includes(gate)) {
        fail(`error: unknown gate "${String(gate)}"`);
        return;
    }
    const { ticket, error } = parseTicket(process.argv.slice(3));
    if (error !== undefined) {
        fail(error);
        return;
    }
    try {
        runGate(gate, ticket);
    } catch (error_) {
        // A fingerprint that cannot be built must not become a record: no gate was spawned, and a
        // degraded value would prove nothing. A missing record is the honest state.
        console.error(`error: ${error_ instanceof Error ? error_.message : String(error_)}`);
        process.exitCode = 2;
    }
};

// `main()` parses arguments and spawns a gate, so a module import must not execute it; only the
// entry point (the probe imports `treeFingerprint`) runs a gate.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    main();
}
