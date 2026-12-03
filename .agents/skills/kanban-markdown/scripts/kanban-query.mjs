#!/usr/bin/env node
/**
Board queries for the kanban-markdown skill.

  node kanban-query.mjs [<dir>] [--stage <stage>] [--label <label>] [--json] [--limit <n>]
                        [--audit] [--include-archive]

Prints the tickets matching `--stage` (default every stage; repeat the flag for
several) and `--label` (repeat for several, any-of; default no filter), sorted by
column `order`. So `--stage todo --limit 1` is the next ticket to implement, and
`--stage to-analyze` is the analysis queue. Two checks print `warning:` lines to
stderr, leaving stdout (including `--json`) and the exit code unchanged: one per
`id` that two files on disk share, and one per file whose name is not
`<id>.md` when it is that id's only file (`<id>-1.md` with no base).

`--audit` is the backstop for a close the writer could not block (the
owner's extension, a hand edit): it names every ticket in `done/` or
`owner-review` whose body has no review section — a `## Dev lead review`
heading, or `## Wontfix` for `done` — and every closing ticket whose body
cites a `tmp/gate/<id>/<gate>.exit.json` record that names another ticket,
exited non-zero without the body discussing it, or carries a `treePaths` map
with a tracked path whose content no longer matches its stored digest — plus,
for an `owner-review` ticket only, an absent own record. A `done/` ticket's own
record may be pruned, so its absence is history, not a finding; `foreign ticket`
applies to every closing ticket. Only a concrete citation of the ticket's own
record is checked (`tmp/gate/…/…` and probe directories are prose) and a purely
elided mention prints a `note:` line. The path comparison is the audit's rule
at `agent_memory/build.md` ("A gate record is per ticket"); this header names it
rather than restating it.
Each finding is one `error:` line to stderr and exit 1. It skips `archived/`
unless `--include-archive` is passed, because the archive is history and would
drown the live board. This is a preflight check, not part of `pnpm verify`: the
board is local state. It prints its own report, so it does not combine with
`--stage`, `--label`, `--limit` or `--json`.

Reads only the top-level frontmatter lines it needs plus the first `# Title`
heading. No dependencies, so it runs anywhere Node runs.
*/
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { CLOSING_STATUSES, closingRefusal } from './board-rules.mjs';

const DEFAULT_FEATURES_DIR = '.devtool/features';

const STAGES = [
    'backlog',
    'questions',
    'to-analyze',
    'todo',
    'in-progress',
    'review',
    'owner-review',
    'done',
];
const QUOTES = new Set(['"', "'"]);
// YAML `key:` with nothing after it parses to no value at all. A symbol keeps "absent" distinct
// from every string a ticket could legitimately contain, and the key is dropped rather than stored.
const NO_VALUE = Symbol('no-value');
const FRONTMATTER_BLOCK = /^---\r?\n(?<body>[\s\S]*?)\r?\n---/u;
const HEADING = /^#\s+(?<title>.+)$/mu;
// A concrete gate-record citation names one directory and one `.exit.json` file with no elision or
// placeholder: `tmp/gate/…/verify.exit.json`, `tmp/gate/<id>/…` and `tmp/gate/{id}/…` are prose.
const RECORD_CITATION = /tmp\/gate\/(?<directory>[^\s/]+)\/(?<gate>[^\s/]+\.exit\.json)/gu;
const NON_CONCRETE = /[…<>{}*$]|\.\.\./u;

const USAGE = `Usage:
  node kanban-query.mjs [<dir>] [--stage <stage>] [--label <label>] [--json] [--limit <n>]
                        [--audit] [--include-archive]

  <dir>          Features directory (default: $KANBAN_FEATURES_DIR or ${DEFAULT_FEATURES_DIR})
  --stage <s>    Status to match: ${STAGES.join(' | ')}. Repeat for several. Default: every stage
  --label <l>    Label to match. Repeat for several, any-of. Default: no label filter
  --limit <n>    Print at most n tickets, from the top of the column
  --audit        Fail when a closed ticket has no review section, or cites a
                 gate record that is foreign, undiscussed, missing for an
                 owner-review ticket, or no longer matches the checkout (see
                 agent_memory/build.md, "A gate record is per ticket")
  --include-archive  With --audit, also read tickets under archived/
  --json         Print machine-readable JSON instead of the default text
  -h, --help     Show this message

Examples:
  node kanban-query.mjs --stage to-analyze        # the analysis queue
  node kanban-query.mjs --stage todo --limit 1    # the next ticket to implement
  node kanban-query.mjs --stage review --stage owner-review --json
  node kanban-query.mjs --audit                   # closed without a review, or a bad cited record`;

main();

function main() {
    const options = parseArguments(process.argv.slice(2));
    const isAnyStage = options.stages.length === 0;
    const featuresDirectory = path.resolve(
        options.directory ?? process.env.KANBAN_FEATURES_DIR ?? DEFAULT_FEATURES_DIR
    );

    const tickets = readTickets(featuresDirectory);
    warnDuplicateIds(tickets);
    warnMisnamedTickets(tickets);

    if (options.isAudit) {
        auditClosedTickets(tickets, options);
        return;
    }

    const matches = tickets
        .filter((ticket) => isAnyStage || options.stages.includes(ticket.status))
        .filter((ticket) => matchesLabels(ticket, options.labels))
        .toSorted(compareTickets);
    const shown = matches.slice(0, options.limit);

    if (options.isJson) {
        printJson(shown.map((ticket) => withoutBody(ticket)));
        return;
    }

    const filter = describeFilter(options.stages, options.labels, isAnyStage);
    if (shown.length === 0) {
        console.log(`No ticket matches ${filter}.`);
        return;
    }

    const count =
        shown.length === matches.length
            ? `${matches.length} ticket(s)`
            : `${shown.length} of ${matches.length} ticket(s)`;
    console.log(`${filter} - ${count}:`);
    for (const [index, ticket] of shown.entries()) {
        printTicket(ticket, index + 1);
    }
}

function parseArguments(arguments_) {
    const options = {
        directory: undefined,
        stages: [],
        labels: [],
        limit: Infinity,
        isJson: false,
        isAudit: false,
        includeArchive: false,
    };

    for (let index = 0; index < arguments_.length; index += 1) {
        index = applyArgument(arguments_, index, options);
    }

    for (const stage of options.stages) {
        if (!STAGES.includes(stage)) {
            fail(`Unknown stage "${stage}". Use ${STAGES.join(', ')}.`);
        }
    }

    if (options.isAudit) {
        assertAuditOnly(arguments_);
    }

    return options;
}

/**
`--audit` prints its own report over both closing columns, so a filter or an output format would be
silently ignored. Refuse the combination instead of pretending to honour it.
*/
function assertAuditOnly(arguments_) {
    const conflicts = ['--stage', '--label', '--limit', '--json'].filter((flag) =>
        arguments_.includes(flag)
    );
    if (conflicts.length > 0) {
        fail(`--audit does not combine with ${conflicts.join(', ')}.\n\n${USAGE}`);
    }
}

/**
Reads one argument into `options` and reports the index of the last argument consumed.
*/
function applyArgument(arguments_, index, options) {
    const argument = arguments_[index];

    switch (argument) {
        case '--json': {
            options.isJson = true;
            return index;
        }
        case '--audit': {
            options.isAudit = true;
            return index;
        }
        case '--include-archive': {
            options.includeArchive = true;
            return index;
        }
        case '--stage': {
            return consumeValue(arguments_, index, options.stages);
        }
        case '--label': {
            return consumeValue(arguments_, index, options.labels);
        }
        case '--limit': {
            options.limit = parseLimit(takeValue(arguments_, index + 1, argument));
            return index + 1;
        }
        case '--help':
        case '-h': {
            showUsage();
            return index;
        }
        default: {
            assignDirectory(argument, options);
            return index;
        }
    }
}

/**
Pushes the flag's value onto `list`, lowercased so stages and labels compare case-insensitively.
*/
function consumeValue(arguments_, index, list) {
    list.push(takeValue(arguments_, index + 1, arguments_[index]).toLowerCase());
    return index + 1;
}

/**
Refuse anything that is neither a flag with a value nor the single directory argument.
*/
function assignDirectory(argument, options) {
    if (argument.startsWith('-')) {
        fail(`Unknown option "${argument}".\n\n${USAGE}`);
    }
    if (options.directory !== undefined) {
        fail(`Unexpected argument "${argument}".\n\n${USAGE}`);
    }
    options.directory = argument;
}

function showUsage() {
    console.log(USAGE);
    process.exit(0);
}

function takeValue(arguments_, index, option) {
    const value = arguments_[index];
    if (value === undefined || value === '') {
        fail(`${option} needs a value.\n\n${USAGE}`);
    }
    return value;
}

function parseLimit(value) {
    const limit = Number(value);
    if (!Number.isSafeInteger(limit) || limit < 1) {
        fail(`--limit needs a positive integer, got "${value}".`);
    }
    return limit;
}

/**
Any-of: a ticket matches when it carries at least one of the requested labels.
*/
function matchesLabels(ticket, wanted) {
    return (
        wanted.length === 0 || ticket.labels.some((label) => wanted.includes(label.toLowerCase()))
    );
}

function describeFilter(stages, labels, isAnyStage) {
    const stage = isAnyStage ? 'any stage' : stages.join(' or ');
    return labels.length === 0 ? stage : `${stage} + ${describeLabels(labels)}`;
}

function describeLabels(labels) {
    const [first] = labels;
    return labels.length > 1 ? `(${labels.join(' or ')})` : first;
}

/**
Every `.md` under the features directory, including `done/` and other subfolders.
*/
function readFeatureFiles(directory) {
    const files = [];
    const entries = readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...readFeatureFiles(entryPath));
        } else if (entry.name.endsWith('.md')) {
            files.push(entryPath);
        }
    }
    return files;
}

function readTickets(directory) {
    const tickets = [];
    const files = tryReadDirectory(directory);
    for (const file of files) {
        const ticket = loadTicket(file);
        if (ticket !== undefined) {
            tickets.push(ticket);
        }
    }
    return tickets;
}

/**
The board is one file per id. When two files carry the same `id`, print one `warning:` line per id to
stderr, leaving stdout (including `--json`) and the exit code untouched. Reported after the read so
every query surfaces it without changing what it returns, and nothing is ever deleted.
*/
function warnDuplicateIds(tickets) {
    const pathsById = new Map();
    for (const ticket of tickets) {
        if (typeof ticket.id !== 'string' || ticket.id === '') {
            continue;
        }
        const paths = pathsById.get(ticket.id) ?? [];
        paths.push(ticket.path);
        pathsById.set(ticket.id, paths);
    }

    for (const [id, paths] of pathsById) {
        if (paths.length > 1) {
            console.error(`warning: ${id} is on disk twice: ${paths.join(', ')}`);
        }
    }
}

/**
A file is named after the id it carries. When it is that id's only file, a name that differs from
the id is a stray nothing renames and `warnDuplicateIds()` cannot see; print one `warning:` line per
such file to stderr, leaving stdout (including `--json`) and the exit code untouched. An id with
several files is left to `warnDuplicateIds()` so a numbered sibling keeps one warning, not two. The
comparison is stem against `id`, never a `-<n>.md` pattern: a canonical id may end in a 10-hex hash
or a legacy date.
*/
function warnMisnamedTickets(tickets) {
    const countById = new Map();
    for (const ticket of tickets) {
        if (typeof ticket.id !== 'string' || ticket.id === '') {
            continue;
        }
        countById.set(ticket.id, (countById.get(ticket.id) ?? 0) + 1);
    }

    for (const ticket of tickets) {
        if (countById.get(ticket.id) !== 1) {
            continue;
        }
        const stem = path.basename(ticket.path, '.md');
        if (stem !== ticket.id) {
            console.error(
                `warning: ${ticket.path} is named ${stem}.md but carries id ${ticket.id}`
            );
        }
    }
}

/**
The features directory is the one thing this cannot recover from: without it there is no board.
*/
function tryReadDirectory(directory) {
    try {
        return readFeatureFiles(directory);
    } catch (error) {
        fail(`Cannot read features directory ${directory}\n${error.message}`);
    }
}

function loadTicket(file) {
    const text = readFileSync(file, 'utf8');
    const frontmatter = parseFrontmatter(text);
    if (frontmatter === undefined) {
        return;
    }

    return {
        id: frontmatter.id,
        status: frontmatter.status,
        priority: frontmatter.priority,
        labels: frontmatter.labels ?? [],
        order: frontmatter.order,
        modified: frontmatter.modified,
        title: firstHeading(text) ?? frontmatter.id,
        body: text.slice(FRONTMATTER_BLOCK.exec(text)?.[0].length ?? 0),
        path: toPosix(displayPath(file)),
        folder: path.basename(path.dirname(file)),
    };
}

/**
Path relative to the working directory, or absolute when the file sits outside it.
*/
function displayPath(file) {
    const relativePath = path.relative(process.cwd(), file);
    return relativePath.startsWith('..') ? file : relativePath;
}

/**
Top-level `key: value` lines only; nested or indented YAML is ignored.
*/
function parseFrontmatter(text) {
    const body = FRONTMATTER_BLOCK.exec(text)?.groups?.body;
    if (body === undefined) {
        return;
    }

    const fields = {};
    for (const line of body.split(/\r?\n/u)) {
        if (line.trim() === '' || /^\s/u.test(line)) {
            continue;
        }
        const colon = line.indexOf(':');
        if (colon <= 0) {
            continue;
        }
        const key = line.slice(0, colon).trim();
        const value = parseValue(line.slice(colon + 1).trim());
        if (value !== NO_VALUE) {
            fields[key] = value;
        }
    }
    return fields;
}

/**
YAML `key:` with nothing after it has no value; `NO_VALUE` is that case, and the key is dropped.
*/
function parseValue(raw) {
    const hasNoValue = raw === '' || ['null', '~'].includes(raw);
    return hasNoValue ? NO_VALUE : parseScalar(raw);
}

function parseScalar(raw) {
    return raw.startsWith('[') && raw.endsWith(']')
        ? parseInlineList(raw.slice(1, -1))
        : unquote(raw);
}

function parseInlineList(inner) {
    const trimmed = inner.trim();
    return trimmed === ''
        ? []
        : trimmed
              .split(',')
              .map((item) => unquote(item.trim()))
              .filter((item) => item !== '' && item !== NO_VALUE);
}

/**
Strips one layer of matching single or double quotes.
*/
function unquote(value) {
    const [first] = value;
    const last = value.at(-1);
    const isQuoted = QUOTES.has(first) && first === last;
    return isQuoted ? value.slice(1, -1) : value;
}

function firstHeading(text) {
    return HEADING.exec(text)?.groups?.title?.trim();
}

/**
Column order first (backlog to done), then `order` within the column, ties broken by id.
*/
function compareTickets(a, b) {
    const stage = stageRank(a.status) - stageRank(b.status);
    if (stage !== 0) {
        return stage;
    }
    const order = compareOrder(a.order, b.order);
    return order === 0 ? compareStrings(a.id ?? '', b.id ?? '') : order;
}

/**
Unknown or missing statuses sort after every real column.
*/
function stageRank(status) {
    const index = STAGES.indexOf(status);
    return index === -1 ? STAGES.length : index;
}

function compareOrder(a, b) {
    if (a === b) {
        return 0;
    }
    if (a === undefined || b === undefined) {
        // A ticket without an `order` sorts last in its column.
        return a === undefined ? 1 : -1;
    }
    return /^\d+$/u.test(a) && /^\d+$/u.test(b) ? Number(a) - Number(b) : compareStrings(a, b);
}

function compareStrings(a, b) {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

function printTicket(ticket, index) {
    const priority = ticket.priority === undefined ? '' : `priority: ${ticket.priority}, `;
    const labels = ticket.labels.length === 0 ? '(none)' : ticket.labels.join(', ');
    console.log(`${index}. ${ticket.id ?? ticket.path}  (${priority}order: ${ticket.order})`);
    console.log(`   title: ${ticket.title ?? '(none)'}`);
    console.log(`   labels: ${labels}`);
    console.log(`   path: ${ticket.path}`);
    console.log('');
}

/**
The backstop for a close the writer never saw: the owner's extension writes the frontmatter directly,
and a hand edit can do anything. Every ticket in a closing column is checked, whether or not it
carries work — an empty close is exactly the miss the writer would have refused. A ticket with no
section naming who checked it is reported on stderr and fails the command; the orchestrator runs this
at preflight. `archived/` is history, not a live column, so it is skipped unless asked for.
*/
function auditClosedTickets(tickets, options) {
    const considered = tickets.filter(
        (ticket) => options.includeArchive || ticket.folder !== 'archived'
    );
    const boardIds = new Set(considered.map((ticket) => ticket.id));
    const refusals = [];
    const notes = [];

    for (const ticket of considered) {
        if (!CLOSING_STATUSES.includes(ticket.status)) {
            continue;
        }
        pushClosingRefusal(refusals, ticket);
        const citation = recordCitationRefusals(ticket, boardIds);
        refusals.push(...citation.refusals);
        if (citation.note !== undefined) {
            notes.push(citation.note);
        }
    }

    for (const note of notes) {
        console.error(`note: ${note}`);
    }
    for (const refusal of refusals) {
        console.error(`error: ${refusal}`);
    }
    if (refusals.length > 0) {
        process.exit(1);
    }
    console.log(
        'Clean: no closed ticket lacks a review section, and every cited gate record is present when its ticket is owner-review, names the ticket, discusses any non-zero exit and still matches the checkout.'
    );
}

function pushClosingRefusal(refusals, ticket) {
    const refusal = closingRefusal({
        id: ticket.id,
        status: ticket.status,
        body: ticket.body ?? '',
    });
    if (refusal !== undefined) {
        refusals.push(refusal);
    }
}

/**
The gate-record half of the audit: a closing ticket's body must cite its own record, and that record
must name the ticket and — when non-zero — be discussed; the record must also exist when the ticket
is `owner-review`, where admission happens, while a `done/` ticket's pruned record is history. A
citation of another board id is `foreign ticket` for any closing ticket; a directory that is not a
board id (`owner`, a probe) is prose and ignored. A ticket that mentions `tmp/gate` only in elided
form gets a `note:` so the skip is visible.
*/
function recordCitationRefusals(ticket, boardIds) {
    const citations = concreteCitations(ticket.body ?? '');
    if (citations.length === 0) {
        const isMentioned = (ticket.body ?? '').includes('tmp/gate');
        return {
            refusals: [],
            note: isMentioned
                ? `${ticket.id}: mentions tmp/gate only in elided form; no concrete record to check.`
                : undefined,
        };
    }
    return {
        refusals: citations.flatMap((citation) => citationRefusals(ticket, citation, boardIds)),
        note: undefined,
    };
}

function concreteCitations(body) {
    const citations = new Set();
    for (const match of body.matchAll(RECORD_CITATION)) {
        if (!NON_CONCRETE.test(match[0])) {
            citations.add(match[0]);
        }
    }
    return [...citations];
}

function citationRefusals(ticket, citation, boardIds) {
    const directory = /^tmp\/gate\/(?<directory>[^/]+)\//u.exec(citation)?.groups?.directory;
    if (directory !== ticket.id) {
        return directory !== undefined && boardIds.has(directory)
            ? [
                  `${ticket.id}: cited gate record ${citation} belongs to ticket ${directory} (foreign ticket).`,
              ]
            : [];
    }

    const reading = readRecord(citation);
    if (!reading.found) {
        // The owner prunes a `done/` ticket's gate directory; a missing record is history there, not
        // a board defect. Admission happens in `owner-review`, so only that column needs the record.
        return ticket.status === 'owner-review'
            ? [`${ticket.id}: cited gate record ${citation} is missing.`]
            : [];
    }
    const { record } = reading;
    if (record.ticket !== ticket.id) {
        return [
            `${ticket.id}: cited gate record ${citation} names ticket ${record.ticket} (foreign ticket).`,
        ];
    }
    if (record.exit !== 0 && !isExitDiscussed(ticket.body ?? '', record.exit)) {
        return [
            `${ticket.id}: cited gate record ${citation} exited ${record.exit} (exit ${record.exit} not discussed).`,
        ];
    }
    const [firstDrifted, ...otherDrifted] = treeDrift(record);
    return firstDrifted === undefined
        ? []
        : [
              `${ticket.id}: cited gate record ${citation} no longer matches the checkout at ${firstDrifted}${
                  otherDrifted.length === 0 ? '' : ` (and ${String(otherDrifted.length)} more)`
              } — re-run the gate.`,
          ];
}

/**
The paths a cited record no longer matches, or `[]`.

Only `record.treePaths` is read, never the coarse `tree`: that hash includes the untracked list, so
the root `icons/` directory a live outside process writes would redden every record for a reason
unrelated to the code. `treePaths` is a map of tracked path to content digest (or `null` for a
tracked path absent at gate time); a record without the map (everything written before it) is
treated as having no paths and is not a finding. Any other shape is likewise absent. Each path is
re-hashed from `process.cwd()`, and a path whose digest differs from the stored value — including a
file now missing or unreadable where a digest was stored — is reported.
*/
function treeDrift(record) {
    const stored = record.treePaths;
    if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) {
        return [];
    }
    const entries = Object.entries(stored);
    const hasInvalidDigest = entries.some(
        ([, digest]) => typeof digest !== 'string' && digest !== null
    );
    return hasInvalidDigest
        ? []
        : entries.filter(([file, digest]) => fileDigest(file) !== digest).map(([file]) => file);
}

function fileDigest(file) {
    try {
        return createHash('sha256')
            .update(readFileSync(path.resolve(file)))
            .digest('hex')
            .slice(0, 12);
    } catch {
        // Absent or unreadable reads as `null`, the state a record stores for the same absence.
        // eslint-disable-next-line unicorn/no-null -- compared against the record's JSON null.
        return null;
    }
}

/**
`found: false` covers a missing file and a malformed record alike: both are a citation the audit
cannot verify, which is the `missing` finding — reported only for an `owner-review` ticket, whose own
record must exist before admission.
*/
function readRecord(citation) {
    try {
        const record = JSON.parse(readFileSync(path.resolve(citation), 'utf8'));
        if (
            record !== null &&
            typeof record === 'object' &&
            !Array.isArray(record) &&
            typeof record.ticket === 'string' &&
            typeof record.exit === 'number'
        ) {
            return { found: true, record };
        }
    } catch {
        // A malformed record is a record the audit cannot verify.
    }
    return { found: false };
}

/**
"Discussed" is deliberately blunt: `exit: <n>` or `exit <n>` anywhere in the body. Anything smarter
is a heuristic.
*/
function isExitDiscussed(body, exit) {
    return new RegExp(String.raw`exit:?\s+${exit}\b`, 'u').test(body);
}

/**
`body` and `folder` are read for `--audit` only; neither is part of the JSON shape callers already
parse.
*/
function withoutBody(ticket) {
    const copy = { ...ticket };
    delete copy.body;
    delete copy.folder;
    return copy;
}

function printJson(value) {
    console.log(JSON.stringify(value, (key, item) => item, 2));
}

function toPosix(filePath) {
    return filePath.replaceAll('\\', '/');
}

function fail(message) {
    console.error(message);
    process.exit(1);
}
