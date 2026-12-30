/**
 * RISK-111 — portable agent and skill definitions name no product knowledge.
 *
 * Every file under `.opencode/agents/`, `.opencode/commands/` and `.agents/skills/` is
 * harness-owned and portable: it may name harness conventions (tier paths, board commands, role
 * names, `agent_memory/process.md`), but never this product's vocabulary (`ARCHITECTURE.md` § 7).
 * This gate scans the real files recursively and fails naming the file and 1-based line of the
 * first product token. It fails closed: discovering no agent, command or skill files, or scanning an
 * empty list, is a failing case.
 */
import { describe, expect, it } from 'vitest';

import { listFiles, nonEmpty, read } from '../../harness/conformance/helpers';

/**
 * Product vocabulary that must stay out of every portable agent, command and skill file
 * (`ARCHITECTURE.md` § 7): the product name, style ids, URL-state prefixes, `model-builders:*`
 * storage keys, app names, display names, product packages and tools, product paths, product-only
 * files, root scripts, the bundle shape and the style-validation query.
 *
 * `wholeWord` matches the token as a hyphen-aware whole word (style ids, app names and display
 * names); every other entry matches literally (`@repo/*` package names, member paths, product
 * files, `site/`, root scripts, `#p=`/`#s=`, `?validate-styles`, `GATE_BASELINE_RESEED` and the
 * product name). The bundle shape carries its own `pattern` matching a `model-<app-id>.js` name.
 * The product memory topic filename rule (`RISK-117`) matches `agent_memory/<topic>.md` and excludes
 * the three harness conventions `ARCHITECTURE.md` § 7 allows: `agent_memory/process.md`,
 * `agent_memory/index.md` and `agent_memory/skills.md`. Harness conventions — `apps/`, `packages/`,
 * `harness/`, `tools/`, `tests/`, `agent_memory/`, `.devtool/features/`, `harness/dist`, board
 * commands and role names — are deliberately absent.
 */
const PRODUCT_TOKENS: readonly ProductTokenRule[] = [
    { token: 'model-builders:' },
    { token: 'model-builders' },
    { token: 'model-<app-id>.js', pattern: /(?<![\w-])model-(?:<app-id>|[\w-]+)\.js(?![\w-])/u },
    { token: '#p=' },
    { token: '#s=' },
    { token: 'classic', wholeWord: true },
    { token: 'draftsman', wholeWord: true },
    { token: 'toon', wholeWord: true },
    { token: 'de-stijl', wholeWord: true },
    { token: 'unicorn', wholeWord: true },
    { token: 'bartosz', wholeWord: true },
    { token: 'shift-left-right', wholeWord: true },
    { token: 'test-automation-mindsets', wholeWord: true },
    { token: 'test-pyramid', wholeWord: true },
    { token: 'Test Automation Mindsets', wholeWord: true },
    { token: 'Test Pyramid', wholeWord: true },
    { token: 'Shift-Left-Right', wholeWord: true },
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
    { token: 'packages/builder' },
    { token: 'packages/fonts' },
    { token: 'packages/styles' },
    { token: 'packages/svg' },
    { token: 'packages/theme' },
    { token: 'packages/ui' },
    { token: 'tools/web-build' },
    { token: 'tools/app-test-config' },
    { token: 'tools/site-build' },
    { token: 'tools/css-audit' },
    { token: 'tools/baseline-drift' },
    { token: 'tools/builder-scaffold' },
    { token: 'tools/e2e-support' },
    { token: 'apps/test-pyramid' },
    { token: 'apps/shift-left-right' },
    { token: 'apps/test-automation-mindsets' },
    { token: 'app-meta.ts' },
    { token: 'export-options.ts' },
    { token: '?validate-styles' },
    { token: 'GATE_BASELINE_RESEED' },
    {
        token: 'agent_memory/<topic>.md',
        pattern: /agent_memory\/(?!(?:process|index|skills)\.md(?![\w-]))[\w-]+\.md(?![\w-])/u,
    },
    { token: 'site/' },
    { token: 'deadcss' },
    { token: 'deadcode' },
    { token: 'verify:baselines' },
];

interface ProductTokenRule {
    token: string;
    wholeWord?: boolean;
    pattern?: RegExp;
}

interface ProductTokenPattern {
    token: string;
    pattern: RegExp;
}

const TOKEN_PATTERNS: readonly ProductTokenPattern[] = PRODUCT_TOKENS.map(
    ({ token, wholeWord, pattern }) => {
        if (pattern !== undefined) {
            return { token, pattern };
        }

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
 * Every file under `.opencode/agents`, recursively, failing when none are discovered.
 */
function discoverAgentDefinitions(
    files: readonly string[] = listFiles('.opencode/agents')
): string[] {
    return nonEmpty(files, 'agent definitions');
}

/**
 * Every file under `.opencode/commands`, recursively, failing when none are discovered.
 */
function discoverCommandDefinitions(
    files: readonly string[] = listFiles('.opencode/commands')
): string[] {
    return nonEmpty(files, 'command definitions');
}

/**
 * Every file under `.agents/skills`, recursively, failing when none are discovered.
 */
function discoverSkillDefinitions(
    files: readonly string[] = listFiles('.agents/skills')
): string[] {
    return nonEmpty(files, 'skill definitions');
}

const AGENT_FILES = discoverAgentDefinitions();
const COMMAND_FILES = discoverCommandDefinitions();
const SKILL_FILES = discoverSkillDefinitions();
const DEFINITION_FILES = [...AGENT_FILES, ...COMMAND_FILES, ...SKILL_FILES];

describe('RISK-111 portable agent and skill definitions name no product knowledge', () => {
    it('scans every agent and skill definition in the tree clean', () => {
        const entries = DEFINITION_FILES.map((file) => ({ file, source: read(file) }));

        expect(scanPortableDefinitions(entries)).toEqual([]);
    });

    it('discovers command files and supporting skill files recursively', () => {
        expect(DEFINITION_FILES).toEqual(
            expect.arrayContaining([
                '.opencode/commands/prune-agent-memory.md',
                '.agents/skills/writing-for-agents/SKILL-MECHANICS.md',
                '.agents/skills/kanban-markdown/references/data-model.md',
            ])
        );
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

    it('reports the file and line of a product token in a command fixture', () => {
        const file = '.opencode/commands/example.md';
        const source = ['# Example command', '', 'Use the shared kit from `@repo/ui`.'].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 3, token: '@repo/ui' },
        ]);
    });

    it('reports the file and line of a product token in a supporting skill fixture', () => {
        const file = '.agents/skills/example/references/notes.md';
        const source = ['# Notes', 'The Test Pyramid drives the layers.'].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 2, token: 'Test Pyramid' },
        ]);
    });

    it('reports the file and line of a widened-vocabulary product token', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            '# Example agent',
            'Set `GATE_BASELINE_RESEED=1` for an intentional baseline reseed.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 2, token: 'GATE_BASELINE_RESEED' },
        ]);
    });

    it('reports a model-<app-id>.js bundle name as a product token', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            '# Example agent',
            'Load the bundle `model-test-pyramid.js` from the download folder.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 2, token: 'model-<app-id>.js' },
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

    it('rejects an empty command discovery set', () => {
        expect(() => discoverCommandDefinitions([])).toThrow('no command definitions');
    });
});

describe('RISK-117 a portable definition names no product memory topic filename', () => {
    it('reports the file and line of a product memory topic filename in an agent fixture', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            '# Example agent',
            '',
            'Load product facts from `agent_memory/styles.md`.',
            'Keep role mechanics portable.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 3, token: 'agent_memory/<topic>.md' },
        ]);
    });

    it('reports the file and line of a second product memory topic filename', () => {
        const file = '.agents/skills/example/SKILL.md';
        const source = [
            '# Example skill',
            'The durable record is `agent_memory/dependencies.md`.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([
            { file, line: 2, token: 'agent_memory/<topic>.md' },
        ]);
    });

    it('passes a fixture naming the three allowed agent_memory harness conventions', () => {
        const file = '.opencode/agents/example.md';
        const source = [
            '# Example agent',
            'Follow `agent_memory/process.md` and route product facts through `agent_memory/index.md`.',
            'The tier layout lives in `agent_memory/skills.md`.',
        ].join('\n');

        expect(scanPortableDefinitions([{ file, source }])).toEqual([]);
    });
});
