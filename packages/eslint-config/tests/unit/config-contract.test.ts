/**
 * RISK-pkg-eslintcfg-01 / RISK-pkg-eslintcfg-02 / RISK-pkg-eslintcfg-07 / RISK-pkg-eslintcfg-08 —
 * the published factory is the whole ruleset.
 *
 * Four silent gate holes, all mutation-only regressions on a correct tree:
 *  - RISK-pkg-eslintcfg-01: a consumer wrapper spreads the shared factory and appends its own
 *    `rules` block, so a rule the factory enables is off or downgraded for that member. The wrappers
 *    are read as text — importing an app config from `packages/**` is exactly what
 *    `.dependency-cruiser.mjs`'s `no-package-to-app` forbids.
 *  - RISK-pkg-eslintcfg-02: a preset bump or wrapper edit resolves an enabled rule to `warn`, and
 *    `eslint .` exits 0 on warnings, so the rule stops gating. The assertion asks ESLint for the
 *    resolved config rather than reading the raw preset object.
 *  - RISK-pkg-eslintcfg-07: the factory itself gives an enabled rule an options object beyond the
 *    documented `max-params` limit. The resolved severity stays `error`, so the flag-only loop above
 *    cannot see it; the factory source is read instead, because a preset default carries its own
 *    options and the resolved config cannot tell a factory override from a preset default.
 *  - RISK-pkg-eslintcfg-08: the third workspace tier, `tools/`, was never read, so a tool wrapper
 *    could append an unsanctioned `rules` block or resolve an enabled rule to `warn` unseen. The
 *    wrapper scan and the severity loop below now read `tools/` too; only the three wrappers'
 *    console block scoped to their own `src/` TypeScript is sanctioned, and a tool directory with
 *    no wrapper is a finding.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../..');

const QUOTES = new Set(['"', "'", '`']);

/**
 * Bracket characters that open and close a nested value in a rule entry.
 */
const OPEN_BRACKETS = '{[(';
const CLOSE_BRACKETS = '}])';

/**
 * The property the factory never takes and a consumer may only append.
 */
const RULES_PROPERTY = /(?<![\w$])rules\s*:/u;

/**
 * The one sanctioned appended `rules` block a tool wrapper may carry: `console` is a tool's output
 * channel, scoped to its own `src/` TypeScript.
 */
const TOOL_CONSOLE_FILES = "['src/**/*.ts']";
const TOOL_CONSOLE_RULES = "{ 'no-console': 'off' }";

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
 * Every app, package and tool that carries a wrapper, as `<group>/<name>` plus its file.
 */
function wrappers(): { readonly name: string; readonly file: string }[] {
    const found: { readonly name: string; readonly file: string }[] = [];

    for (const group of ['apps', 'packages', 'tools']) {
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
 * Every `tools/<name>` workspace member directory (a `package.json` marks a member), whether or not
 * it carries a wrapper: a missing wrapper is a finding, never a skip. `tools/dist/` is compiled
 * output, not a member.
 */
function toolMembers(): string[] {
    return readdirSync(path.join(ROOT, 'tools'), { withFileTypes: true })
        .filter(
            (entry) =>
                entry.isDirectory() &&
                existsSync(path.join(ROOT, 'tools', entry.name, 'package.json'))
        )
        .map((entry) => `tools/${entry.name}`);
}

/**
 * Every `apps/<name>` and `packages/<name>` directory, whether or not it carries a wrapper or a
 * `lint` script: a missing one is a finding, never a skip.
 */
function memberDirectories(): string[] {
    const found: string[] = [];

    for (const group of ['apps', 'packages']) {
        const entries = readdirSync(path.join(ROOT, group), { withFileTypes: true });
        for (const entry of entries) {
            if (entry.isDirectory()) {
                found.push(`${group}/${entry.name}`);
            }
        }
    }

    return found;
}

/**
 * Whether `<member>/package.json` declares a `lint` script. A missing or unparseable manifest has
 * no `lint` script, so the caller lists the directory as a finding rather than throwing.
 */
function hasLintScript(member: string): boolean {
    if (!existsSync(path.join(ROOT, member, 'package.json'))) {
        return false;
    }

    let manifest: unknown;
    try {
        manifest = JSON.parse(read(`${member}/package.json`));
    } catch {
        return false;
    }

    return (
        isRecord(manifest) &&
        isRecord(manifest.scripts) &&
        typeof manifest.scripts.lint === 'string'
    );
}

/**
 * The top-level properties of an object body, as trimmed `key` / `value` pairs.
 */
function propertiesOf(body: string): { readonly key: string; readonly value: string }[] {
    return splitTopLevel(body).map((entry) => {
        const colon = topLevelColon(entry);

        return {
            key: entry.slice(0, colon).trim(),
            value: entry.slice(colon + 1).trim(),
        };
    });
}

/**
 * Whether `block` is exactly the tool console allowance the three wrappers carry, and nothing else.
 */
function isToolConsoleBlock(block: string): boolean {
    const properties = propertiesOf(block);

    return (
        properties.length === 2 &&
        properties.some(({ key, value }) => key === 'files' && value === TOOL_CONSOLE_FILES) &&
        properties.some(({ key, value }) => key === 'rules' && value === TOOL_CONSOLE_RULES)
    );
}

/**
 * `source` with every sanctioned tool console block removed. Any other `rules` block is left in
 * place, so the caller's `RULES_PROPERTY` assertion still sees it.
 */
function withoutToolConsoleBlocks(source: string): string {
    let remaining = source;
    let match = RULES_PROPERTY.exec(remaining);

    while (match !== null) {
        const openIndex = remaining.lastIndexOf('{', match.index);
        const block = balanced(remaining, openIndex);

        if (!isToolConsoleBlock(block)) {
            return remaining;
        }

        remaining = remaining.slice(0, openIndex) + remaining.slice(openIndex + block.length + 2);
        match = RULES_PROPERTY.exec(remaining);
    }

    return remaining;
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

/**
 * Every `rules:` property in the factory source, matched globally so each block is read.
 */
const RULES_PROPERTY_ALL = /(?<![\w$])rules\s*:/gu;

/**
 * The one rule allowed to carry an options object, and the exact tuple it must carry.
 */
const ALLOWED_OPTION_RULE = '@typescript-eslint/max-params';
const ALLOWED_OPTION_VALUE = "['error',{max:5}]";

/**
 * A rule key quoted with single quotes, double quotes or backticks.
 */
const QUOTED_KEY = /^(?<quote>['"`])(?<key>.+?)\k<quote>$/u;

/**
 * A plain severity string, which a rule entry may carry instead of an array.
 */
const PLAIN_SEVERITIES = new Set(["'off'", '"off"', "'error'", '"error"']);

/**
 * Index of the first `:` outside any string or bracket pair, or `-1` when the entry has none.
 */
function topLevelColon(entry: string): number {
    let depth = 0;
    let index = 0;

    while (index < entry.length) {
        const character = entry[index];

        if (QUOTES.has(character)) {
            index += 1;
            while (index < entry.length && entry[index] !== character) {
                index += entry[index] === '\\' ? 2 : 1;
            }
        } else if (OPEN_BRACKETS.includes(character)) {
            depth += 1;
        } else if (CLOSE_BRACKETS.includes(character)) {
            depth -= 1;
        } else if (character === ':' && depth === 0) {
            return index;
        }

        index += 1;
    }

    return -1;
}

/**
 * The top-level comma-separated entries of an object body, trimmed, with empties dropped.
 */
function splitTopLevel(body: string): string[] {
    const entries: string[] = [];
    let depth = 0;
    let start = 0;
    let index = 0;

    while (index < body.length) {
        const character = body[index];

        if (QUOTES.has(character)) {
            index += 1;
            while (index < body.length && body[index] !== character) {
                index += body[index] === '\\' ? 2 : 1;
            }
        } else if (OPEN_BRACKETS.includes(character)) {
            depth += 1;
        } else if (CLOSE_BRACKETS.includes(character)) {
            depth -= 1;
        } else if (character === ',' && depth === 0) {
            entries.push(body.slice(start, index).trim());
            start = index + 1;
        }

        index += 1;
    }

    entries.push(body.slice(start).trim());

    return entries.filter((entry) => entry.length > 0);
}

/**
 * The rule ids whose factory entry is an array other than the documented `max-params` tuple.
 *
 * Fails closed on a shape the simple literal scanner cannot read (a spread, a computed key or an
 * unexpected value), so a rules block that grows beyond this factory's current shape throws rather
 * than passing with the array check skipped.
 */
function factoryRuleOptionViolations(): string[] {
    const source = withoutComments(read('packages/eslint-config/src/index.ts'));
    const violations: string[] = [];
    let blocks = 0;

    RULES_PROPERTY_ALL.lastIndex = 0;
    let match = RULES_PROPERTY_ALL.exec(source);

    while (match !== null) {
        const openIndex = source.indexOf('{', match.index + match[0].length);
        if (openIndex === -1) {
            throw new Error(`a rules property has no block: ${match[0]}`);
        }

        blocks += 1;

        const entries = splitTopLevel(balanced(source, openIndex));

        for (const entry of entries) {
            if (entry.startsWith('...')) {
                throw new Error(`unreadable spread in a rules block: ${entry}`);
            }

            const colon = topLevelColon(entry);
            if (colon === -1) {
                throw new Error(`unreadable rule entry: ${entry}`);
            }

            const key = entry.slice(0, colon).trim();
            const value = entry.slice(colon + 1).trim();
            const quoted = QUOTED_KEY.exec(key);
            const ruleId = quoted?.groups?.key;
            if (ruleId === undefined) {
                throw new Error(`unreadable (computed?) rule key: ${entry}`);
            }

            if (value.startsWith('[')) {
                const normalized = value.replaceAll(/\s+/gu, '');
                if (ruleId !== ALLOWED_OPTION_RULE || normalized !== ALLOWED_OPTION_VALUE) {
                    violations.push(ruleId);
                }
                continue;
            }

            if (!PLAIN_SEVERITIES.has(value)) {
                throw new Error(`unreadable rule value for ${ruleId}: ${value}`);
            }
        }

        match = RULES_PROPERTY_ALL.exec(source);
    }

    if (blocks === 0) {
        throw new Error('no rules block found in the factory source');
    }

    return violations;
}

describe('RISK-pkg-eslintcfg-01 the wrapper appends no rules block', () => {
    it.each(wrappers().map(({ name, file }) => [name, file] as const))(
        '%s spreads the factory without appending rules',
        (_name, file) => {
            const stripped = withoutComments(read(file));
            // A tool carries one sanctioned console block; nothing else may declare rules.
            const remaining = file.startsWith('tools/')
                ? withoutToolConsoleBlocks(stripped)
                : stripped;

            expect(remaining).not.toMatch(RULES_PROPERTY);
        }
    );

    it('the root appends no rules block', () => {
        const stripped = withoutComments(read('eslint.config.js'));

        expect(stripped).not.toMatch(RULES_PROPERTY);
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

    it(
        'keeps a type-checked rule for an app source file',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            // A type-checked rule resolves only through the `src/**/*.ts` block's
            // `tseslint.configs.all` extends; the severity loop above iterates only the rules that
            // still resolve, so it stays green when that extends is deleted.
            const rules = await resolvedRules('apps/test-pyramid', 'src/builder.ts');
            expect(severityOf(rules['@typescript-eslint/no-floating-promises'])).toBe(2);
        }
    );
});

describe('RISK-pkg-eslintcfg-08 the tools tier is read by the contract tier', () => {
    it('every tool directory carries a wrapper', () => {
        const missing = toolMembers().filter(
            (member) =>
                !existsSync(path.join(ROOT, member, 'eslint.config.js')) || !hasLintScript(member)
        );

        expect(missing).toStrictEqual([]);
    });

    it(
        'every rule resolved for a tool source file is off or error',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            for (const member of toolMembers()) {
                const rules = await resolvedRules(member, 'src/index.ts');
                expect(Object.keys(rules).length, `${member} resolved no rules`).toBeGreaterThan(0);

                for (const [ruleId, entry] of Object.entries(rules)) {
                    const severity = severityOf(entry);
                    expect(
                        [0, 2],
                        `${member}: ${ruleId} resolved to ${String(severity)}`
                    ).toContain(severity);
                }
            }
        }
    );
});

describe('RISK-pkg-eslintcfg-11 every app and package carries a wrapper', () => {
    /**
     * `packages/typescript-config` is the one documented exception: it carries no wrapper and no
     * `lint` script because `@repo/eslint-config` and `@repo/test-config` both dev-depend on it, so
     * the reverse devDependency closes a workspace task cycle and `pnpm -r typecheck`/`lint` refuse
     * to run (`agent_memory/monorepo.md`, "`@repo/typescript-config` owns the compiler options").
     */
    const allowed = new Set(['packages/typescript-config']);

    it('every app and package carries a wrapper and a lint script', () => {
        const missing = memberDirectories().filter(
            (member) =>
                !allowed.has(member) &&
                (!existsSync(path.join(ROOT, member, 'eslint.config.js')) || !hasLintScript(member))
        );

        expect(missing).toStrictEqual([]);
    });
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

    it(
        'turns the side-effect rule off for a nested script config and keeps the typed preset',
        { timeout: ESLINT_RESOLVE_TIMEOUT_MS },
        async () => {
            const rules = await resolvedRules('packages/fonts', 'scripts/tsdown.config.ts');

            expect(severityOf(rules['unicorn/no-top-level-side-effects'])).toBe(0);
            // A rule from `typescript-eslint`'s typed preset only resolves with a project attached.
            expect(severityOf(rules['@typescript-eslint/no-floating-promises'])).toBe(2);
        }
    );
});

describe('RISK-pkg-eslintcfg-07 the factory hand-tunes no rule options', () => {
    it('every array-valued rule is the documented max-params limit', () => {
        expect(factoryRuleOptionViolations()).toStrictEqual([]);
    });
});
