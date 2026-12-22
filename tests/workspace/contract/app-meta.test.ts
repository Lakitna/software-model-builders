/**
 * RISK-83 — an app's identity is declared once.
 *
 * Before this, the directory name, `builder.id`, the bundle name, the canvas id, the download names
 * and the canvas selector were typed by hand in four or five files with nothing checking they
 * agreed. `src/app-meta.ts` is now the only place they are written; this gate checks that the app
 * still derives from it, and that `tsdown.config.ts` can load it (no imports, constants only).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { appNames } from '../../../harness/conformance/helpers';
import { appFile } from '../helpers';

const APP_NAMES = appNames();

const read = (file: string): string => readFileSync(file, 'utf8');

/** One string field of the `APP_META` literal. */
const field = (text: string, name: string): string | undefined => {
    const match = new RegExp(String.raw`\b${name}:\s*'([^']*)'`, 'u').exec(text);
    return match === null ? undefined : match[1];
};

/** Every `.ts` file under a directory, at any depth. */
const sourceFiles = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const absolute = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            return sourceFiles(absolute);
        }

        return entry.name.endsWith('.ts') ? [absolute] : [];
    });

describe('RISK-83 one app-meta per builder', () => {
    it.each(APP_NAMES)('%s declares its identity in src/app-meta.ts', (app) => {
        const file = appFile(app, 'src', 'app-meta.ts');
        expect(existsSync(file), `${app} has no src/app-meta.ts`).toBe(true);

        const meta = read(file);
        // Must stay loadable by `tsdown.config.ts` in plain Node: constants only, no imports.
        expect(meta).not.toMatch(/^import\s/mu);
        expect(field(meta, 'id')).toBe(app);
        expect(field(meta, 'fileBase')).toBe(app);
        expect(field(meta, 'canvasId')).toBeTruthy();
    });

    it.each(APP_NAMES)('%s builds, boots and exports from APP_META', (app) => {
        const canvasId = field(read(appFile(app, 'src', 'app-meta.ts')), 'canvasId');

        // The build reads the identity directly: bundle name, canvas id, download names.
        expect(read(appFile(app, 'tsdown.config.ts'))).toContain('APP_META.id');
        expect(read(appFile(app, 'tsdown.config.ts'))).toContain('APP_META.canvasId');
        expect(read(appFile(app, 'tsdown.config.ts'))).toContain('APP_META.fileBase');
        // `src/index.ts` is two lines now — it boots the manifest — so the wiring half is checked on
        // the manifest itself: meta (canvas, toolbar, file base) plus the shared definition helper.
        const manifest = read(appFile(app, 'src', 'builder.ts'));
        expect(manifest).toContain('APP_META');
        expect(manifest).toContain('defineBuilderManifest');
        // The canvas selector cannot import the constant, so the gate ties it to the same value.
        expect(read(appFile(app, 'src', 'styles.css'))).toContain(`#${String(canvasId)}`);
    });

    it.each(APP_NAMES)('%s declares APP_META exactly once', (app) => {
        const src = appFile(app, 'src');
        const declaring = sourceFiles(src).filter((file) =>
            /\bexport\s+(?:const|let|var)\s+APP_META\b/u.test(read(file))
        );

        expect(declaring.map((file) => path.relative(src, file))).toEqual(['app-meta.ts']);
    });
});
