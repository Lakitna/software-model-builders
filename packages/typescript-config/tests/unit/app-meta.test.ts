/**
 * REQ-pkg-tscfg-06 — an app's identity is declared once.
 *
 * Before this, the directory name, `builder.id`, the bundle name, the canvas id, the download names
 * and the canvas selector were typed by hand in four or five files with nothing checking they
 * agreed. `src/app-meta.ts` is now the only place they are written; this gate checks that the app
 * still derives from it, and that `tsdown.config.ts` can load it (no imports, constants only).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'apps');

const appNames = readdirSync(APPS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted((left, right) => left.localeCompare(right));

const read = (file: string): string => readFileSync(file, 'utf8');

/** One string field of the `APP_META` literal. */
const field = (text: string, name: string): string | undefined =>
    new RegExp(String.raw`\b${name}:\s*'([^']*)'`, 'u').exec(text)?.[1];

describe('REQ-pkg-tscfg-06 one app-meta per builder', () => {
    it.each(appNames)('%s declares its identity in src/app-meta.ts', (app) => {
        const file = path.join(APPS, app, 'src', 'app-meta.ts');
        expect(existsSync(file), `${app} has no src/app-meta.ts`).toBe(true);

        const meta = read(file);
        // Must stay loadable by `tsdown.config.ts` in plain Node: constants only, no imports.
        expect(meta).not.toMatch(/^import\s/mu);
        expect(field(meta, 'id')).toBe(app);
        expect(field(meta, 'fileBase')).toBe(app);
        expect(field(meta, 'canvasId')).toBeTruthy();
    });

    it.each(appNames)('%s builds, boots and exports from APP_META', (app) => {
        const directory = path.join(APPS, app);
        const canvasId = field(read(path.join(directory, 'src', 'app-meta.ts')), 'canvasId');

        // The build reads the identity directly: bundle name, canvas id, download names.
        expect(read(path.join(directory, 'tsdown.config.ts'))).toContain('APP_META.id');
        expect(read(path.join(directory, 'tsdown.config.ts'))).toContain('APP_META.canvasId');
        expect(read(path.join(directory, 'tsdown.config.ts'))).toContain('APP_META.fileBase');
        // `src/index.ts` is two lines now — it boots the manifest — so the wiring half is checked on
        // the manifest itself: meta (canvas, toolbar, file base) plus the shared definition helper.
        const manifest = read(path.join(directory, 'src', 'builder.ts'));
        expect(manifest).toContain('APP_META');
        expect(manifest).toContain('defineBuilderManifest');
        // The canvas selector cannot import the constant, so the gate ties it to the same value.
        expect(read(path.join(directory, 'src', 'styles.css'))).toContain(`#${String(canvasId)}`);
    });
});
