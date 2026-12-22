/**
 * RISK-71 — the canvas-pointer kit is the one press-dispatch skeleton and `@repo/ui` owns the
 * editor-host contract.
 *
 * Every app's `src/editor/pointer.ts` dispatches presses through `createCanvasPointer` imported
 * from `@repo/ui`, and no app source declares its own `EditorHost` or a local copy of
 * `EditorHandlers`/`EditableApp`. The checks read module specifiers from comment-stripped source,
 * never file text: a comment naming the kit cannot satisfy the import, and a comment naming a host
 * contract is not a declaration. The negative cases below prove each scanner fails closed.
 */
import { describe, expect, it } from 'vitest';

import {
    appNames,
    hasPath,
    listFiles,
    nonEmpty,
    read,
    withoutComments,
} from '../../harness/conformance/helpers';

const KIT_SPECIFIER = '@repo/ui';
const KIT_IMPORT = 'createCanvasPointer';

const IMPORT_STATEMENT =
    /\bimport\s+(?:type\s+)?[\w*\s,{}]+?\s+from\s+['"](?<specifier>[^'"]+)['"]/gu;
const HOST_CONTRACT_DECLARATION =
    /(?:^|[;\n])\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:interface|type|class)\s+(?:EditorHandlers|EditableApp)\b\s*(?:<[^>\n]*>)?\s*(?:extends\b|implements\b|=|\{)/mu;
const EDITOR_HOST_REFERENCE = /\bEditorHost\b/u;
const KIT_CALL = new RegExp(String.raw`\b${KIT_IMPORT}\s*\(`, 'u');

/**
Whether the comment-stripped source has a named import of `createCanvasPointer` from exactly
`@repo/ui`, asserted on the module specifier rather than any occurrence of the text.
*/
function isKitImport(source: string): boolean {
    const named = new RegExp(String.raw`\b${KIT_IMPORT}\b`, 'u');

    for (const statement of withoutComments(source).matchAll(IMPORT_STATEMENT)) {
        if (statement.groups === undefined || statement.groups.specifier !== KIT_SPECIFIER) {
            continue;
        }
        const open = statement[0].indexOf('{');
        const close = statement[0].lastIndexOf('}');
        if (open !== -1 && close > open && named.test(statement[0].slice(open + 1, close))) {
            return true;
        }
    }

    return false;
}

/**
Whether the source calls the kit entry point, with comments and string contents blanked so a
comment or a quoted call is not dispatch.
*/
function doesCallKitPointer(source: string): boolean {
    return KIT_CALL.test(withoutComments(source, true));
}

/**
Whether the source declares a local editor-host contract: any `EditorHost` reference, or a local
declaration named `EditorHandlers` or `EditableApp`. Comments and string contents are blanked
first.
*/
function doesDeclareEditorHostContract(source: string): boolean {
    const text = withoutComments(source, true);
    return EDITOR_HOST_REFERENCE.test(text) || HOST_CONTRACT_DECLARATION.test(text);
}

const APPS = nonEmpty(appNames(), 'apps');
const APP_SOURCE_FILES = nonEmpty(
    APPS.flatMap((app) => listFiles(`apps/${app}/src`).filter((file) => file.endsWith('.ts'))),
    'app source files'
);

describe('RISK-71 every app dispatches presses through the @repo/ui canvas-pointer kit', () => {
    it.each(APPS)(
        '%s imports createCanvasPointer from @repo/ui in src/editor/pointer.ts',
        (app) => {
            const file = `apps/${app}/src/editor/pointer.ts`;

            expect(hasPath(file), `${file} is missing`).toBe(true);

            const source = read(file);

            expect(
                isKitImport(source),
                `${file} does not import createCanvasPointer from @repo/ui`
            ).toBe(true);
            expect(
                doesCallKitPointer(source),
                `${file} imports the kit but does not call createCanvasPointer`
            ).toBe(true);
        }
    );

    it.each(APP_SOURCE_FILES)('%s declares no local editor-host contract', (file) => {
        expect(
            doesDeclareEditorHostContract(read(file)),
            `${file} declares an editor-host contract; use @repo/ui's EditorHandlers/EditableApp`
        ).toBe(false);
    });

    it('rejects a comment-only kit import and a deep import', () => {
        const commented = `// import { createCanvasPointer } from '@repo/ui';\nimport { defineBuilderManifest } from '@repo/ui';`;
        const blockComment = `/* import { createCanvasPointer } from '@repo/ui'; */`;
        const deep = `import { createCanvasPointer } from '@repo/ui/canvas-pointer';`;

        expect(isKitImport(commented)).toBe(false);
        expect(isKitImport(blockComment)).toBe(false);
        expect(isKitImport(deep)).toBe(false);
        expect(isKitImport(`import { createCanvasPointer } from '@repo/ui';`)).toBe(true);
    });

    it('rejects a missing kit import as a second dispatch skeleton', () => {
        const handBuilt = `export function attach(canvas: HTMLElement, onDown: (event: PointerEvent) => void) {
    canvas.addEventListener('pointerdown', onDown);
}`;

        expect(isKitImport(handBuilt)).toBe(false);
        expect(doesCallKitPointer(handBuilt)).toBe(false);
    });

    it('rejects a hand-declared editor-host contract', () => {
        const host = `export interface EditorHost<T> { onCommit(): void }`;
        const handlers = `interface EditorHandlers<T> { getModel(): T }`;
        const editable = `type EditableApp = { render(): void; clearSelection(): void };`;
        const sharedUse = `import type { EditorHandlers } from '@repo/ui';\ntype Host = EditorHandlers<Model>;`;

        expect(doesDeclareEditorHostContract(host)).toBe(true);
        expect(doesDeclareEditorHostContract(handlers)).toBe(true);
        expect(doesDeclareEditorHostContract(editable)).toBe(true);
        expect(doesDeclareEditorHostContract(sharedUse)).toBe(false);
    });

    it('does not count a commented editor-host contract', () => {
        const commented = `/** The old EditorHost re-declaration lived here. */\n// interface EditorHost {}`;

        expect(doesDeclareEditorHostContract(commented)).toBe(false);
    });
});
