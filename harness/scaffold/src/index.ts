/**
Generic template rendering: walk a template directory, substitute placeholders in file contents and
paths, format each rendered file through the repository's oxfmt CLI, validate the result and write
it to a target directory. Nothing here knows a product, an app path or a bundle name.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

/**
Placeholders a template substitutes: `__TOKEN__` with an uppercase first character. Anything left
of this shape after substitution is a typo in a template or a missing entry in `substitutions`.
*/
export const PLACEHOLDER = /__[A-Z][A-Z\d_]*__/gu;

/**
One rendered template file, held in memory until the caller decides to write it.
*/
export interface RenderedTemplate {
    readonly content: string;
    readonly target: string;
}

/**
The repository's `oxfmt` CLI, resolved from its manifest so a rendered file is formatted through
the same formatter and config `format:check` runs.
*/
const require = createRequire(import.meta.url);
const OXFMT_BIN = path.join(path.dirname(require.resolve('oxfmt/package.json')), 'bin/oxfmt');

/**
Format one rendered file through the repository's oxfmt CLI in stdin mode, run from the current
working directory so it resolves the repository's `.oxfmtrc.json` and its overrides exactly as
`format:check` does. A malformed config or unparsable source exits non-zero and throws, leaving the
caller to refuse before writing anything.
*/
export function formatTemplate(filePath: string, content: string): string {
    const result = spawnSync(
        process.execPath,
        [OXFMT_BIN, '--stdin-filepath', filePath.split(path.sep).join('/')],
        { input: content, encoding: 'utf8' }
    );
    if (result.status !== 0) {
        throw new Error(result.stderr.trim() || `oxfmt exited with ${String(result.status)}`);
    }
    return result.stdout;
}

/**
Reject a rendered template before it can be written: an unresolved placeholder or a `package.json`
that no longer parses is a broken target, and both are invisible until much later.
*/
export function collectTemplateProblems(
    relativePath: string,
    content: string,
    problems: string[]
): void {
    const leftover = content.match(PLACEHOLDER);
    if (leftover !== null) {
        problems.push(`${relativePath}: unresolved ${[...new Set(leftover)].join(', ')}`);
    }
    if (path.basename(relativePath) === 'package.json') {
        // Only this one is strict JSON; a tsconfig is JSONC and carries comments.
        try {
            JSON.parse(content);
        } catch (error) {
            problems.push(`${relativePath}: ${errorMessage(error)}`);
        }
    }
}

/**
Every file under a template directory, recursively, as paths relative to that directory.
*/
export async function listTemplateFiles(directory: string, prefix = ''): Promise<string[]> {
    const entries = await readdir(path.join(directory, prefix), { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
        const relativePath = path.join(prefix, entry.name);
        files.push(
            ...(entry.isDirectory()
                ? await listTemplateFiles(directory, relativePath)
                : [relativePath])
        );
    }
    return files;
}

/**
Options for {@link renderTemplateDirectory}.
*/
export interface RenderTemplateOptions {
    readonly templateDirectory: string;
    readonly targetDirectory: string;
    readonly substitutions: Readonly<Record<string, string>>;
    /**
    Formatter applied to each rendered file; defaults to {@link formatTemplate}.
    */
    readonly format?: (filePath: string, content: string) => string;
}

/**
The rendered files and every problem found while rendering them.
*/
export interface TemplateRenderResult {
    readonly files: readonly RenderedTemplate[];
    readonly problems: readonly string[];
}

/**
Render every template file into memory. A `.tmpl` suffix is stripped from the target path, every
placeholder is substituted in both the path and the content, each rendered file is formatted, and
unresolved tokens, unknown placeholders, format errors and an unparsable `package.json` are
collected as problems rather than thrown. The caller refuses on a non-empty `problems` list before
writing anything.
*/
export async function renderTemplateDirectory(
    options: RenderTemplateOptions
): Promise<TemplateRenderResult> {
    const { templateDirectory, targetDirectory, substitutions } = options;
    const format = options.format ?? formatTemplate;
    const files: RenderedTemplate[] = [];
    const problems: string[] = [];
    const templateFiles = await listTemplateFiles(templateDirectory);
    for (const relativePath of templateFiles) {
        const source = path.join(templateDirectory, relativePath);
        const targetRelative = substitute(relativePath.replace(/\.tmpl$/u, ''), substitutions);
        const pathLeftover = targetRelative.match(PLACEHOLDER);
        if (pathLeftover !== null) {
            problems.push(
                `${targetRelative}: unresolved ${[...new Set(pathLeftover)].join(', ')} in target path`
            );
        }
        let content = await readFile(source, 'utf8');
        const matches = content.match(PLACEHOLDER);
        if (matches !== null) {
            for (const token of new Set(matches)) {
                if (!Object.hasOwn(substitutions, token)) {
                    problems.push(`${targetRelative}: unknown placeholder ${token}`);
                }
            }
        }
        for (const [placeholder, value] of Object.entries(substitutions)) {
            content = content.split(placeholder).join(value);
        }
        const absoluteTarget = path.join(targetDirectory, targetRelative);
        try {
            content = format(absoluteTarget, content);
        } catch (error) {
            problems.push(`${targetRelative}: ${errorMessage(error)}`);
        }
        collectTemplateProblems(targetRelative, content, problems);
        files.push({ content, target: absoluteTarget });
    }
    return { files, problems };
}

/**
Write every rendered file to its target, creating missing parent directories.
*/
export async function writeRenderedTemplates(files: readonly RenderedTemplate[]): Promise<void> {
    for (const file of files) {
        await mkdir(path.dirname(file.target), { recursive: true });
        await writeFile(file.target, file.content);
    }
}

function substitute(text: string, substitutions: Readonly<Record<string, string>>): string {
    let result = text;
    for (const [placeholder, value] of Object.entries(substitutions)) {
        result = result.split(placeholder).join(value);
    }
    return result;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
