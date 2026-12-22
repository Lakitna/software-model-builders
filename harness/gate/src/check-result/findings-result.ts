/**
The Result-shape classifications of `check-result`: check claims, identifiers, the manual
checklist, docs-only claims, task logs and citations. Pure, so a test can pin each branch.
*/
import { isRequirementId, isRiskId } from '../ids';
import type { ParsedResult } from './parse';
import {
    checklistItems,
    extractChangedPaths,
    extractIdentifiers,
    normalizePath,
    topSection,
} from './parse';
import type { CheckContext, CitationResolution, Finding, TaskLog } from './analyse';

const ANSWER = /\b(?:verified|subjective)\b|owner to run in owner review/iu;
const NONE_ANSWER = /^\s*none\b/iu;
const DOCS_ONLY = /\bdocs[-\s]only\s+(?:change|ticket)\b/giu;
const NEGATION = /\b(?:not|no|never)\b|n't/iu;

export const claimFindings = (
    context: CheckContext,
    result: ParsedResult,
    claimPaths: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const claimed = result.found
        ? extractChangedPaths(
              (result.sections === undefined ? undefined : result.sections.get('Changed')) ?? ''
          )
        : new Set<string>();
    for (const file of claimed) {
        if (!changed.has(file)) {
            findings.push({
                severity: 'blocking',
                code: 'claimed-unchanged',
                message: `### Changed claims ${file}, but git status does not list it`,
            });
        }
    }
    for (const file of claimPaths) {
        if (changed.has(file) && !claimed.has(file)) {
            findings.push({
                severity: 'blocking',
                code: 'unclaimed-change',
                message: `${file} is changed in the working tree but is not in ### Changed`,
            });
        }
    }
    return findings;
};

export const identifierFindings = (
    result: ParsedResult,
    declarations: CheckContext['declarations']
): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found) {
        return findings;
    }
    const identifiers = extractIdentifiers(result.body ?? '');
    for (const id of identifiers) {
        if (isRiskId(id) && !declarations.risks.has(id)) {
            findings.push({
                severity: 'blocking',
                code: 'unknown-risk',
                message: `${id} is cited in the Result but is not declared in any RISKS.md`,
            });
        }
        if (isRequirementId(id) && !declarations.requirements.has(id)) {
            findings.push({
                severity: 'blocking',
                code: 'unknown-requirement',
                message: `${id} is cited in the Result but is not declared in any REQUIREMENTS.md`,
            });
        }
    }
    return findings;
};

export const checklistFindings = (context: CheckContext, result: ParsedResult): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found) {
        return findings;
    }
    const ticketItems = checklistItems(topSection(context.ticketBody, '## Manual checklist') ?? '');
    const section =
        result.sections === undefined ? undefined : result.sections.get('Manual checklist');
    if (section === undefined) {
        findings.push({
            severity: 'blocking',
            code: 'missing-checklist',
            message: 'the Result has no ### Manual checklist section',
        });
        return findings;
    }
    const items = checklistItems(section);
    if (items.length === 0 && ticketItems.length > 0) {
        findings.push({
            severity: 'blocking',
            code: 'empty-checklist',
            message: `the ticket has ${String(ticketItems.length)} checklist item(s) but the Result answers none`,
        });
    }
    if (items.length > 0 && items.length < ticketItems.length) {
        findings.push({
            severity: 'blocking',
            code: 'checklist-short',
            message: `the Result answers ${String(items.length)} item(s) where the ticket lists ${String(ticketItems.length)}`,
        });
    }
    for (const [index, item] of items.entries()) {
        const ticketItem = ticketItems.at(index);
        // An explicit `none` answers only a ticket that lists no items, or one whose matching
        // item is itself `none`; a real item must be answered `verified`/`subjective`.
        const isNoneAllowed =
            ticketItems.length === 0 || (ticketItem !== undefined && NONE_ANSWER.test(ticketItem));
        if (!ANSWER.test(item) && !(isNoneAllowed && NONE_ANSWER.test(item))) {
            findings.push({
                severity: 'blocking',
                code: 'unanswered-checklist',
                message: `checklist item is not answered: ${item}`,
            });
        }
    }
    return findings;
};

/**
Whether the Result makes an affirmative docs-only claim. A negated phrase ("This is not a docs-only
change.") is not a claim, so its sentence is inspected for `not`/`no`/`n't`.
*/
const hasDocumentationOnlyClaim = (text: string): boolean => {
    for (const match of text.matchAll(DOCS_ONLY)) {
        const sentence = (
            text
                .slice(0, match.index)
                .split(/[.!?\n]/u)
                .at(-1) ?? ''
        ).trim();
        if (!NEGATION.test(sentence)) {
            return true;
        }
    }
    return false;
};

export const documentationOnlyFindings = (
    context: CheckContext,
    result: ParsedResult,
    claimPaths: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found || !hasDocumentationOnlyClaim(result.body ?? '')) {
        return findings;
    }
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const nonDocuments = [...claimPaths].filter(
        (file) => changed.has(file) && !file.endsWith('.md')
    );
    for (const file of nonDocuments) {
        findings.push({
            severity: 'blocking',
            code: 'docs-only-mismatch',
            message: `the Result says docs-only, but ${file} is a changed non-doc file`,
        });
    }
    return findings;
};

export const logFindings = (logs: readonly TaskLog[]): Finding[] => {
    const findings: Finding[] = [];
    for (const log of logs) {
        if (!log.found) {
            findings.push({
                severity: 'reported',
                code: 'missing-log',
                message: `${log.name} task log is missing`,
            });
        } else if (log.problem !== undefined) {
            findings.push({
                severity: 'blocking',
                code: 'log-finding',
                message: `${log.name}: ${log.problem}`,
            });
        }
    }
    return findings;
};

export const citationFindings = (citations: readonly CitationResolution[]): Finding[] => {
    const findings: Finding[] = [];
    for (const citation of citations) {
        if (!citation.resolved) {
            findings.push({
                severity: 'blocking',
                code: 'unresolved-citation',
                message: `${citation.path}:${String(citation.line)} does not resolve to a line in the working tree`,
            });
        }
    }
    return findings;
};
