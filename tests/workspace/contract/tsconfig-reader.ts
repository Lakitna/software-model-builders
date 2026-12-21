/**
 * Local JSONC tsconfig reader for the product-side config-contract tier.
 *
 * `typescript@7` no longer exposes the classic compiler API at its root export, so the tier parses
 * the JSONC files itself. The consumer tests read file-local keys; the inherited-chain assertions
 * live with the harness preset contract.
 */
import { readFileSync } from 'node:fs';

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const copyString = (source: string, start: number): { text: string; next: number } => {
    let index = start + 1;
    while (index < source.length) {
        const char = source[index];
        index += 1;
        if (char === '\\') {
            index += 1;
            continue;
        }
        if (char === '"') {
            break;
        }
    }

    return { text: source.slice(start, index), next: index };
};

const stripComments = (source: string): string => {
    let output = '';
    let index = 0;
    while (index < source.length) {
        const char = source[index];
        const next = source[index + 1];
        if (char === '"') {
            const { text, next: after } = copyString(source, index);
            output += text;
            index = after;
            continue;
        }
        if (char === '/' && next === '/') {
            index += 2;
            while (index < source.length && source[index] !== '\n' && source[index] !== '\r') {
                index += 1;
            }
            continue;
        }
        if (char === '/' && next === '*') {
            const end = source.indexOf('*/', index + 2);
            if (end === -1) {
                throw new Error('unterminated block comment');
            }
            index = end + 2;
            continue;
        }
        output += char;
        index += 1;
    }

    return output;
};

const stripTrailingCommas = (source: string): string => {
    let output = '';
    let index = 0;
    while (index < source.length) {
        const char = source[index];
        if (char === '"') {
            const { text, next } = copyString(source, index);
            output += text;
            index = next;
            continue;
        }
        if (char === ',') {
            let lookahead = index + 1;
            while (lookahead < source.length && /\s/u.test(source[lookahead])) {
                lookahead += 1;
            }
            if (source[lookahead] === '}' || source[lookahead] === ']') {
                index += 1;
                continue;
            }
        }
        output += char;
        index += 1;
    }

    return output;
};

const parseJsonc = (source: string, label: string): unknown => {
    try {
        return JSON.parse(stripTrailingCommas(stripComments(source)));
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`${label}: ${message}`, { cause: error });
    }
};

export const readConfig = (file: string, label: string = file): Record<string, unknown> => {
    const config = parseJsonc(readFileSync(file, 'utf8'), label);
    if (!isRecord(config)) {
        throw new Error(`${label}: config is not an object`);
    }

    return config;
};
