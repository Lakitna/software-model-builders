/**
 * RISK-harness-oxlintcfg-01 — an inline disable must carry a reason.
 *
 * The repo allows a per-file disable only with a one-line reason beside it, but no gate read that
 * reason: adding a bare disable directive kept the lint run green while the rule silently stopped
 * guarding the line. This case reads every app, harness, package and tool source and test file as text — it
 * never runs a linter — and accepts both forms the tree uses: a `-- <reason>` suffix on the
 * disable line, or a non-empty comment on the line immediately above it. Both `oxlint-disable` and
 * `eslint-disable` directives are scanned because oxlint honors ESLint disable directives by
 * default (`respectEslintDisableDirectives`), so either can silence a rule without a reason.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../..');

/**
 * The directive, built from parts so this file does not trip its own scan.
 */
const DISABLE = new RegExp(
    String.raw`(?:${['oxlint', 'eslint'].join('|')})-disable(?:-next-line|-line)?\b`,
    'u'
);

/**
 * A reason written on the disable line itself, after a `--`.
 */
const REASON_SUFFIX = /--\s+\S/u;

/**
 * Directories the scan never enters (build output, dependencies, committed screenshots, agents).
 */
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', '__screenshots__', '.agents']);

/**
 * File extensions the scan reads.
 */
const SCANNED_EXTENSIONS = new Set(['.ts', '.js', '.mjs']);

/**
 * Comment prefixes that can carry a reason on the line above a disable.
 */
const COMMENT_MARKERS = ['//', '/*', '*'] as const;

/**
 * Every scanned file below `directory`, recursively, in directory order.
 */
function scannedFiles(directory: string): string[] {
    const files: string[] = [];
    const entries = readdirSync(directory, { withFileTypes: true });

    for (const entry of entries) {
        if (entry.isDirectory()) {
            if (!SKIPPED_DIRECTORIES.has(entry.name)) {
                files.push(...scannedFiles(path.join(directory, entry.name)));
            }
            continue;
        }

        if (entry.isFile() && SCANNED_EXTENSIONS.has(path.extname(entry.name))) {
            files.push(path.join(directory, entry.name));
        }
    }

    return files;
}

/**
 * The block-comment state after reading `line`, given the state before it.
 */
function isInBlockAfterLine(line: string, wasInBlock: boolean): boolean {
    let isInBlock = wasInBlock;
    let cursor = 0;

    while (cursor < line.length) {
        const open = line.indexOf('/*', cursor);
        const close = line.indexOf('*/', cursor);

        if (isInBlock) {
            if (close === -1) {
                return true;
            }
            isInBlock = false;
            cursor = close + 2;
        } else {
            if (open === -1) {
                return false;
            }
            isInBlock = true;
            cursor = open + 2;
        }
    }

    return isInBlock;
}

/**
 * For every line, whether it begins inside a block comment.
 */
function blockCommentStarts(lines: string[]): boolean[] {
    const starts: boolean[] = [];
    let isInBlock = false;

    for (const line of lines) {
        starts.push(isInBlock);
        isInBlock = isInBlockAfterLine(line, isInBlock);
    }

    return starts;
}

/**
 * Whether `line` is a comment carrying non-whitespace text. A `*` line is a comment only while the
 * scan is inside a block comment; a bare block close carries no text of its own.
 */
function isCommentWithText(line: string, isInsideBlockComment: boolean): boolean {
    const trimmed = line.trim();
    const marker = COMMENT_MARKERS.find((candidate) => trimmed.startsWith(candidate)) ?? '';

    if (marker === '*' && !isInsideBlockComment) {
        return false;
    }

    const body = trimmed.slice(marker.length).replace(/\*\/$/u, '').replace(/^\*+/u, '').trim();
    const hasText = body.length > 0 && !(marker === '*' && body === '/');

    return marker.length > 0 && hasText;
}

/**
 * The rule named after the directive, or `all rules` when the disable names none.
 */
function ruleOf(line: string, afterIndex: number): string {
    const match = /^\S+/u.exec(line.slice(afterIndex).trim());
    const token = match === null ? '' : match[0];

    return token === '' || token === '*/' || token.startsWith('--') ? 'all rules' : token;
}

/**
 * Every unexcused disable as `<repo-relative file>:<line> <rule>`.
 */
function unexcusedDisables(): string[] {
    const found: string[] = [];

    for (const group of ['apps', 'harness', 'packages', 'tools']) {
        const files = scannedFiles(path.join(ROOT, group));

        for (const file of files) {
            const lines = readFileSync(file, 'utf8').split(/\r?\n/u);
            const startsInBlock = blockCommentStarts(lines);

            for (let index = 0; index < lines.length; index += 1) {
                const line = lines[index];
                const disable = DISABLE.exec(line);

                if (disable === null) {
                    continue;
                }

                const above = index > 0 ? lines[index - 1] : '';
                const isAboveInBlock = index > 0 && startsInBlock[index - 1];

                if (
                    REASON_SUFFIX.test(line.slice(disable.index + disable[0].length)) ||
                    isCommentWithText(above, isAboveInBlock)
                ) {
                    continue;
                }

                const reasonless = `${path.relative(ROOT, file).split(path.sep).join('/')}:${String(index + 1)}`;
                found.push(`${reasonless} ${ruleOf(line, disable.index + disable[0].length)}`);
            }
        }
    }

    return found;
}

describe('RISK-harness-oxlintcfg-01 an inline disable carries a reason', () => {
    it('every inline disable has a reason on the same line or the line above', () => {
        expect(unexcusedDisables()).toStrictEqual([]);
    });
});
