/**
Run one gate and leave a durable record of what it proved.

Usage: node scripts/gate.mjs <verify|test>

A gate runs long enough that an agent's turn can end while it is still going, and an interrupted
terminal loses the exit code — so the record on disk, not the scrollback, is the evidence.
`tmp/<gate>.log` holds the full output; `tmp/<gate>.exit.json` holds
`{ gate, exit, startedAt, finishedAt, head, tree }`.

A missing record means the gate was never run. A record whose `tree` differs from the working tree
on disk proves nothing about the current code: re-run it.
*/
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const GATES = ['verify', 'test'];

const readGit = (arguments_) => {
    try {
        return execFileSync('git', arguments_, { encoding: 'utf8' }).trim();
    } catch {
        // Not a git checkout, or git is missing: an empty fingerprint is honest enough.
        return '';
    }
};

const formatDuration = (milliseconds) => {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`;
};

const runGate = (gate) => {
    const temporary = path.resolve('tmp');
    mkdirSync(temporary, { recursive: true });

    const log = createWriteStream(path.join(temporary, `${gate}.log`));
    const record = {
        gate,
        exit: undefined,
        startedAt: new Date().toISOString(),
        finishedAt: undefined,
        durationMs: undefined,
        duration: undefined,
        head: readGit(['rev-parse', 'HEAD']),
        // Identifies the working tree the run proved, so a later edit invalidates the record.
        tree: createHash('sha256')
            .update(readGit(['status', '--porcelain']))
            .digest('hex')
            .slice(0, 12),
    };

    const child = spawn(`pnpm ${gate}`, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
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
            path.join(temporary, `${gate}.exit.json`),
            `${JSON.stringify(record, undefined, 4)}\n`
        );
        console.log(
            `\nGATE ${gate} EXIT=${record.exit} tree=${record.tree} -> tmp/${gate}.exit.json`
        );
        process.exitCode = record.exit;
    });
};

const gate = process.argv.at(2);

if (GATES.includes(gate)) {
    runGate(gate);
} else {
    console.error(`usage: node scripts/gate.mjs <${GATES.join('|')}>`);
    process.exitCode = 2;
}
