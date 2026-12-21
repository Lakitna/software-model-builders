/**
 * Local JSONC tsconfig reader for the config-contract tier.
 *
 * `typescript@7` no longer exposes the classic compiler API at its root export, so the tier parses
 * the JSONC files itself and resolves the `extends` chain here. The semantics the tests assert are
 * the inherited ones: a child's `compilerOptions` keys replace the base's key by key.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const PRESET_PACKAGE = '@repo/harness-typescript-config/';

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

const resolveExtendsPath = (fromFile: string, specifier: string): string => {
    if (specifier.startsWith('.')) {
        return path.resolve(path.dirname(fromFile), specifier);
    }
    if (specifier.startsWith(PRESET_PACKAGE)) {
        return path.join(
            ROOT,
            'harness',
            'typescript-config',
            specifier.slice(PRESET_PACKAGE.length)
        );
    }
    throw new Error(`${fromFile}: unsupported extends target ${specifier}`);
};

const resolveOptions = (
    file: string,
    label: string,
    seen: Set<string>
): Record<string, unknown> => {
    if (seen.has(file)) {
        throw new Error(`${label}: cyclic extends chain`);
    }
    seen.add(file);
    const config = readConfig(file, label);
    const own = isRecord(config.compilerOptions) ? config.compilerOptions : {};
    const extendsField = config.extends;
    const bases: string[] = [];
    if (typeof extendsField === 'string') {
        bases.push(extendsField);
    } else if (Array.isArray(extendsField)) {
        for (const entry of extendsField) {
            if (typeof entry === 'string') {
                bases.push(entry);
            }
        }
    }
    const layers: Record<string, unknown>[] = [];
    for (const base of bases) {
        const baseFile = resolveExtendsPath(file, base);
        layers.push(resolveOptions(baseFile, baseFile, seen));
    }
    layers.push(own);
    const merged: Record<string, unknown> = {};
    for (const layer of layers) {
        Object.assign(merged, layer);
    }

    return merged;
};

export const resolveConfig = (file: string): { options: Record<string, unknown> } => ({
    options: resolveOptions(file, file, new Set()),
});

export const libNames = (options: Record<string, unknown>): readonly string[] => {
    const { lib } = options;
    if (!Array.isArray(lib)) {
        return [];
    }

    return lib.map((entry) => `lib.${String(entry).toLowerCase()}.d.ts`);
};
