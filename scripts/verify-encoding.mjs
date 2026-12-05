/**
Reject a changed file that a non-UTF-8 write corrupted.

The changed set is every tracked path that differs from `HEAD` plus every untracked, non-ignored
path — the same set a gate record's fingerprint sees — read as UTF-8. Two corruptions are named with
`path:line`: a U+FFFD replacement character, which is what an undecodable byte becomes, and the
three-character cp1252 mojibake of an em dash, which is what a UTF-8 em dash becomes when it is
round-tripped through cp1252. A clean tree prints nothing and exits 0.

Binary files are skipped: a PNG's compressed bytes are almost never valid UTF-8, so decoding one as
text would red every intentional baseline reseed. A file whose bytes contain a NUL is treated as
binary and left alone; the check exists for text writes (it has caught a corrupted `agent_memory/`
bullet before), not for images.

Usage: node scripts/verify-encoding.mjs
*/
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// The replacement character that an undecodable byte becomes under `utf8`, and the three characters
// a UTF-8 em dash (E2 80 94) decodes to when its bytes are read as cp1252.
const REPLACEMENT = '\u{FFFD}';
const MOJIBAKE_EM_DASH = '\u{E2}\u{20AC}\u{201D}';

/**
Find the first corrupted line in one file's decoded text, or `undefined` when it is clean.

Pure so `tests/workspace/verify-encoding.test.ts` can pin the two patterns without spawning git.
`filePath` is only used in the message, so the caller chooses whether it is absolute or repository
relative.
*/
export const scanEncoding = (filePath, text) => {
    for (const [index, line] of text.split('\n').entries()) {
        const lineNumber = String(index + 1);
        if (line.includes(REPLACEMENT)) {
            return `${filePath}:${lineNumber} contains U+FFFD (a non-UTF-8 write)`;
        }
        if (line.includes(MOJIBAKE_EM_DASH)) {
            return `${filePath}:${lineNumber} contains the cp1252 mojibake of an em dash`;
        }
    }
};

/**
Read the changed set the same way `treeFingerprint()` does: tracked edits against `HEAD` plus
untracked, non-ignored files. NUL-separated so a path git would quote is still the file on disk.
*/
export const changedFiles = () => {
    const tracked = execFileSync('git', ['diff', '--name-only', '-z', 'HEAD'], {
        encoding: 'utf8',
    });
    const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], {
        encoding: 'utf8',
    });
    return [...new Set([...tracked.split('\0'), ...untracked.split('\0')])].filter(
        (file) => file !== ''
    );
};

/**
A binary file has a NUL byte; decoding it as UTF-8 would invent replacement characters. Read bytes
once, keep the text check for text files.
*/
const isBinary = (bytes) => bytes.includes(0);

/**
Report the first corrupted changed file, or print nothing and leave exit 0 when the tree is clean.
A path in the changed set that no longer exists on disk (a deletion) has no bytes to scan and is
skipped.
*/
const main = () => {
    for (const file of changedFiles()) {
        let bytes;
        try {
            bytes = readFileSync(file);
        } catch (error) {
            if (error.code === 'ENOENT') {
                continue;
            }
            throw error;
        }
        if (isBinary(bytes)) {
            continue;
        }
        const problem = scanEncoding(file, bytes.toString('utf8'));
        if (problem !== undefined) {
            console.error(problem);
            process.exitCode = 1;
            return;
        }
    }
};

// A module import must not run the gate; only the entry point does.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    main();
}
