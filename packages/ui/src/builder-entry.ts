/**
 * The boot sequence every builder runs, once.
 *
 * Each app's `index.ts` used to repeat the same lines: build the two export panels, call
 * `createBuilderApp`, register undo/redo plus its own keys, run `?validate-styles`, start. Only four
 * things are genuinely the app's — its model descriptor, its style registry, its editor factory and
 * its own keys — so those are the options; everything else is ordered here.
 *
 * The order matters and is the reason this is one function: the panels must exist before the shell
 * (its export buttons open them), the shell must exist before shortcuts (a key handler reads its
 * editor), and `start()` runs last.
 */

import type { StyleIssue } from '@repo/styles';

import { createAppExportPanels } from './app-export-panels';
import {
    type BuilderApp,
    type BuilderAppDom,
    type BuilderAppDomIds,
    type BuilderAppOptions,
    type BuilderStyles,
    createBuilderApp,
    type EditableApp,
    type EditorHandlers,
} from './builder-app';
import type { SheetExporter } from './sheet-export';
import { runStyleValidationOnRequest } from './style-validation';

/**
What the shell hands an editor that wants to surface a message (e.g. a failed export).
*/
export interface EntryHost {
    readonly warn: (message: string) => void;
}

export interface BuilderEntryOptions<TModel, TEditor extends EditableApp> {
    /**
    The two ids that differ per builder.
    */
    readonly domIds: BuilderAppDomIds;
    /**
    The model operations a `Builder` descriptor already provides.
    */
    readonly model: BuilderAppOptions<TModel, TEditor>['model'];
    readonly styles: BuilderStyles;
    /**
    Build the app's editor. `host.warn` reports through the shell's banner; it is a function rather
    than the app because the shell is still being constructed when the editor is created.
    */
    readonly createEditor: (
        handlers: EditorHandlers<TModel>,
        dom: BuilderAppDom,
        host: EntryHost
    ) => TEditor;
    /**
    The app's sheet exporter, wired into both export dialogs.
    */
    readonly exporter: SheetExporter<TModel>;
    /**
    Base file name for downloads (`.png` / `.svg` is appended per format).
    */
    readonly fileBase: string;
    readonly writeUrl: (model: TModel, styleId: string) => Promise<void>;
    readonly loadModel: () => Promise<{
        model: TModel | undefined;
        isPresent: boolean;
        styleId: string | undefined;
    }>;
    readonly invalidHashMessage: string;
    /**
    Keys the app owns. Runs after the shell's own shortcuts have declined the event.
    */
    onKey?(event: KeyboardEvent, app: BuilderApp<TModel, TEditor>): boolean;
    /**
    The app's style audit (`validateAllStyles`), run only for `?validate-styles`.
    */
    readonly validateStyles: () => readonly StyleIssue[];
}

/**
Assemble the shell for one builder and boot it. Returns the app for anything the entry wires after
this call (nothing today; it is returned so a future builder is not forced to restructure).
*/
export function createBuilderEntry<TModel, TEditor extends EditableApp>(
    options: BuilderEntryOptions<TModel, TEditor>
): BuilderApp<TModel, TEditor> {
    // The shell reads itself back through its own key handler and the export panels, which are built
    // before it exists; a holder keeps the deferred read explicit instead of a `let`.
    const shell: { app?: BuilderApp<TModel, TEditor> } = {};
    const current = (): BuilderApp<TModel, TEditor> => {
        if (shell.app === undefined) {
            throw new Error('the builder entry was used before the shell finished building');
        }
        return shell.app;
    };
    const warn = (message: string): void => {
        current().warn(message);
    };

    const panels = createAppExportPanels<TModel>({
        model: () => current().model(),
        exporter: options.exporter,
        baseName: options.fileBase,
        warn,
    });

    const app = createBuilderApp<TModel, TEditor>({
        domIds: options.domIds,
        model: options.model,
        styles: options.styles,
        createEditor: (handlers, dom) => options.createEditor(handlers, dom, { warn }),
        writeUrl: options.writeUrl,
        loadModel: options.loadModel,
        invalidHashMessage: options.invalidHashMessage,
        onExportPng: () => {
            panels.png.show();
        },
        onExportSvg: () => {
            panels.svg.show();
        },
    });
    shell.app = app;

    // Undo/redo and Escape belong to the shell; the app adds only its own keys.
    app.bindShortcuts({
        isModalOpen: () => panels.png.isOpen() || panels.svg.isOpen(),
        onKey: (event) => options.onKey?.(event, current()) ?? false,
    });

    // Dev hook: `?validate-styles` prints every style's WCAG contrast issues to the console.
    runStyleValidationOnRequest(options.validateStyles);

    void app.start();
    return app;
}
