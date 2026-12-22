/**
Agent and skill reference lint.

  pnpm verify:references [<root>] [--json]

Scans every file matching `.opencode/agents/<name>.md` and `.agents/skills/<name>/SKILL.md` under
`root` (default: the current directory) for a pointer that no longer resolves:

- `path:line` and `path:from-to` — the path must exist and the line must be inside it.
- `§ Heading` and `§ Parent › Child` — the heading path must exist in the target file. A bold
  lead-in paragraph or list item (`**Name.**`, `- **Name.**`) counts as a heading, because
  `agent_memory/` uses one where it does not give a section a `##`. A reference without a file
  qualifier resolves in its own file;
  `analyzer.md § Analysis › Write the spec` resolves in that file.
- `step N` and `steps N-M` — the target file must still carry numbered steps and N (and M) must be
  one of them. A file without numbered steps is not a step target, so a reference to it is left
  alone: the file changed shape rather than the pointer going stale.

Only the three known shapes are matched, and only lines outside a fenced block are read; this is a
pointer resolver, not a prose judge. Each finding is one `error:` line naming the scanned file, the
line, the target and the reason, and the run exits 1. `--json` emits one
`{ file, line, target, reason }` row per finding. It never writes.
*/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { referencesIn } from './references/parse';
import { resolveReference } from './references/resolve';
import type { Finding } from './references/resolve';

const AGENTS_DIRECTORY = path.join('.opencode', 'agents');
const SKILLS_DIRECTORY = path.join('.agents', 'skills');
const SKILL_FILE = 'SKILL.md';

const USAGE = `Usage:
  pnpm verify:references [<root>] [--json]

  <root>     Checkout to scan (default: the current directory)
  --json     Print machine-readable JSON instead of the default text
  -h, --help Show this message

Scans .opencode/agents/<name>.md and .agents/skills/<name>/SKILL.md for a step, § heading or
path:line pointer that no longer resolves. Read-only; exits 1 on a finding.`;

/**
Every agent definition and skill file below `root`, with forward slashes so the report reads the
same on every platform.
*/
export function scannedFiles(root: string): string[] {
    const files: string[] = [];
    const agentEntries = readFolder(path.join(root, AGENTS_DIRECTORY));
    for (const entry of agentEntries) {
        if (entry.isFile() && entry.name.endsWith('.md')) {
            files.push(toPosix(path.join(AGENTS_DIRECTORY, entry.name)));
        }
    }
    const skillEntries = readFolder(path.join(root, SKILLS_DIRECTORY));
    for (const entry of skillEntries) {
        if (!entry.isDirectory()) {
            continue;
        }
        const candidate = path.join(SKILLS_DIRECTORY, entry.name, SKILL_FILE);
        if (existsSync(path.join(root, candidate))) {
            files.push(toPosix(candidate));
        }
    }
    return files.toSorted(compareStrings);
}

/**
One finding per unresolved pointer, in file and line order. The scanned file is the document the
pointer is written in; the target is the file it names.
*/
export function lintReferences(root: string, files: readonly string[]): Finding[] {
    const findings: Finding[] = [];
    for (const file of files) {
        const text = readFileSync(path.join(root, file), 'utf8');
        for (const reference of referencesIn(text)) {
            const found = resolveReference(root, file, reference);
            if (found !== undefined) {
                findings.push(found);
            }
        }
    }
    return findings.toSorted(
        (a, b) =>
            compareStrings(a.file, b.file) ||
            a.line - b.line ||
            compareStrings(a.target, b.target) ||
            compareStrings(a.reason, b.reason)
    );
}

function readFolder(directory: string) {
    try {
        return readdirSync(directory, { withFileTypes: true });
    } catch {
        return [];
    }
}

export interface LintReport {
    readonly output: string;
    readonly stream: 'stdout' | 'stderr';
    readonly exitCode: number;
}

/**
The formatter both `main` and the unit suite use. Text findings go to stderr and exit 1; a clean
text scan prints the clean line; `--json` always prints the row array to stdout and exits 1 only
when it holds a finding.
*/
export function formatFindings(findings: readonly Finding[], isJson: boolean): LintReport {
    if (isJson) {
        return {
            output: JSON.stringify(findings, undefined, 2),
            stream: 'stdout',
            exitCode: findings.length > 0 ? 1 : 0,
        };
    }
    if (findings.length === 0) {
        return {
            output: 'Clean: every step, § heading and path:line pointer resolves.',
            stream: 'stdout',
            exitCode: 0,
        };
    }
    return {
        output: findings
            .map(
                (found) =>
                    `error: ${found.file}:${String(found.line)}: ${found.target}: ${found.reason}`
            )
            .join('\n'),
        stream: 'stderr',
        exitCode: 1,
    };
}

/**
The production runner behind `main`: scan the root, refuse an empty scan, then format the findings.
A root with no agent or skill file is the same failure `main` reports, so the suite exercises the
real empty-scan path and the real row shape.
*/
export function runLint(root: string, isJson: boolean): LintReport {
    const files = scannedFiles(root);
    return files.length === 0
        ? { output: `No agent or skill files under ${root}.`, stream: 'stderr', exitCode: 1 }
        : formatFindings(lintReferences(root, files), isJson);
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

function toPosix(file: string): string {
    return file.split(path.sep).join('/');
}

interface Options {
    readonly root: string;
    readonly isJson: boolean;
}

function parseArguments(arguments_: readonly string[]): Options | undefined {
    const options: { root: string; isJson: boolean } = { root: '.', isJson: false };

    for (const argument of arguments_) {
        if (argument === '--json') {
            options.isJson = true;
        } else if (argument === '--help' || argument === '-h') {
            console.log(USAGE);
            return undefined;
        } else if (argument.startsWith('-')) {
            reportFailure(`Unknown option "${argument}".\n\n${USAGE}`);
            return undefined;
        } else if (options.root === '.') {
            options.root = argument;
        } else {
            reportFailure(`Unexpected argument "${argument}".\n\n${USAGE}`);
            return undefined;
        }
    }

    return options;
}

function main(): void {
    const options = parseArguments(process.argv.slice(2));
    if (options === undefined) {
        return;
    }
    const result = runLint(path.resolve(options.root), options.isJson);
    if (result.stream === 'stderr') {
        console.error(result.output);
    } else {
        console.log(result.output);
    }
    if (result.exitCode !== 0) {
        process.exitCode = result.exitCode;
    }
}

function reportFailure(message: string): void {
    console.error(message);
    process.exitCode = 1;
}

// A module import must not run the gate; only the entry point does.
const entry = process.argv.at(1);
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
    main();
}
