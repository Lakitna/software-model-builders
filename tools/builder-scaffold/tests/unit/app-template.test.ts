/**
 * RISK-82 — the scaffold emits the current pattern, not last month's.
 *
 * The template fell behind two gates (it inlined `compilerOptions`, and had no shared shell spec) so
 * a freshly scaffolded builder failed `pnpm test` before anyone touched it. These assertions make
 * the template itself the thing under test, so the next standardisation pass cannot skip it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { isRecord, readConfig } from '../../../../tests/workspace/contract/tsconfig-reader';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const TEMPLATE = path.join(ROOT, 'tools', 'builder-scaffold', 'template-builder');
const PRESET = '@repo/harness-typescript-config/browser-app.json';

const commentStripped = (source: string): string =>
    source
        .replaceAll(/\/\*[\s\S]*?\*\//gu, ' ')
        .replaceAll(/(?<prefix>^|[^:])\/\/.*$/gmu, '$<prefix>');

const IMPORT_STATEMENT =
    /\bimport\s+(?:type\s+)?[\w*\s,{}]+?\s+from\s+['"](?<specifier>[^'"]+)['"]/gu;

const isKitImport = (source: string): boolean => {
    for (const statement of commentStripped(source).matchAll(IMPORT_STATEMENT)) {
        const { groups } = statement;
        if (groups === undefined || groups.specifier !== '@repo/ui') {
            continue;
        }
        const open = statement[0].indexOf('{');
        const close = statement[0].lastIndexOf('}');
        if (
            open !== -1 &&
            close > open &&
            /\bcreateCanvasPointer\b/u.test(statement[0].slice(open + 1, close))
        ) {
            return true;
        }
    }

    return false;
};

const valueImportsFrom = (source: string, specifier: string, binding: string): boolean => {
    for (const statement of commentStripped(source).matchAll(IMPORT_STATEMENT)) {
        const { groups } = statement;
        if (groups === undefined || groups.specifier !== specifier) {
            continue;
        }
        if (/^\s*import\s+type\b/u.test(statement[0])) {
            continue;
        }
        const open = statement[0].indexOf('{');
        const close = statement[0].lastIndexOf('}');
        if (open === -1 || close <= open) {
            continue;
        }
        const entries = statement[0]
            .slice(open + 1, close)
            .split(',')
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0);
        const bindsValue = entries.some(
            (entry) => !/^type\s+/u.test(entry) && entry.split(/\s+as\s+/u, 1)[0].trim() === binding
        );
        if (bindsValue) {
            return true;
        }
    }

    return false;
};

const hasHandBuiltPressDispatch = (source: string): boolean =>
    /addEventListener\s*\(\s*['"]pointerdown['"]/u.test(commentStripped(source));

const callsKitWithEmptyCandidates = (source: string): boolean => {
    const code = commentStripped(source);
    return code.includes('createCanvasPointer({') && code.includes('candidates: []');
};

const wiresScaffoldPointer = (source: string): boolean => {
    const code = commentStripped(source);
    return (
        code.includes("from './editor/pointer'") &&
        code.includes('createScaffoldPointer(') &&
        code.includes('pointer.attach()')
    );
};

const read = (relative: string): string => readFileSync(path.join(TEMPLATE, relative), 'utf8');

const readJson = (relative: string): Record<string, unknown> =>
    readConfig(path.join(TEMPLATE, relative), relative);

describe('RISK-82 the scaffold follows the current app pattern', () => {
    it('emits the shared tsconfig chain', () => {
        const root = readJson('tsconfig.json.tmpl');
        const tests = readJson('tests/tsconfig.json.tmpl');

        expect(root.extends).toBe(PRESET);
        expect(root.compilerOptions).toBeUndefined();
        expect(tests.extends).toBe(PRESET);
        const testOptions = isRecord(tests.compilerOptions) ? tests.compilerOptions : undefined;
        expect(testOptions === undefined ? undefined : testOptions.types).toEqual(['node']);
    });

    it('registers the shared shell suite', () => {
        const spec = path.join(TEMPLATE, 'tests', 'e2e', 'shell.spec.ts.tmpl');

        expect(existsSync(spec), 'tests/e2e/shell.spec.ts.tmpl is missing').toBe(true);
        expect(readFileSync(spec, 'utf8')).toContain('describeShellFrame(');
    });

    it('declares identity in app-meta and boots through the shared entry', () => {
        expect(existsSync(path.join(TEMPLATE, 'src', 'app-meta.ts.tmpl'))).toBe(true);
        expect(read('src/builder.ts.tmpl')).toContain('defineBuilderManifest');
        expect(read('src/builder.ts.tmpl')).toContain('APP_META');
        expect(read('src/index.ts.tmpl')).toContain('createBuilderEntry');
        expect(read('tsdown.config.ts.tmpl')).toContain('APP_META.canvasId');
        expect(existsSync(path.join(TEMPLATE, 'src', 'export-panels.ts.tmpl'))).toBe(false);
    });

    it('typechecks with tsrs and declares tsrs instead of typescript', () => {
        const manifest = readJson('package.json.tmpl');
        const scripts = isRecord(manifest.scripts) ? manifest.scripts : {};
        const devDependencies = isRecord(manifest.devDependencies) ? manifest.devDependencies : {};

        for (const name of ['typecheck:src', 'typecheck:config', 'typecheck:tests']) {
            const command = scripts[name];

            expect(typeof command, `package.json.tmpl has no string ${name} script`).toBe('string');
            expect(String(command), `${name} invokes tsc`).not.toMatch(/\btsc\b/u);
            expect(String(command), `${name} does not invoke tsrs`).toMatch(/\btsrs\b/u);
        }
        expect(devDependencies.tsrs).toBe('catalog:');
        expect(devDependencies.typescript).toBeUndefined();
    });

    it('states the visual language in a vocabulary and seeds through the factory', () => {
        const vocabulary = path.join(TEMPLATE, 'src', 'vocabulary.ts.tmpl');

        expect(existsSync(vocabulary), 'src/vocabulary.ts.tmpl is missing').toBe(true);
        expect(readFileSync(vocabulary, 'utf8')).toContain('defineStyleVocabulary');

        const style = read('src/style.ts.tmpl');

        expect(style).toContain('defineStyle(');
        expect(style).toContain('CanvasTokens');
        expect(style).toContain('defineStyleRegistry');
        expect(style).toContain('requireStyleValidator');
        expect(
            valueImportsFrom(style, '@repo/styles', 'STYLE_COLORS'),
            'src/style.ts.tmpl does not value-import STYLE_COLORS from @repo/styles'
        ).toBe(true);
        expect(style, 'src/style.ts.tmpl hardcodes a canvas colour').not.toMatch(
            /\bbackground:\s*['"]#/u
        );
        expect(
            commentStripped(style),
            'src/style.ts.tmpl hardcodes a hex palette literal'
        ).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
        // The factory owns the assembly order; a seed that calls the assembler has bypassed it.
        expect(style).not.toContain('assembleStyle');
    });

    it('ships no module the manifest replaced', () => {
        for (const obsolete of ['export', 'url-state', 'validate']) {
            expect(
                existsSync(path.join(TEMPLATE, 'src', `${obsolete}.ts.tmpl`)),
                `src/${obsolete}.ts.tmpl should be gone`
            ).toBe(false);
        }
    });

    it('wires the canvas-pointer kit from @repo/ui into the generated editor', () => {
        const pointerFile = 'src/editor/pointer.ts.tmpl';
        const pointer = read(pointerFile);
        const builder = read('src/builder.ts.tmpl');

        expect(
            isKitImport(pointer),
            `${pointerFile} does not import createCanvasPointer from @repo/ui`
        ).toBe(true);
        expect(
            callsKitWithEmptyCandidates(pointer),
            `${pointerFile} does not call createCanvasPointer with an empty candidate list`
        ).toBe(true);
        expect(
            hasHandBuiltPressDispatch(pointer),
            `${pointerFile} hand-builds a pointerdown dispatch skeleton`
        ).toBe(false);
        expect(
            wiresScaffoldPointer(builder),
            'src/builder.ts.tmpl does not import createScaffoldPointer from ./editor/pointer and attach it'
        ).toBe(true);
    });

    it('annotates the playwright config so declaration emit stays local', () => {
        const config = read('playwright.config.ts.tmpl');

        expect(config).toMatch(/import type \{ PlaywrightTestConfig \} from '@playwright\/test';/u);
        expect(config).toContain('const config: PlaywrightTestConfig = defineBrowserTestConfig({');
        expect(config).toContain('export default config;');
    });

    it('rejects commented kit wiring, imports and a hand-built dispatch skeleton', () => {
        const commentedImport = `// import { createCanvasPointer } from '@repo/ui';\nimport { type EditableApp } from '@repo/ui';`;
        const deepImport = `import { createCanvasPointer } from '@repo/ui/canvas-pointer';`;
        const commentedCall = `// createCanvasPointer({ candidates: [] });\nexport function wire() {}`;
        const commentedCandidates = `const pointer = createCanvasPointer({\n  // candidates: [],\n});`;
        const commentedBuilder = `// import { createScaffoldPointer } from './editor/pointer';\n// createScaffoldPointer(canvas);\n// pointer.attach();`;
        const skeleton = `export function wire(canvas: HTMLElement) { canvas.addEventListener('pointerdown', () => {}); }`;

        expect(isKitImport(commentedImport)).toBe(false);
        expect(isKitImport(deepImport)).toBe(false);
        expect(callsKitWithEmptyCandidates(commentedCall)).toBe(false);
        expect(callsKitWithEmptyCandidates(commentedCandidates)).toBe(false);
        expect(wiresScaffoldPointer(commentedBuilder)).toBe(false);
        expect(hasHandBuiltPressDispatch(skeleton)).toBe(true);
    });
});

const FIXTURE_NAME = 'alpha';

/**
The substitutions `tools/builder-scaffold/src/builder-scaffold.ts` applies, carried here because the
script parses `process.argv` and scaffolds on import, so a package unit test may not import it.
*/
const SUBSTITUTIONS: Record<string, string> = {
    __APP_NAME__: FIXTURE_NAME,
    __APP_TITLE_LOWER__: 'alpha',
    __APP_TITLE__: 'Alpha',
    __BUNDLE_NAME__: `model-${FIXTURE_NAME}`,
    __PACKAGE_NAME__: `@repo/app-${FIXTURE_NAME}`,
    __PORT__: '8099',
    __DATE__: '2026-12-04',
};

const PLACEHOLDER = /__[A-Z][A-Z\d_]*__/gu;

const listTemplates = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const absolute = path.join(directory, entry.name);
        return entry.isDirectory() ? listTemplates(absolute) : [absolute];
    });

const templateFiles = listTemplates(TEMPLATE).map((absolute) => path.relative(TEMPLATE, absolute));

const render = (source: string): string => {
    let rendered = source;
    for (const [token, value] of Object.entries(SUBSTITUTIONS)) {
        rendered = rendered.split(token).join(value);
    }
    return rendered;
};

const requirementsRow = (section: string): string | undefined =>
    section.split('\n').find((line) => line.startsWith('| Requirements |'));

/*
Build the marker from parts: `verify:risks` scans every `.ts` under a member's `tests/`, and a
contiguous `REQ` citation is an error (see `agent_memory/tests.md`, "`verify:risks` has no
exemption list"), so the source must not carry one even though the rendered templates do.
*/
const requirementId = (...parts: string[]): string => ['REQ', ...parts].join('-');

describe('RISK-84 the scaffold templates render cleanly', () => {
    it('uses only the placeholders builder-scaffold substitutes', () => {
        const unknown: string[] = [];

        for (const relative of templateFiles) {
            for (const [token] of read(relative).matchAll(PLACEHOLDER)) {
                if (!Object.hasOwn(SUBSTITUTIONS, token)) {
                    unknown.push(`${relative}: ${token}`);
                }
            }
        }

        expect(unknown).toEqual([]);
    });

    it('renders every template with no placeholder left', () => {
        const leftovers: string[] = [];

        for (const relative of templateFiles) {
            for (const [token] of render(read(relative)).matchAll(PLACEHOLDER)) {
                leftovers.push(`${relative}: ${token}`);
            }
        }

        expect(leftovers).toEqual([]);
    });

    it('renders the risks ledger with six risks mapped to the generated requirements', () => {
        const rendered = render(read(path.join('tests', 'RISKS.md.tmpl')));
        const headingPattern = new RegExp(`^### (RISK-app-${FIXTURE_NAME}-\\d{2}) — `, 'gmu');
        const headings = [...rendered.matchAll(headingPattern)].map((match) => match[1]);

        expect(headings).toEqual([
            `RISK-app-${FIXTURE_NAME}-01`,
            `RISK-app-${FIXTURE_NAME}-02`,
            `RISK-app-${FIXTURE_NAME}-03`,
            `RISK-app-${FIXTURE_NAME}-04`,
            `RISK-app-${FIXTURE_NAME}-05`,
            `RISK-app-${FIXTURE_NAME}-06`,
        ]);

        const sections = new Map<string, string>();
        for (const block of rendered.split(/^### /mu).slice(1)) {
            sections.set(block.slice(0, block.indexOf(' — ')), block);
        }

        for (let index = 1; index <= 5; index += 1) {
            const suffix = String(index).padStart(2, '0');
            const id = `RISK-app-${FIXTURE_NAME}-${suffix}`;
            const row = requirementsRow(sections.get(id) ?? '');

            expect(row, `${id} has no Requirements row`).toBeDefined();
            expect(row).toContain(requirementId('app', FIXTURE_NAME, suffix));
        }

        const shellRisk = `RISK-app-${FIXTURE_NAME}-06`;
        const shellRow = requirementsRow(sections.get(shellRisk) ?? '');

        expect(shellRow, `${shellRisk} has no Requirements row`).toBeDefined();
        expect(shellRow).toContain(requirementId('07'));
    });

    it('renders the test templates without a requirement marker', () => {
        const testTemplates = templateFiles.filter(
            (relative) => relative.endsWith('.test.ts.tmpl') || relative.endsWith('.spec.ts.tmpl')
        );
        const requirementMarker = new RegExp(`\\b${requirementId('')}`, 'u');

        for (const relative of testTemplates) {
            expect(render(read(relative)), `${relative} cites a REQ marker`).not.toMatch(
                requirementMarker
            );
        }
    });
});
