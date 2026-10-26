/**
 * One export dialog, end to end: its persisted settings, the modal wiring, and the debounced
 * preview. Both builders had the same six-part pattern per format — store → dialog → refresher →
 * refresh helper → run-and-warn export → open hook; only the settings extras and the render/export
 * calls differ, and those are arguments here.
 *
 * The dialog, the store and the refresher keep their own modules; this composes them so an app
 * writes one block per format instead of six. Callbacks are always invoked through `options` rather
 * than detached, so they keep their binding (`@typescript-eslint/unbound-method`).
 */

import { createExportDialog, createPreviewRefresher, type DialogElements } from './export-dialog';
import { createExportSettingsStore, type ExportSettingsBase } from './settings';

/**
What the panel hands to an app's render/export functions. `shouldIncludeLegend` is always present
(derived from the dialog's control when it has one), so an app that ignores the legend simply does.
*/
export interface ExportRenderOptions {
    readonly isDark: boolean;
    readonly isTransparent: boolean;
    readonly shouldIncludeLegend: boolean;
}

/**
The settings the panel persists: the shared base, plus whatever the format adds.
*/
export interface PanelSettings extends ExportSettingsBase {
    shouldIncludeLegend?: boolean;
}

export interface ExportPanelOptions<TValues extends PanelSettings> {
    readonly dom: DialogElements;
    readonly format: 'png' | 'svg';
    /**
    localStorage key for this format. Site-wide, so the choice survives a reload.
    */
    readonly storageKey: string;
    readonly fallbackFilename: string;
    defaults(): TValues;
    validate(stored: Record<string, unknown>, fallback: TValues): Partial<TValues>;
    /**
    Re-read any field the dialog does not own (e.g. the PNG width input) at download time.
    */
    readExtras?(settings: TValues): TValues;
    /**
    Populate those fields when the dialog opens.
    */
    applyExtras?(settings: TValues): void;
    /**
    Runs after the controls show the settings and before the modal opens — for work that must be in
    the first painted frame, such as reserving the preview's height.
    */
    onBeforeOpen?(settings: TValues): void;
    /**
    Runs before each preview rebuild and on every option change, so an app can refresh a derived
    hint. The preview is refreshed either way.
    */
    onRefresh?(): void;
    preview(options: ExportRenderOptions): Promise<Blob>;
    download(settings: TValues, options: ExportRenderOptions): Promise<void> | void;
    /**
    The preview could not be built; surface a fallback hint.
    */
    onPreviewError?(): void;
    /**
    Debounce for the preview rebuild, in milliseconds.
    */
    previewDelayMs?: number;
    /**
    The download rejected. The panel does not know how the app reports failures.
    */
    onError(error: unknown): void;
}

export interface ExportPanel {
    show(): void;
    /**
    Rebuild the preview and any derived hint — used when an app-only field changes.
    */
    refresh(): void;
    /**
    Drop the preview — used when a build fails and a stale image would mislead.
    */
    hidePreview(): void;
    isOpen(): boolean;
}

export function createExportPanel<TValues extends PanelSettings>(
    options: ExportPanelOptions<TValues>
): ExportPanel {
    const dom = options.dom;

    const store = createExportSettingsStore<TValues>({
        key: options.storageKey,
        defaults: () => options.defaults(),
        validate: (stored, fallback) => options.validate(stored, fallback),
    });

    /**
    A snapshot of the dialog's controls, in the shape every render/export function takes.
    */
    const renderOptions = (): ExportRenderOptions => ({
        isDark: dom.themeDarkRadio.checked,
        isTransparent: dom.transparentInput.checked,
        shouldIncludeLegend: dom.legendInput?.checked ?? true,
    });

    async function run(settings: TValues): Promise<void> {
        try {
            await options.download(settings, renderOptions());
        } catch (error: unknown) {
            options.onError(error);
        }
    }

    const dialog = createExportDialog<TValues>(dom, {
        extension: options.format,
        fallbackFilename: options.fallbackFilename,
        loadSettings: () => store.read(),
        saveSettings: (settings) => {
            store.write(settings);
        },
        readCommon: (current, common) => {
            const next: TValues = {
                ...(options.readExtras?.(current) ?? current),
                filename: common.filename,
                isTransparent: common.isTransparent,
                theme: common.theme,
            };
            if (common.shouldIncludeLegend !== undefined) {
                next.shouldIncludeLegend = common.shouldIncludeLegend;
            }
            return next;
        },
        applyExtraSettings: (settings) => {
            options.applyExtras?.(settings);
        },
        onBeforeOpen: (settings) => {
            options.onBeforeOpen?.(settings);
        },
        onOptionsChanged: () => {
            panel.refresh();
        },
        onDownload: (settings) => {
            void run(settings);
        },
    });

    const refresher = createPreviewRefresher(
        dialog,
        async () => options.preview(renderOptions()),
        () => {
            options.onPreviewError?.();
        },
        options.previewDelayMs ?? 0
    );

    const panel: ExportPanel = {
        show: () => {
            dialog.show();
        },
        refresh: () => {
            options.onRefresh?.();
            refresher.refresh();
        },
        hidePreview: () => {
            dialog.hidePreview();
        },
        isOpen: () => dialog.isOpen(),
    };

    return panel;
}
