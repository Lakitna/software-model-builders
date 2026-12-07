/**
`lint-references.mjs` scans the agent and skill definitions for a pointer that no longer resolves: a
`path:line` outside its file or naming a missing one, a `§ Heading` or `§ Parent › Child` anchor the
target does not carry, and a `step N` the target no longer numbers. It is a read-only pointer
resolver over a throwaway fixture root, so each case only proves the exit code and the line that
names the finding.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(
    new URL('../../.agents/skills/kanban-markdown/scripts/lint-references.mjs', import.meta.url)
);

const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'lint-references-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
An analyzer fixture with numbered steps 1-5 under `## Analysis`, and a nested `### Write the spec`
heading, so a step and an anchor can both resolve or go stale against it.
*/
const ANALYZER = [
    '# Analyzer',
    '',
    '## Analysis',
    '',
    '### Write the spec',
    '',
    '1. Find the board.',
    '2. Pick up the ticket.',
    '3. Research before writing.',
    '4. Decide, then record the decision.',
    '5. Write the spec.',
].join('\n');

/**
An analyzer with no numbered steps: it is not a step target, so a `step` pointer to it is left
alone.
*/
const BULLETED_ANALYZER = [
    '# Analyzer',
    '',
    '## Analysis',
    '',
    '- Find the board.',
    '- Write the spec.',
].join('\n');

const MODEL_BUILDERS = [
    '# agent memory',
    '',
    '## Rule one',
    '',
    'text',
    '',
    '## Rule two',
    '',
    'text',
].join('\n');

function run(root: string, arguments_: string[] = []) {
    const result = spawnSync(process.execPath, [SCRIPT, root, ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: result.stdout + result.stderr };
}

interface ReferenceFinding {
    file: string;
    line: number;
    target: string;
    reason: string;
}

function isReferenceFinding(value: unknown): value is ReferenceFinding {
    return (
        typeof value === 'object' &&
        value !== null &&
        'file' in value &&
        typeof value.file === 'string' &&
        'line' in value &&
        typeof value.line === 'number' &&
        'target' in value &&
        typeof value.target === 'string' &&
        'reason' in value &&
        typeof value.reason === 'string'
    );
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('lint-references step pointers (RISK-56)', () => {
    it('flags a stale analyzer.md step 6', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Use `analyzer.md` step 6.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('developer.md');
        expect(output).toContain('step 6');
        expect(output).toContain('analyzer.md');
    });

    it('passes a step the target still numbers', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Use `analyzer.md` step 3.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('leaves a step pointer alone when the target no longer numbers steps', async () => {
        // A bulleted file changed shape; only a numbered target can go stale by number.
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': BULLETED_ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Use `analyzer.md` step 6.\n',
        });

        const { exit } = run(root);

        expect(exit).toBe(0);
    });

    it('resolves a bare step in its own file and flags one out of range', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md': [
                '# Developer',
                '',
                '## Approach',
                '',
                '1. Pick it up.',
                '2. Hand it over.',
                '',
                'Run step 2, then step 9.',
            ].join('\n'),
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('step 9');
        expect(output).not.toContain('step 2 is');
    });
});

describe('lint-references § anchors (RISK-56)', () => {
    it('passes a valid § Analysis › Write the spec', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `analyzer.md` § Analysis › Write the spec.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('flags an anchor the target no longer carries', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `analyzer.md` § Planning.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('Planning');
        expect(output).toContain('analyzer.md');
    });

    it('flags a stale child segment instead of falling back to its parent', async () => {
        // `Analysis` exists, but no heading nested under it starts with "Write the specification".
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `analyzer.md` § Analysis › Write the specification.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('Write the specification');
        expect(output).toContain('analyzer.md');
    });

    it('flags a sibling segment that is not nested under the first', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ['# Analyzer', '', '## Alpha', '', '## Beta'].join(
                '\n'
            ),
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `analyzer.md` § Alpha › Beta.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('Alpha › Beta');
        expect(output).toContain('analyzer.md');
    });

    it('flags a stale quoted anchor', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `analyzer.md` §"Write the specification".\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('Write the specification');
    });

    it('flags a stale bare anchor in its own file', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Follow § Missing heading.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('Missing heading');
    });

    it('resolves a bare anchor in its own file', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Follow § Approach.\n',
        });

        const { exit } = run(root);

        expect(exit).toBe(0);
    });

    it('resolves a quoted anchor wrapped over two lines', async () => {
        const root = await makeFixture({
            'agent_memory/model-builders.md': [
                '# model-builders',
                '',
                '## A question is a board state, not a chat message (owner, 2026-11-26)',
                '',
                'text',
            ].join('\n'),
            '.opencode/agents/developer.md': [
                '# Developer',
                '',
                '1. Park it in the shape of `agent_memory/model-builders.md` §"A question is a board',
                '   state, not a chat message".',
            ].join('\n'),
        });

        const { exit } = run(root);

        expect(exit).toBe(0);
    });

    it('resolves a bold lead-in the target no longer gives a ## heading', async () => {
        const root = await makeFixture({
            'agent_memory/model-builders.md': [
                '# model-builders',
                '',
                '**Cite the symbol or anchor _and_ the `file:line`; the anchor survives a shift.**',
                '',
                'text',
            ].join('\n'),
            '.opencode/agents/developer.md': [
                '# Developer',
                '',
                '1. Read `agent_memory/model-builders.md` §"Cite the symbol or anchor _and_ the',
                '   `file:line`".',
            ].join('\n'),
        });

        const { exit } = run(root);

        expect(exit).toBe(0);
    });
});

describe('lint-references path:line pointers (RISK-56)', () => {
    it('flags a missing file:line target', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `agent_memory/missing.md:12`.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('agent_memory/missing.md');
        expect(output).toContain('target file not found');
    });

    it('passes a line inside the target and flags one past its end', async () => {
        const root = await makeFixture({
            'agent_memory/model-builders.md': MODEL_BUILDERS,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `agent_memory/model-builders.md:3`.\n',
        });

        const inside = run(root);
        expect(inside.exit).toBe(0);
        expect(inside.output).toContain('Clean');

        await writeFile(
            path.join(root, '.opencode/agents/developer.md'),
            '# Developer\n\n## Approach\n\n1. Read `agent_memory/model-builders.md:99`.\n'
        );
        const past = run(root);

        expect(past.exit).toBe(1);
        expect(past.output).toContain('outside');
        expect(past.output).toContain('99');
    });

    it('accepts a path:from-to range inside the target', async () => {
        const root = await makeFixture({
            'agent_memory/model-builders.md': MODEL_BUILDERS,
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `agent_memory/model-builders.md:3-5`.\n',
        });

        const { exit } = run(root);

        expect(exit).toBe(0);
    });

    it('flags an out-of-range line in a .jsonc target', async () => {
        const root = await makeFixture({
            'opencode.jsonc': ['{', '    "a": 1', '}'].join('\n'),
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `opencode.jsonc:99`.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('opencode.jsonc');
        expect(output).toContain('outside');
    });

    it('ignores a pointer quoted in a fenced example', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md': [
                '# Developer',
                '',
                '## Approach',
                '',
                '```md',
                'Read `agent_memory/missing.md:12`.',
                '```',
            ].join('\n'),
        });

        const { exit, output } = run(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });
});

describe('lint-references output (RISK-56)', () => {
    it('emits { file, line, target, reason } as JSON and exits 1', async () => {
        const root = await makeFixture({
            '.opencode/agents/developer.md':
                '# Developer\n\n## Approach\n\n1. Read `agent_memory/missing.md:12`.\n',
        });

        const { exit, output } = run(root, ['--json']);
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed) ? parsed.filter(isReferenceFinding) : [];

        expect(exit).toBe(1);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            file: '.opencode/agents/developer.md',
            target: 'agent_memory/missing.md',
        });
        expect(rows[0]?.line).toBeGreaterThan(0);
        expect(rows[0]?.reason).toContain('target file not found');
    });

    it('passes a clean tree with nothing to resolve', async () => {
        const root = await makeFixture({
            '.opencode/agents/analyzer.md': ANALYZER,
            '.agents/skills/demo/SKILL.md':
                '# Demo\n\nUse `analyzer.md` § Analysis › Write the spec.\n',
        });

        const { exit, output } = run(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('fails an empty scan instead of reporting clean', async () => {
        const root = await makeFixture({ 'README.md': '# Not an agent or skill\n' });

        const { exit, output } = run(root);

        expect(exit).toBe(1);
        expect(output).toContain('No agent or skill files under');
    });
});
