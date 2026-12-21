/**
 * The workspace's one portable, category-first strict oxlint config factory.
 *
 * The base contract is deliberately repo-agnostic: every non-nursery category is `error` and
 * `nursery` is `off`, the plugin namespaces are explicit, `complexity` is capped at 20 and the
 * core `max-params` rule at 5. Everything that names a consuming workspace's directories, rule
 * exceptions or ignore patterns comes from the caller, so the same factory can be reused outside
 * the workspace.
 */
export type OxlintRuleSeverity = 'off' | 'warn' | 'error';

/**
 * The rule namespaces enabled globally. `nursery` is never a plugin and stays off through the
 * category switch.
 */
export type OxlintPlugin =
    | 'eslint'
    | 'typescript'
    | 'unicorn'
    | 'oxc'
    | 'import'
    | 'promise'
    | 'node'
    | 'vitest';

export type OxlintCategory =
    | 'correctness'
    | 'suspicious'
    | 'pedantic'
    | 'perf'
    | 'style'
    | 'restriction'
    | 'nursery';

/**
 * A caller's override block. The base contract carries the two option-bearing rules; a caller's
 * overrides and exceptions are severities only.
 */
export interface OxlintRuleOverride {
    readonly files: string[];
    readonly excludeFiles?: string[];
    readonly rules?: Record<string, OxlintRuleSeverity>;
    readonly plugins?: OxlintPlugin[];
    readonly globals?: Record<string, 'readonly' | 'writable' | 'off'>;
    readonly env?: Record<string, boolean>;
}

export interface StrictConfigOptions {
    // Extra ignore patterns, appended to the caller's list.
    readonly ignores?: readonly string[];
    // Extra rule entries merged over the base `complexity` and `max-params` limits.
    readonly rules?: Readonly<Record<string, OxlintRuleSeverity>>;
    // Extra overrides appended after the caller's options are applied.
    readonly overrides?: readonly OxlintRuleOverride[];
    // Linter options passed through to the config (for example `{ typeAware: true }`).
    readonly options?: {
        readonly typeAware?: boolean;
        readonly reportUnusedDisableDirectives?: OxlintRuleSeverity;
    };
}

const BASE_CATEGORIES: Record<OxlintCategory, OxlintRuleSeverity> = {
    correctness: 'error',
    suspicious: 'error',
    pedantic: 'error',
    perf: 'error',
    style: 'error',
    restriction: 'error',
    nursery: 'off',
};

const BASE_PLUGINS: OxlintPlugin[] = ['eslint', 'typescript', 'unicorn', 'oxc'];

const COMPLEXITY_LIMIT = 20;
const MAX_PARAMS_LIMIT = 5;

const BASE_RULES: Record<string, OxlintRuleSeverity | [OxlintRuleSeverity, { max: number }]> = {
    complexity: ['error', { max: COMPLEXITY_LIMIT }],
    'max-params': ['error', { max: MAX_PARAMS_LIMIT }],
};

/**
 * Build the shared strict oxlint config for one consumer.
 */
export function strictConfig(options: StrictConfigOptions = {}) {
    const rules = {
        complexity: BASE_RULES.complexity,
        'max-params': BASE_RULES['max-params'],
    };
    return {
        categories: {
            correctness: BASE_CATEGORIES.correctness,
            suspicious: BASE_CATEGORIES.suspicious,
            pedantic: BASE_CATEGORIES.pedantic,
            perf: BASE_CATEGORIES.perf,
            style: BASE_CATEGORIES.style,
            restriction: BASE_CATEGORIES.restriction,
            nursery: BASE_CATEGORIES.nursery,
        },
        plugins: [...BASE_PLUGINS],
        rules: Object.assign(rules, options.rules),
        ignorePatterns: [...(options.ignores ?? [])],
        options: structuredClone(options.options ?? {}),
        overrides: (options.overrides ?? []).map((override) =>
            Object.assign(structuredClone(override), {
                files: [...override.files],
            })
        ),
    };
}
