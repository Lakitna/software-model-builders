/**
 * RISK-111 — portable agent and skill definitions name no product knowledge.
 *
 * `.opencode/agents/<name>.md` and `.agents/skills/<name>/SKILL.md` are harness-owned and portable: they may
 * name harness conventions (tier paths, board commands, role names, `agent_memory/process.md`), but
 * never this product's vocabulary (`ARCHITECTURE.md` § 7). This gate scans the real definitions and
 * fails naming the file and 1-based line of the first product token. It fails closed: discovering no
 * agent files or no skill files, or scanning an empty list, is a failing case.
 */
import { describe, expect, it } from 'vitest';

import { listFiles, nonEmpty, read } from '../../harness/conformance/helpers';

/**
 * Product vocabulary that must stay out of every portable agent and skill definition
 * (`ARCHITECTURE.md` § 7): the product name, style ids, URL-state prefixes, `model-builders:*`
 * storage keys, app names, product packages and tools, product paths and root scripts.
 *
 * `wholeWord` matches the token as a hyphen-aware whole word (style ids and app names); every other
 * entry matches literally (`@repo/*` package names, `site/`, root scripts, `#p=`/`#s=` and the
 * product name). Harness conventions — `apps/`, `packages/`, `harness/`, `tools/`, `tests/`,
 * `agent_memory/`, `.devtool/features/`, `harness/dist`, board commands, role names,
 * `agent_memory/process.md` and `agent_memory/index.md` — are deliberately absent.
 */
const PRODUCT_TOKENS: readonly { token: string; wholeWord?: boolean }[] = [
    { token: 'model-builders:' },
    { token: 'model-builders' },
    { token: '#p=' },
    { token: '#s=' },
    { token: 'classic', wholeWord: true },
    { token: 'draftsman', wholeWord: true },
    { token: 'contrast', wholeWord: true },
    { token: 'toon', wholeWord: true },
    { token: 'de-stijl', wholeWord: true },
    { token: 'unicorn', wholeWord: true },
    { token: 'bartosz', wholeWord: true },
    { token: 'shift-left-right', wholeWord: true },
    { token: 'test-automation-mindsets', wholeWord: true },
    { token: 'test-pyramid', wholeWord: true },
    { token: '@repo/styles' },
    { token: '@repo/ui' },
    { token: '@repo/svg' },
    { token: '@repo/builder-scaffold' },
    { token: '@repo/builder' },
    { token: '@repo/fonts' },
    { token: '@repo/theme' },
    { token: '@repo/e2e-support' },
    { token: '@repo/web-build' },
    { token: '@repo/site-build' },
    { token: '@repo/css-audit' },
    { token: '@repo/baseline-drift' },
    { token: '@repo/app-test-config' },
    { token: 'site/' },
    { token: 'deadcss' },
    { token: 'deadcode' },
    { token: 'verify:baselines' },
];

interface ProductTokenPattern {
    token: string;
    pattern: RegExp;
}

const TOKEN_PATTERNS: readonly ProductTokenPattern[] = PRODUCT_TOKENS.map(
    ({ token, wholeWord }) => {
        const escaped = token.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

        return {
            token,
            pattern:
                wholeWord === true
                    ? new RegExp(String.raw`(?<![\w-])${escaped}(?![\w-])`, 'u')
                    : new RegExp(escaped, 'u'),
        };
    }
);

interface DefinitionViolation {
    file: string;
    line: number;
    token: string;
}

/**
 * The first product token in one source string, with its 1-based line, or `undefined` when the
 * source names only harness conventions.
 */
function firstProductToken(source: string): { line: number; token: string } | undefined {
    const lines = source.split(/\r?\n/u);

    for (const [index, line] of lines.entries()) {
        for (const { token, pattern } of TOKEN_PATTERNS) {
            if (pattern.test(line)) {
                return { line: index + 1, token };
            }
        }
    }

    return undefined;
}

/**
 * Every definition that names a product token, one violation per file, reporting the token's
 * 1-based line. An empty list throws, so an empty discovery set cannot pass vacuously.
 */
function scanPortableDefinitions(
    entries: readonly { file: string; source: string }[]
): DefinitionViolation[] {
    if (entries.length === 0) {
        throw new Error('the workspace tier found no portable definitions to scan');
    }

    return entries.flatMap(({ file, source }) => {
        const violation = firstProductToken(source);

        return violation === undefined
            ? []
            : [{ file, line: violation.line, token: violation.token }];
    });
}

/**
 * The agent definition files under `.opencode/agents`, failing when none are discovered.
 */
function discoverAgentDefinitions(
    files: readonly string[] = listFiles('.opencode/agents')
): string[] {
    return nonEmpty(
        files.filter((file) => file.endsWith('.md')),
        'agent definitions'
    );
}

/**
 * The skill definition files under `.agents/skills`, failing when none are discovered.
 */
function discoverSkillDefinitions(
    files: readonly string[] = listFiles('.agents/skills')
): string[] {
    return nonEmpty(
        files.filter((file) => file.endsWith('/SKILL.md')),
        'skill definitions'
    );
}

const AGENT_FILES = discoverAgentDefinitions();
const SKILL_FILES = discoverSkillDefinitions();
const DEFINITION_FILES = [...AGENT_FILES, ...SKILL_FILES];

describe('RISK-111 portable agent and skill definitions name no product knowledge', () => {
    it('scans every agent and skill definition in the tree clean', () => {
        const entries = DEFINITION_FILES.map((file) => ({ file, source: read(file) }));

        expect(scanPortableDefinitions(entries)).toEqual([]);
    });

    it('reports the file and line of a product token in an agent fixture', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            '# Example agent',
            '',
            'Use the shared kit from `@repo/ui`.',
            'Keep role mechanics portable.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 3, token: '@repo/ui' },
        ]);
    });

    it('reports the file and line of a product token in a skill fixture', () => {
        const file = '.agents/skills/example/SKILL.md';
        const source = ['# Example skill', 'The classic style ships everywhere.'].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 2, token: 'classic' },
        ]);
    });

    it('passes a fixture containing only harness conventions', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            'Read `apps/`, `packages/`, `harness/`, `tools/` and `tests/`.',
            'The board CLI lives in `harness/dist`; tickets live in `.devtool/features/`.',
            'Follow `agent_memory/process.md` and `agent_memory/index.md`.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([]);
    });

    it('rejects an empty definition list', () => {
        expect(() => scanPortableDefinitions([])).toThrow(
            'the workspace tier found no portable definitions to scan'
        );
    });

    it('rejects an empty agent discovery set', () => {
        expect(() => discoverAgentDefinitions([])).toThrow('no agent definitions');
    });

    it('rejects an empty skill discovery set', () => {
        expect(() => discoverSkillDefinitions([])).toThrow('no skill definitions');
    });
});
