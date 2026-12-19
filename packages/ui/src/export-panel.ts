/**
 * One export dialog, end to end: its persisted settings, the modal wiring, and the debounced
 * preview. Both builders had the same six-part pattern per format — store → dialog → refresher →
 * refresh helper → run-and-warn export → open hook; only the settings extras and the render/export
 * calls differ, and those are arguments here.
 *
 * The dialog, the store and the refresher keep their own modules; this composes them so an app
 * writes one block per format instead of six. Callbacks are always invoked through `options` rather
 * than detached, so they keep their binding (`typescript/unbound-method`).
 */

import { type DialogElements, createExportDialog, createPreviewRefresher } from './export-dialog';
import { type ExportSettingsBase, createExportSettingsStore } from './settings';

/**
What the panel hands to an app's render/export functions. Every option is always present (derived
from the dialog's control, or `true` when its markup does not offer it), so an app that ignores an
option simply does.
*/
export interface ExportRenderOptions {
    readonly isDark: boolean;
    readonly isTransparent: boolean;
    readonly shouldIncludeTitle: boolean;
    readonly shouldIncludeDescription: boolean;
    readonly shouldIncludeLegend: boolean;
}

/**
The settings the panel persists: the shared base, plus whatever the format adds.
*/
export interface PanelSettings extends ExportSettingsBase {
    shouldIncludeTitle?: boolean;
    shouldIncludeDescription?: boolean;
    shouldIncludeLegend?: boolean;
    /**
    The checked state of every export option, keyed by its `data-export-option` id.
    */
    optionValues?: Readonly<Record<string, boolean>>;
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
    const { dom } = options;

    const store = createExportSettingsStore<TValues>({
        key: options.storageKey,
        defaults: () => options.defaults(),
        validate: (stored, fallback) => options.validate(stored, fallback),
    });

    /**
    A snapshot of the dialog's controls, in the shape every render/export function takes.
    */
    const renderOptions = (): ExportRenderOptions => {
        const titleInput = dom.optionInputs.get('title');
        const descriptionInput = dom.optionInputs.get('description');
        return {
            isDark: dom.themeDarkRadio.checked,
            isTransparent: dom.transparentInput.checked,
            shouldIncludeTitle: titleInput === undefined || titleInput.checked,
            shouldIncludeDescription: descriptionInput === undefined || descriptionInput.checked,
            shouldIncludeLegend: dom.legendInput === undefined || dom.legendInput.checked,
        };
    };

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
            const extras = options.readExtras === undefined ? current : options.readExtras(current);
            const next: TValues = Object.assign(structuredClone(extras), {
                filename: common.filename,
                isTransparent: common.isTransparent,
                theme: common.theme,
            });
            if (common.shouldIncludeTitle !== undefined) {
                next.shouldIncludeTitle = common.shouldIncludeTitle;
            }
            if (common.shouldIncludeDescription !== undefined) {
                next.shouldIncludeDescription = common.shouldIncludeDescription;
            }
            if (common.shouldIncludeLegend !== undefined) {
                next.shouldIncludeLegend = common.shouldIncludeLegend;
            }
            if (common.optionValues !== undefined) {
                next.optionValues = common.optionValues;
            }
            return next;
        },
        applyExtraSettings: (settings) => {
            if (options.applyExtras !== undefined) {
                options.applyExtras(settings);
            }
        },
        onBeforeOpen: (settings) => {
            if (options.onBeforeOpen !== undefined) {
                options.onBeforeOpen(settings);
            }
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
        async () => {
            const preview = await options.preview(renderOptions());
            return preview;
        },
        () => {
            if (options.onPreviewError !== undefined) {
                options.onPreviewError();
            }
        },
        options.previewDelayMs ?? 0
    );

    const panel: ExportPanel = {
        show: () => {
            dialog.show();
        },
        refresh: () => {
            if (options.onRefresh !== undefined) {
                options.onRefresh();
            }
            refresher.refresh();
        },
        hidePreview: () => {
            dialog.hidePreview();
        },
        isOpen: () => dialog.isOpen(),
    };

    return panel;
}
