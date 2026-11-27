/**
 * The manifest: an app's whole wiring surface in one object.
 *
 * Each builder used to spell the same wiring out in three files — the boot sequence in `index.ts`,
 * the exporter in `export.ts`, the URL binding in `url-state.ts` — with the app's own keys as an
 * `onKey` callback. The manifest replaces all of that with data, and `createBuilderEntry` derives
 * the rest in the one order that works.
 *
 * What is deliberately *not* here: the model (the `Builder` descriptor already owns it) and the
 * editor's internals (its factory arrives as a function). The manifest is the join, not the parts.
 */

import type { Builder } from '@repo/builder';
import type { StyleIssue } from '@repo/styles';

import type { BuilderAppDom, BuilderStyles, EditableApp, EditorHandlers } from './builder-app';
import type { KeyBinding } from './keymap';
import type { PixelSize } from './png-size';
import type { ExporterStyle, RenderedSheet, SheetRenderRequest } from './sheet-export';

/**
What the shell hands an editor that wants to surface a message (e.g. a failed export). It lives
here, next to the manifest that consumes it, so the manifest never imports the entry module (which
imports the manifest) and the two stay acyclic.
*/
export interface EntryHost {
    readonly warn: (message: string) => void;
}

/**
The app's identity, as `src/app-meta.ts` declares it. Structural, so the package never imports the
app's module (which must stay import-free for `tsdown.config.ts`).
*/
export interface BuilderManifestMeta {
    readonly id: string;
    readonly title: string;
    readonly pageTitle: string;
    readonly canvasId: string;
    readonly canvasLabel: string;
    readonly toolbarId: string;
    readonly toolbarLabel: string;
    readonly fileBase: string;
}

/**
One extra checkbox in both export dialogs. Structurally identical to `ExportOption` in
`@repo/build-config` (the build-time declaration); both read the app's `src/export-options.ts`.
*/
export interface ExportCheckbox {
    readonly id: string;
    readonly label: string;
    readonly checkedByDefault?: boolean;
}

/**
How a sheet becomes a file: named in error messages, built for the dialog's three toggles, and
optionally measured without building it.
*/
export interface ExportSheet<TModel> {
    /**
    Named in the rasterization error messages ('pyramid' / 'graph').
    */
    readonly subject: string;
    readonly render: (model: TModel, request: SheetRenderRequest) => RenderedSheet;
    /**
    Sheet size at scale 1 without building an SVG — for the dialog's size hint. Only worth supplying
    when measuring by re-rendering would build the sheet twice (the graph, whose size depends on its
    legend).
    */
    readonly measure?: (model: TModel, request: SheetRenderRequest) => PixelSize;
    /**
    Whether this model's sheet can draw a legend at all; the shell disables the legend control when
    false, and an omitted member means the shell leaves the control alone.
    */
    readonly legendAvailable?: (model: TModel) => boolean;
    /**
    Extra export controls this app's markup offers. The same literal is read by the build, which
    renders the checkboxes — see the app's import-free `src/export-options.ts`.
    */
    readonly options?: readonly ExportCheckbox[];
}

export interface BuilderManifest<TModel, TEditor extends EditableApp> {
    readonly meta: BuilderManifestMeta;
    /**
    The model half of the contract: identity, model operations and the URL codec.
    */
    readonly builder: Builder<TModel>;
    /**
    The shell's style handle; the app's 12-line `style-state.ts` builds it with the shared factory.
    */
    readonly styleState: {
        readonly builderStyles: BuilderStyles;
        readonly getActiveStyle: () => ExporterStyle;
    };
    readonly isValidStyleId: (id: string | null | undefined) => id is string;
    readonly editor: {
        readonly create: (
            handlers: EditorHandlers<TModel>,
            dom: BuilderAppDom,
            host: EntryHost
        ) => TEditor;
        /**
        The app's own keys. Undo/redo and Escape belong to the shell.
        */
        readonly keys?: readonly KeyBinding<TEditor>[];
    };
    readonly exportSheet: ExportSheet<TModel>;
    readonly invalidHashMessage: string;
    /**
    The app's `?validate-styles` audit.
    */
    readonly validateStyles?: () => readonly StyleIssue[];
}

/**
Identity helper: declares a manifest with its model and editor types checked against the contract.
*/
export function defineBuilderManifest<TModel, TEditor extends EditableApp>(
    manifest: BuilderManifest<TModel, TEditor>
): BuilderManifest<TModel, TEditor> {
    return manifest;
}
