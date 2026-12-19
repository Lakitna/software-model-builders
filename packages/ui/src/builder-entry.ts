/**
 * The boot sequence every builder runs, once — derived from the app's manifest.
 *
 * Each app's `index.ts` used to spell this out: build the hash binding, build the exporter, build
 * the two export panels, call `createBuilderApp`, register undo/redo plus its own keys, run
 * `?validate-styles`, start. None of those steps differs per builder; only their *inputs* do, so the
 * manifest supplies those and this function owns the sequence.
 *
 * The order matters and is the reason this is one function: the panels must exist before the shell
 * (its export buttons open them), the shell must exist before shortcuts (a key handler reads its
 * editor), and `start()` runs last.
 */

import { createAppExportPanels } from './app-export-panels';
import { type BuilderApp, type EditableApp, createBuilderApp } from './builder-app';
import type { BuilderManifest } from './builder-manifest';
import { createHashState } from './hash-state';
import { bindKeymap } from './keymap';
import { createSheetExporter } from './sheet-export';
import { runStyleValidationOnRequest } from './style-validation';

/**
Re-exported so the entry remains the place an app looks for what the shell hands its editor.
*/
export type { EntryHost } from './builder-manifest';

/**
Assemble the shell for one builder and boot it. Returns the app for anything the entry wires after
this call (nothing today; it is returned so a future builder is not forced to restructure).
*/
export function createBuilderEntry<TModel, TEditor extends EditableApp>(
    manifest: BuilderManifest<TModel, TEditor>
): BuilderApp<TModel, TEditor> {
    const { meta, builder, styleState } = manifest;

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

    // 1. The URL binding: `#p=` from the model's own codec, `#s=` validated by the style registry.
    const hash = createHashState<TModel>({
        encodeModel: async (model) => {
            const encoded = await builder.encodeModel(model);
            return encoded;
        },
        decodeModel: async (encoded) => {
            const model = await builder.decodeModel(encoded);
            return model;
        },
        isValidStyleId: manifest.isValidStyleId,
        defaultStyleId: styleState.builderStyles.defaultId,
    });

    // 2. The sheet exporter: how this app builds a file, and whose style supplies fonts and ground.
    const exporterBase = {
        render: manifest.exportSheet.render,
        style: styleState.getActiveStyle,
        subject: manifest.exportSheet.subject,
    };
    const exporter = createSheetExporter<TModel>(
        manifest.exportSheet.measure === undefined
            ? exporterBase
            : Object.assign(exporterBase, { measure: manifest.exportSheet.measure })
    );

    // 3. Both export dialogs, reading the LIVE model so a dialog opened after an edit is current.
    const panelsBase = {
        model: () => current().model(),
        exporter,
        baseName: meta.fileBase,
        warn,
    };
    const panels = createAppExportPanels<TModel>(
        manifest.exportSheet.legendAvailable === undefined
            ? panelsBase
            : Object.assign(panelsBase, {
                  legendAvailable: manifest.exportSheet.legendAvailable,
              })
    );

    // 4. The shell itself.
    const app = createBuilderApp<TModel, TEditor>({
        domIds: { canvasId: meta.canvasId, toolbarId: meta.toolbarId },
        model: builder,
        styles: styleState.builderStyles,
        createEditor: (handlers, dom) => manifest.editor.create(handlers, dom, { warn }),
        writeUrl: async (model, styleId) => {
            await hash.write(model, styleId);
        },
        loadModel: async () => {
            const model = await hash.read();
            return model;
        },
        invalidHashMessage: manifest.invalidHashMessage,
        onExportPng: () => {
            panels.png.show();
        },
        onExportSvg: () => {
            panels.svg.show();
        },
    });
    shell.app = app;

    // 5. Undo/redo and Escape belong to the shell; the manifest adds only the app's own keys.
    app.bindShortcuts({
        isModalOpen: () => panels.png.isOpen() || panels.svg.isOpen(),
        onKey: bindKeymap(manifest.editor.keys, () => current().editor()),
    });

    // 6. Dev hook: `?validate-styles` prints every style's WCAG contrast issues to the console.
    runStyleValidationOnRequest(manifest.validateStyles ?? (() => []));

    // 7. Boot last: the stored style, its faces, the URL load and first paint.
    void app.start();
    return app;
}
