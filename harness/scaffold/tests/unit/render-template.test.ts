/**
The generic template renderer: it walks a template directory, substitutes placeholders in paths and
contents, formats each rendered file, validates the result and writes to the target. Nothing here
knows a product, an app path or a bundle name.
*/
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
    collectTemplateProblems,
    formatTemplate,
    PLACEHOLDER,
    renderTemplateDirectory,
    writeRenderedTemplates,
} from '../../src/index';

const roots: string[] = [];

async function tempRoot(): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'harness-scaffold-'));
    roots.push(root);
    return root;
}

async function writeTemplate(root: string, relativePath: string, content: string): Promise<void> {
    const file = path.join(root, 'template', relativePath);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
}

const passthrough = (_filePath: string, content: string): string => content;

afterEach(async () => {
    for (const root of roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('RISK-harness-scaffold-01 a template render problem reaches the disk', () => {
    it('walks nested templates, strips .tmpl and substitutes placeholders in paths and content', async () => {
        const root = await tempRoot();
        await writeTemplate(root, 'src/__NAME__.ts.tmpl', 'export const name = "__NAME__";\n');
        await writeTemplate(root, 'package.json.tmpl', '{ "name": "__NAME__" }\n');

        const { files, problems } = await renderTemplateDirectory({
            templateDirectory: path.join(root, 'template'),
            targetDirectory: path.join(root, 'target'),
            substitutions: { __NAME__: 'alpha' },
            format: passthrough,
        });

        expect(problems).toEqual([]);
        expect(
            files
                .map((file) => ({
                    relative: path.relative(path.join(root, 'target'), file.target),
                    content: file.content,
                }))
                .toSorted((left, right) => left.relative.localeCompare(right.relative))
        ).toEqual([
            { relative: path.join('package.json'), content: '{ "name": "alpha" }\n' },
            { relative: path.join('src', 'alpha.ts'), content: 'export const name = "alpha";\n' },
        ]);
        expect(existsSync(path.join(root, 'target'))).toBe(false);
    });

    it('reports unknown placeholders, unresolved tokens, a malformed package.json and a formatter error', async () => {
        const root = await tempRoot();
        await writeTemplate(root, 'unknown.txt.tmpl', '__UNKNOWN__\n');
        await writeTemplate(root, 'leftover.txt.tmpl', '__LEFT__\n');
        await writeTemplate(root, 'package.json.tmpl', '{');
        await writeTemplate(root, 'broken.ts.tmpl', 'const broken = ;\n');

        const { problems } = await renderTemplateDirectory({
            templateDirectory: path.join(root, 'template'),
            targetDirectory: path.join(root, 'target'),
            substitutions: { __LEFT__: '__STILL_LEFT__' },
            format: (filePath, content) => {
                if (filePath.endsWith('broken.ts')) {
                    throw new Error('formatter refused');
                }
                return content;
            },
        });

        expect(problems).toContainEqual(
            expect.stringContaining('unknown.txt: unknown placeholder __UNKNOWN__')
        );
        expect(problems).toContainEqual(
            expect.stringContaining('leftover.txt: unresolved __STILL_LEFT__')
        );
        expect(problems).toContainEqual(expect.stringContaining('package.json:'));
        expect(problems).toContainEqual(expect.stringContaining('broken.ts: formatter refused'));
    });

    it('reports an unresolved token left in a target path', async () => {
        const root = await tempRoot();
        await writeTemplate(root, '__UNKNOWN__/file.txt.tmpl', 'content\n');
        await writeTemplate(root, '__NAME__/__LEFT__.txt.tmpl', 'content\n');

        const { files, problems } = await renderTemplateDirectory({
            templateDirectory: path.join(root, 'template'),
            targetDirectory: path.join(root, 'target'),
            substitutions: { __NAME__: 'alpha', __LEFT__: '__STILL_LEFT__' },
            format: passthrough,
        });

        expect(problems).toContainEqual(
            expect.stringContaining(
                `${path.join('__UNKNOWN__', 'file.txt')}: unresolved __UNKNOWN__ in target path`
            )
        );
        expect(problems).toContainEqual(
            expect.stringContaining(
                `${path.join('alpha', '__STILL_LEFT__.txt')}: unresolved __STILL_LEFT__ in target path`
            )
        );
        expect(files).toHaveLength(2);
    });

    it('collects a leftover placeholder and a malformed package.json for one rendered file', () => {
        const problems: string[] = [];

        collectTemplateProblems('package.json', '{ "__TOKEN__": ', problems);
        collectTemplateProblems('clean.txt', 'no placeholders', problems);

        expect(problems.length).toBeGreaterThanOrEqual(2);
        expect(problems[0]).toContain('unresolved __TOKEN__');
        expect(problems.some((problem) => problem.startsWith('package.json:'))).toBe(true);
        expect(problems.some((problem) => problem.startsWith('clean.txt'))).toBe(false);
        expect(new RegExp(PLACEHOLDER.source, 'u').test('__TOKEN__')).toBe(true);
    });
});

describe('RISK-harness-scaffold-02 a rendered template is written to its target', () => {
    it('creates missing parent directories and writes every rendered file', async () => {
        const root = await tempRoot();
        const files = [
            { target: path.join(root, 'target', 'deep', 'nested', 'file.txt'), content: 'one' },
            { target: path.join(root, 'target', 'other.txt'), content: 'two' },
        ];

        await writeRenderedTemplates(files);

        expect(await readFile(files[0].target, 'utf8')).toBe('one');
        expect(await readFile(files[1].target, 'utf8')).toBe('two');
    });
});

describe('RISK-harness-scaffold-03 a rendered file is not formatted as its target type', () => {
    it('formats one rendered file through the repository oxfmt CLI', () => {
        const formatted = formatTemplate('probe.ts', 'const x={a:1}\n');

        expect(formatted).toContain('const x = { a: 1 };');
    });

    it('throws on a non-zero oxfmt exit and selects the parser from the target path', () => {
        expect(() => formatTemplate('probe.ts', 'const broken = ;\n')).toThrow(
            /Unexpected token[\s\S]*probe\.ts/u
        );
        expect(formatTemplate('probe.css', '.a{color:red}\n')).toContain('color: red;');
    });
});
