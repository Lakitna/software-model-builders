/**
 * The builder shell: everything a canvas builder does around its model and its editor, in one place.
 *
 * It owns the state container, undo/redo, the debounced URL write, the theme and style chrome, the
 * share menu, the export triggers and the boot order. An app supplies what only it knows: its DOM
 * ids, its model operations (the `Builder` descriptor), its style registry, its editor factory, how
 * a link is read, and what its export buttons open.
 *
 * The order matters and is the reason this is one function rather than a pile of helpers:
 * `initTheme` → apply the viewer's stored style → inject that style's `@font-face` rules → read the
 * URL (which may override the style for this page load) → load the style's fonts → first render.
 * Text measurement uses canvas metrics, so painting before the real fonts arrive draws the wrong
 * layout.
 */

import { ensureFontFaces, loadStyleFonts } from '@repo/fonts';
import { initTheme, isDarkMode } from '@repo/theme';

import {
    type MenuEntry,
    createDropdownMenu,
    dismissMenusOnOutsidePointer,
    renderMenuEntries,
} from './chrome';
import { createModelHistory } from './model-history';
import { createShareMenu } from './share-menu';
import { pickStyleId } from './style-state';
import { createThemeToggle } from './theme-toggle';
import { mustFind } from './ui';
import { createUrlSync } from './url-sync';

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
The style registry as the shell sees it. Every applier returns the fonts that must finish loading
before the next paint, so the shell never has to know how styles carry typography.
*/
/**
A style's `@font-face` keys: `[family, weight]` pairs, as `@repo/fonts` names them.
*/
export type FontFaceKey = readonly [string, number];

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
The keys both builders share: undo/redo, and Escape unwinding an open menu before the selection.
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
    `initTheme`, style, fonts, first render, `hashchange` wiring.
    */
    start(): Promise<void>;
}

export function createBuilderApp<TModel, TEditor extends EditableApp>(
    options: BuilderAppOptions<TModel, TEditor>
): BuilderApp<TModel, TEditor> {
    const dom: BuilderAppDom = {
        canvas: mustFind(options.domIds.canvasId, HTMLElement),
        toolbar: mustFind(options.domIds.toolbarId, HTMLElement),
        warning: mustFind('warning', HTMLElement),
        themeButton: mustFind('btn-theme', HTMLButtonElement),
        styleButton: mustFind('btn-style', HTMLButtonElement),
        styleMenu: mustFind('style-menu', HTMLElement),
        shareButton: mustFind('btn-share', HTMLButtonElement),
        shareMenu: mustFind('share-menu', HTMLElement),
        copyButton: mustFind('btn-copy-link', HTMLButtonElement),
        exportPngButton: mustFind('btn-export-png', HTMLButtonElement),
        exportSvgButton: mustFind('btn-export-svg', HTMLButtonElement),
    };
    initTheme();

    const state = {
        model: options.model.cloneModel(options.model.createDefaultModel()),
        warning: '',
    };

    // `<html data-url-state>` is the app's own answer to "is `location.hash` current?": `pending`
    // while a write is scheduled or running, `current` once the model is in the URL. It starts as
    // pending because the first render always schedules a write — including for a shared link,
    // which is rewritten from the model it just decoded.
    const root = document.documentElement;
    root.dataset.urlState = 'pending';

    const urlSync = createUrlSync({
        write: async () => options.writeUrl(state.model, options.styles.activeId()),
        onPendingChange: (isPending) => {
            root.dataset.urlState = isPending ? 'pending' : 'current';
        },
    });

    const history = createModelHistory<TModel>({
        parse: (raw) => options.model.parseModel(raw),
        getModel: () => state.model,
        setModel: (model) => {
            state.model = model;
        },
        onChange: render,
    });

    const themeToggle = createThemeToggle({
        button: dom.themeButton,
        onChange: () => {
            options.styles.onThemeChanged();
            renderStyleMenu();
            editor.render();
        },
    });

    const styleDropdown = createDropdownMenu({
        button: dom.styleButton,
        menu: dom.styleMenu,
        wrapperSelector: '.style-wrap',
    });

    const shareDropdown = createShareMenu({
        button: dom.shareButton,
        menu: dom.shareMenu,
        copyButton: dom.copyButton,
        prepare: async () => urlSync.flush(),
    });

    dismissMenusOnOutsidePointer([styleDropdown, shareDropdown]);

    dom.exportPngButton.addEventListener('click', () => {
        shareDropdown.setOpen(false);
        options.onExportPng();
    });
    dom.exportSvgButton.addEventListener('click', () => {
        shareDropdown.setOpen(false);
        options.onExportSvg();
    });

    const editor = options.createEditor(
        {
            getModel: () => state.model,
            replaceModel: (model) => {
                state.model = model;
                history.push(state.model);
                render();
            },
            onCommit: () => {
                history.push(state.model);
                render();
            },
            onLive: () => {
                urlSync.schedule();
            },
            undo: () => {
                history.undo();
            },
            redo: () => {
                history.redo();
            },
            canUndo: () => history.canUndo(),
            canRedo: () => history.canRedo(),
        },
        dom
    );

    function renderStyleMenu(): void {
        const isDark = isDarkMode();
        renderMenuEntries(
            dom.styleMenu,
            options.styles.entries(isDark),
            options.styles.activeId(),
            (id) => {
                const applied = options.styles.apply(id, true);
                styleDropdown.setOpen(false);
                render();
                // Repaint once the new style's fonts resolve: wrapping and chip sizes change with the
                // real typeface.
                void loadStyleFonts(applied.fonts).then(() => {
                    render();
                });
            }
        );
        dom.styleButton.textContent = options.styles.activeLabel();
    }

    function render(): void {
        dom.warning.hidden = state.warning === '';
        dom.warning.textContent = state.warning;
        themeToggle.render();
        renderStyleMenu();
        editor.render();
        urlSync.schedule();
    }

    /**
    Which style a page shows: an explicit `s` in the link wins, then the viewer's stored
    preference, then the default. Applied without persisting, so a link never overwrites the
    preference.
    */
    function resolveStyle(linkStyleId: string | undefined): {
        readonly fonts: readonly FontFaceKey[];
    } {
        const id = pickStyleId(linkStyleId, options.styles.storedId(), options.styles.defaultId);
        // A link's style wins for this page load but never overwrites the stored preference.
        return options.styles.apply(id, false);
    }

    async function loadFromHash(): Promise<void> {
        const hash = await options.loadModel();
        const style = resolveStyle(hash.styleId);
        if (hash.model !== undefined) {
            state.model = hash.model;
            state.warning = '';
        } else if (hash.isPresent) {
            state.model = options.model.cloneModel(options.model.createDefaultModel());
            state.warning = options.invalidHashMessage;
        } else {
            state.model = options.model.cloneModel(options.model.createDefaultModel());
            state.warning = '';
        }
        history.reset(state.model);
        // Only the style we are about to draw has to be resident before painting.
        await loadStyleFonts(style.fonts);
        render();
    }

    globalThis.addEventListener('hashchange', () => void loadFromHash());

    function hasOpenMenu(): boolean {
        return styleDropdown.isOpen() || shareDropdown.isOpen();
    }

    function closeMenus(): void {
        styleDropdown.setOpen(false);
        shareDropdown.setOpen(false);
    }

    /**
    Escape unwinds one layer at a time: an open menu first, then the selection.
    */
    function handleEscape(): void {
        const wasMenuOpen = hasOpenMenu();
        closeMenus();
        if (!wasMenuOpen) {
            editor.clearSelection();
        }
    }

    function bindShortcuts(shortcutOptions: ShortcutOptions = {}): void {
        globalThis.addEventListener('keydown', (event) => {
            if (shortcutOptions.isModalOpen?.() === true) {
                return;
            }
            // Typing wins over every shortcut: Ctrl+Z in a field belongs to the field, not the model.
            const { target } = event;
            const isTyping =
                target instanceof HTMLElement &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.isContentEditable);
            if (isTyping) {
                return;
            }
            const key = event.key.toLowerCase();
            if (key === 'z' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                if (event.shiftKey) {
                    history.redo();
                } else {
                    history.undo();
                }
                return;
            }
            if (key === 'y' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                history.redo();
                return;
            }
            if (shortcutOptions.onKey?.(event) === true) {
                return;
            }
            if (event.key === 'Escape') {
                handleEscape();
            }
        });
    }

    return {
        model: () => state.model,
        render,
        warn(message: string): void {
            state.warning = message;
            render();
        },
        editor: () => editor,
        undo: () => {
            history.undo();
        },
        redo: () => {
            history.redo();
        },
        dismissMenus(): boolean {
            const wasOpen = hasOpenMenu();
            closeMenus();
            return wasOpen;
        },
        bindShortcuts,
        async start(): Promise<void> {
            // Viewer's stored preference first; a style in the URL overrides it in loadFromHash.
            const style = resolveStyle(undefined);
            // Only the active style's @font-face rules go in at boot — other styles' faces are
            // injected (and fetched) lazily on first switch.
            ensureFontFaces(style.fonts);
            await loadFromHash();
        },
    };
}
