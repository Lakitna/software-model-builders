/**
 * RISK-pkg-eslintcfg-01 / RISK-pkg-eslintcfg-02 — the published factory is the whole ruleset.
 *
 * Two silent gate holes, both mutation-only regressions on a correct tree:
 *  - RISK-pkg-eslintcfg-01: a consumer wrapper spreads the shared factory and appends its own
 *    `rules` block, so a rule the factory enables is off or downgraded for that member. The wrappers
 *    are read as text — importing an app config from `packages/**` is exactly what
 *    `.dependency-cruiser.mjs`'s `no-package-to-app` forbids.
 *  - RISK-pkg-eslintcfg-02: a preset bump or wrapper edit resolves an enabled rule to `warn`, and
 *    `eslint .` exits 0 on warnings, so the rule stops gating. The assertion asks ESLint for the
 *    resolved config rather than reading the raw preset object.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../..');

const QUOTES = new Set(['"', "'", '`']);

/**
 * The property the factory never takes and a consumer may only append.
 */
const RULES_PROPERTY = /(?<![\w$])rules\s*:/u;

/**
 * The one sanctioned appended `rules` block, scoped to the agent's own scripts.
 */
const AGENT_GLOB = '.agents/**/*.mjs';

/**
 * A resolving case builds a fresh `ESLint` and lets it load the factory graph and its typed
 * presets, so the 5 s default is the wrong budget: 2.86 s solo and 7.4 s under the `test` gate's
 * load (FLAKY_TEST.md, 2026-12-02). Sized ~4x the worst, matching `root-ignores.test.ts`, because
 * `agent_memory/tests.md` puts the budget on the work that pays it, never on the tier default.
 */
const ESLINT_RESOLVE_TIMEOUT_MS = 30_000;

/**
 * Read a repo-relative file as UTF-8 text.
 */
function read(relativePath: string): string {
    return readFileSync(path.join(ROOT, relativePath), 'utf8');
}

/**
 * Blank every comment out of `source`, character for character, so an index in the result is the
 * same index in the source and a `rules:` mentioned in a docblock is not text at all. Strings are
 * tracked, so a `//` inside a quote survives.
 */
function withoutComments(source: string): string {
    let output = '';
    let index = 0;

    while (index < source.length) {
        const character = source[index];

        if (QUOTES.has(character)) {
            const start = index;
            index += 1;
            while (index < source.length && source[index] !== character) {
                index += source[index] === '\\' ? 2 : 1;
            }
            index = Math.min(index + 1, source.length);
            output += source.slice(start, index);
            continue;
        }

        if (character === '/' && source[index + 1] === '/') {
            while (index < source.length && source[index] !== '\n') {
                output += ' ';
                index += 1;
            }
            continue;
        }

        if (character === '/' && source[index + 1] === '*') {
            output += '  ';
            index += 2;

            while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
                output += source[index] === '\n' ? '\n' : ' ';
                index += 1;
            }

            if (index < source.length) {
                output += '  ';
                index += 2;
            }
            continue;
        }

        output += character;
        index += 1;
    }

    return output;
}

/**
 * The object body between the brace at `openIndex` and its matching close, exclusive.
 */
function balanced(text: string, openIndex: number): string {
    let depth = 0;

    for (let index = openIndex; index < text.length; index += 1) {
        if (text[index] === '{') {
            depth += 1;
        } else if (text[index] === '}') {
            depth -= 1;
            if (depth === 0) {
                return text.slice(openIndex + 1, index);
            }
        }
    }

    throw new Error(`unbalanced object at index ${String(openIndex)}`);
}

/**
 * Every app and package that carries a wrapper, as `<group>/<name>` plus its repo-relative file.
 */
function wrappers(): { readonly name: string; readonly file: string }[] {
    const found: { readonly name: string; readonly file: string }[] = [];

    for (const group of ['apps', 'packages']) {
        const entries = readdirSync(path.join(ROOT, group), { withFileTypes: true });

        for (const entry of entries) {
            if (!entry.isDirectory()) {
                continue;
            }

            const file = `${group}/${entry.name}/eslint.config.js`;
            if (existsSync(path.join(ROOT, file))) {
                found.push({ name: `${group}/${entry.name}`, file });
            }
        }
    }

    return found;
}

/**
 * Whether a resolved value is the object shape this test reads, without trusting its `any` type.
 */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The config ESLint resolves for `file`, with `member` as the config's working directory.
 */
async function resolvedConfig(
    member: string,
    file: string
): Promise<Readonly<Record<string, unknown>>> {
    const eslint = new ESLint({ cwd: path.join(ROOT, member) });
    // `calculateConfigForFile` is typed `Promise<any>`; the shape is proved by the guards below.
    const config: unknown = await eslint.calculateConfigForFile(file);

    return isRecord(config) ? config : {};
}

/**
 * The rules ESLint resolves for `file`, with `member` as the config's working directory.
 */
async function resolvedRules(
    member: string,
    file: string
): Promise<Readonly<Record<string, unknown>>> {
    const { rules } = await resolvedConfig(member, file);

    return isRecord(rules) ? rules : {};
}

/**
 * The globals ESLint resolves for `file`, from the config's `languageOptions`.
 */
async function resolvedGlobals(
    member: string,
    file: string
): Promise<Readonly<Record<string, unknown>>> {
    const { languageOptions } = await resolvedConfig(member, file);

    if (!isRecord(languageOptions)) {
        return {};
    }

    return isRecord(languageOptions.globals) ? languageOptions.globals : {};
}

/**
 * A rule entry's severity, whether it is written as `2` or as `[2, options]`.
 */
function severityOf(entry: unknown): unknown {
    return Array.isArray(entry) ? entry[0] : entry;
}

describe('RISK-pkg-eslintcfg-01 the wrapper appends no rules block', () => {
    it.each(wrappers().map(({ name, file }) => [name, file] as const))(
        '%s spreads the factory without appending rules',
        (_name, file) => {
            expect(withoutComments(read(file))).not.toMatch(RULES_PROPERTY);
        }
    );

    it('the root appends only the sanctioned .agents console exception', () => {
        const stripped = withoutComments(read('eslint.config.js'));
        const agentIndex = stripped.indexOf(AGENT_GLOB);
        expect(agentIndex).toBeGreaterThan(-1);

        const openIndex = stripped.lastIndexOf('{', agentIndex);
        const block = balanced(stripped, openIndex);
        // The exception is exactly the console allowance, scoped to the agent scripts.
        expect(block).toMatch(RULES_PROPERTY);
        expect(block).toContain("'no-console': 'off'");

        // Everything outside that one block still declares no rules.
        const outside = stripped.slice(0, openIndex) + stripped.slice(openIndex + block.length + 2);
        expect(outside).not.toMatch(RULES_PROPERTY);
    });
});

describe('RISK-pkg-eslintcfg-02 no enabled rule resolves to warn', () => {
    it(
        'every rule resolved for a package source file is off or error',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            const rules = await resolvedRules('packages/eslint-config', 'src/index.ts');
            expect(Object.keys(rules).length).toBeGreaterThan(0);

            for (const [ruleId, entry] of Object.entries(rules)) {
                const severity = severityOf(entry);
                expect([0, 2], `${ruleId} resolved to ${String(severity)}`).toContain(severity);
            }
        }
    );

    it(
        'no-console still gates an app source file',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            // `src/index.ts` is the factory's documented console sink; a sibling source file is not.
            const rules = await resolvedRules('apps/test-pyramid', 'src/builder.ts');
            expect(severityOf(rules['no-console'])).toBe(2);
        }
    );
});

describe('RISK-pkg-eslintcfg-02 domain-hostile defaults stay off', () => {
    it(
        'keeps the documented off-list off in a package source file',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            const rules = await resolvedRules('packages/eslint-config', 'src/index.ts');

            for (const ruleId of [
                'no-magic-numbers',
                'sort-keys',
                'one-var',
                'no-ternary',
                'max-statements',
            ]) {
                expect(severityOf(rules[ruleId]), `${ruleId} is not off`).toBe(0);
            }
        }
    );
});

describe('RISK-pkg-eslintcfg-04 browser globals are declared for e2e callbacks', () => {
    it(
        'declares document for an app e2e spec',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            const globals = await resolvedGlobals(
                'apps/test-pyramid',
                'tests/e2e/boot-url.spec.ts'
            );

            expect(globals.document).toBe('readonly');
        }
    );
});

describe('RISK-pkg-eslintcfg-05 tool configs are exempt from the side-effect rule', () => {
    it(
        'turns the side-effect rule off for a root config',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            const rules = await resolvedRules('packages/ui', 'vitest.config.ts');

            expect(severityOf(rules['unicorn/no-top-level-side-effects'])).toBe(0);
        }
    );
});
