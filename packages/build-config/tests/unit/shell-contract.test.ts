/**
 * RISK-pkg-buildcfg-08 / RISK-pkg-buildcfg-01 / RISK-pkg-buildcfg-02 / RISK-pkg-buildcfg-03 — the
 * build contract the three apps share.
 *
 * The pure halves are here: the bundle shape, the sheet order, and rendering the shared shell
 * (including the typedef that keeps `values` honest). Minification (RISK-pkg-buildcfg-06) is an
 * output check proven by `verify:dist`, which asserts the copied CSS carries no comments or line
 * breaks and the copied HTML no optional closing tags; the watch-mode blind spot
 * (RISK-pkg-buildcfg-07) is documentation. They are `RISK-pkg-buildcfg-06` and `-07` in the ledger,
 * so the ledger's `Requirements` row names them rather than the requirement being faked with a test.
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
    createShellOptions,
    DEFAULT_SHELL_TEMPLATE,
    defineWebBuild,
    joinSheets,
    renderShell,
    SHELL_OPTION_KEYS,
    SHELL_VALUE_KEYS,
    type ShellValueKey,
} from '../../src/tsdown';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const TEMPLATE = path.join(ROOT, 'packages/ui/src/app-shell.html');

// Typed, so a new key in `SHELL_VALUE_KEYS` fails to compile here until it is filled below.
const VALUES: Record<ShellValueKey, string> = {
    TITLE: 'Test Pyramid Builder',
    DESCRIPTION: 'A description of the builder.',
    STYLE_BUTTON_TITLE: 'Choose a visual style',
    THEME_LABEL: 'Switch to dark mode',
    SHARE_BUTTON_TITLE: 'Share',
    TOOLBAR_LABEL: 'Editing tools',
    CANVAS_ID: 'pyramid-container',
    CANVAS_LABEL: 'Pyramid canvas',
    PNG_FILE: 'test-pyramid.png',
    SVG_FILE: 'test-pyramid.svg',
    BUNDLE: 'model-test-pyramid.js',
};

const placeholdersIn = (html: string): string[] =>
    html
        .matchAll(/\{\{(?<token>[A-Z0-9_]+)\}\}/gu)
        .flatMap((match) => {
            const token = match.groups?.token;
            return token === undefined ? [] : [token];
        })
        .toArray();

// A token may repeat in the markup (page `<title>` and the `<h1>`); only the distinct set counts.
const distinctPlaceholdersIn = (html: string): string[] =>
    [...new Set(placeholdersIn(html))].toSorted((left, right) => left.localeCompare(right));

const sorted = (keys: readonly string[]): string[] =>
    [...keys].toSorted((left, right) => left.localeCompare(right));

describe('RISK-pkg-buildcfg-08 one web bundle per app', () => {
    it('bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM', () => {
        const config = defineWebBuild({ outName: 'model-a' });

        expect(config.entry).toEqual({ 'model-a': 'src/index.ts' });
        expect(config.format).toBe('esm');
        expect(config.outDir).toBe('dist/web');
        expect(config.platform).toBe('browser');
        expect(config.minify).toBe(true);
    });

    it('copies src/index.html only when there is no shared shell to generate it from', () => {
        expect(defineWebBuild().copy).toEqual([{ from: 'src/index.html', to: 'dist/web' }]);
        expect(defineWebBuild({ shell: { template: TEMPLATE, values: VALUES } }).copy).toEqual([]);
    });
});

describe('RISK-pkg-buildcfg-01 the shared chrome sheet loads first', () => {
    it('joins the shared sheets ahead of the app sheet', () => {
        expect(joinSheets(['tokens{}', 'chrome{}'], 'app{}')).toBe('tokens{}\nchrome{}\napp{}');
    });

    it('leaves a lone app sheet untouched', () => {
        expect(joinSheets([], 'app{}')).toBe('app{}');
    });
});

describe('RISK-pkg-buildcfg-02 / RISK-pkg-buildcfg-03 the shell is generated, not copied', () => {
    it('the template declares exactly the typed values plus the shell-rendered options', async () => {
        const found = distinctPlaceholdersIn(await readFile(TEMPLATE, 'utf8'));
        const declared = sorted([...SHELL_VALUE_KEYS, ...SHELL_OPTION_KEYS]);

        expect(found).toEqual(declared);
    });

    it('fills every placeholder of the shared template', async () => {
        const html = await renderShell({ template: TEMPLATE, values: VALUES });

        expect(distinctPlaceholdersIn(html)).toEqual([]);
        expect(html).toContain(VALUES.TITLE);
        expect(html).toContain(VALUES.CANVAS_ID);
    });

    it('inserts values literally, so markup and `$&` stay text', async () => {
        const html = await renderShell({
            template: TEMPLATE,
            values: { ...VALUES, TITLE: 'Cost $& <b>' },
        });

        expect(html).toContain('Cost $& <b>');
    });

    it('refuses to render a template whose token has no value', async () => {
        const directory = await mkdtemp(path.join(tmpdir(), 'shell-contract-'));
        const template = path.join(directory, 'app-shell.html');
        await writeFile(template, '<title>{{TITLE}}</title>{{NOPE}}');

        await expect(renderShell({ template, values: VALUES })).rejects.toThrow(
            /still contains \{\{NOPE\}\}/u
        );
        await rm(directory, { recursive: true, force: true });
    });
});

/**
RISK-pkg-buildcfg-09 — an app types its own words, never the shell's plumbing.
*/
describe('RISK-pkg-buildcfg-09 shell options are built, not typed', () => {
    const input = {
        outName: 'model-a',
        title: 'Builder A',
        description: 'A description.',
        styleButtonTitle: 'Choose a style',
        themeLabel: 'Switch to dark mode',
        shareButtonTitle: 'Share',
        toolbarLabel: 'Editing tools',
        canvasId: 'a-container',
        canvasLabel: 'A canvas',
        pngFile: 'a.png',
        svgFile: 'a.svg',
    } as const;

    it('derives BUNDLE from outName and defaults to the shared template', () => {
        const shell = createShellOptions(input);

        expect(shell.template).toBe(DEFAULT_SHELL_TEMPLATE);
        expect(shell.values.BUNDLE).toBe('model-a.js');
        expect(shell.exportOptions).toBeUndefined();
    });

    it('maps every camelCase word onto its shell token', () => {
        const { values } = createShellOptions(input);

        expect(values.CANVAS_ID).toBe('a-container');
        expect(values.PNG_FILE).toBe('a.png');
        expect(sorted(Object.keys(values))).toEqual(sorted(SHELL_VALUE_KEYS));
    });

    it('carries export options through, and honours a template override', () => {
        const shell = createShellOptions({
            ...input,
            template: 'custom.html',
            exportOptions: [{ id: 'legend', label: 'Include legend' }],
        });

        expect(shell.template).toBe('custom.html');
        expect(shell.exportOptions).toEqual([{ id: 'legend', label: 'Include legend' }]);
    });
});
