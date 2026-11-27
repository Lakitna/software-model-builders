/**
 * The builder shell's contract, kept apart from the wiring that satisfies it.
 */

import type { MenuEntry } from './chrome';

export interface BuilderAppDom {
    readonly canvas: HTMLElement;
    readonly toolbar: HTMLElement;
    readonly warning: HTMLElement;
    readonly themeButton: HTMLButtonElement;
    readonly styleButton: HTMLButtonElement;
    readonly styleMenu: HTMLElement;
    readonly shareButton: HTMLButtonElement;
    readonly shareMenu: HTMLElement;
    readonly copyButton: HTMLButtonElement;
    readonly exportPngButton: HTMLButtonElement;
    readonly exportSvgButton: HTMLButtonElement;
}

/**
What the shell hands its editor. `onCommit` records history, `onLive` only reschedules the URL.
*/
export interface EditorHandlers<TModel> {
    getModel(): TModel;
    /**
    Install a whole new model (preset loads): records history and repaints.
    */
    replaceModel(model: TModel): void;
    onCommit(): void;
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

/**
The only thing the shell needs from an editor: a repaint.
*/
export interface EditableApp {
    render(): void;
    clearSelection(): void;
}

/**
A style's `@font-face` keys: `[family, weight]` pairs, as `@repo/fonts` names them.
*/
export type FontFaceKey = readonly [string, number];

/**
The style registry as the shell sees it. Every applier returns the fonts that must finish loading
before the next paint, so the shell never has to know how styles carry typography.
*/
export interface BuilderStyles {
    entries(isDark: boolean): readonly MenuEntry[];
    activeId(): string;
    activeLabel(): string;
    /**
    The style a page falls back to when neither the URL nor storage says otherwise.
    */
    readonly defaultId: string;
    /**
    The viewer's own preference, if they ever picked one.
    */
    storedId(): string | undefined;
    /**
    Make `id` active and report the fonts the next paint must wait for. `shouldPersist` records it
    as the viewer's preference: true for a menu pick, false for anything the URL dictates.
    */
    apply(id: string, shouldPersist: boolean): { readonly fonts: readonly FontFaceKey[] };
    activeFonts(): readonly FontFaceKey[];
    /**
    Rewrite theme-dependent chrome custom properties after a theme flip.
    */
    onThemeChanged(): void;
}

/**
The two ids that differ per builder. Every other control the shell touches has a fixed id, so the
shell looks it up itself and the markup contract lives in one place.
*/
export interface BuilderAppDomIds {
    readonly canvasId: string;
    readonly toolbarId: string;
}

export interface BuilderAppOptions<TModel, TEditor extends EditableApp> {
    readonly domIds: BuilderAppDomIds;
    /**
    The model operations a `Builder` descriptor already provides.
    */
    readonly model: {
        createDefaultModel(): TModel;
        cloneModel(model: TModel): TModel;
        parseModel(raw: unknown): TModel | undefined;
    };
    readonly styles: BuilderStyles;
    createEditor(handlers: EditorHandlers<TModel>, dom: BuilderAppDom): TEditor;
    /**
    Write the current model + style into the URL.
    */
    writeUrl(model: TModel, styleId: string): Promise<void>;
    /**
    Read the URL's model for boot and for `hashchange`.
    */
    loadModel(): Promise<{
        model: TModel | undefined;
        isPresent: boolean;
        styleId: string | undefined;
    }>;
    readonly invalidHashMessage: string;
    /**
    What the export buttons open. The dialogs stay app-side; only the trigger is shared.
    */
    onExportPng(): void;
    onExportSvg(): void;
}

/**
The keys every builder shares: undo/redo, and Escape unwinding an open menu before the selection.
An app adds its own keys through `onKey`, which only runs for events that are neither typing nor a
shell shortcut.
*/
export interface ShortcutOptions {
    /**
    True while a modal dialog owns the keyboard.
    */
    isModalOpen?(): boolean;
    /**
    App-specific keys; return true when the key was handled.
    */
    onKey?(event: KeyboardEvent): boolean;
}

export interface BuilderApp<TModel, TEditor extends EditableApp> {
    model(): TModel;
    /**
    Repaint and reschedule the URL write — call after changing the model outside the editor.
    */
    render(): void;
    /**
    Surface a message in the warning banner (used for export failures).
    */
    warn(message: string): void;
    editor(): TEditor;
    undo(): void;
    redo(): void;
    /**
    Close an open menu; returns whether one was open, so a key handler can unwind one layer.
    */
    dismissMenus(): boolean;
    /**
    Bind the shared key handling; call once, after the export dialogs exist.
    */
    bindShortcuts(options?: ShortcutOptions): void;
    /**
    Read the stored style, inject and load its faces, then load the URL and paint. `createBuilderApp`
    has already run `initTheme()` and installed the `hashchange` listener.
    */
    start(): Promise<void>;
}
