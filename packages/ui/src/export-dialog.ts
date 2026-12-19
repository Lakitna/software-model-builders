/**
 * Shared behavior for the two export dialogs (PNG and SVG). Both have the same controls —
 * color-mode radios, transparent-background and file-name input, live preview, cancel / download
 * buttons — plus per-format extras: the PNG width field merged in via `readCommon`, and every
 * `data-export-option` checkbox the markup offers (`title`, `description` and `legend` are the ids
 * in use). The caller supplies the settings store, hooks for its extra controls and the actual
 * export.
 *
 * `collectDialogElements` looks a dialog's controls up by id prefix, and `createPreviewRefresher`
 * owns the debounced-preview-with-race-guard pattern both formats share, so a third export format
 * would reuse all of it unchanged.
 */

import { closeOnBackdrop, mustFind, normalizeFilename } from './ui';

export interface DialogElements {
    dialog: HTMLDialogElement;
    filenameInput: HTMLInputElement;
    themeLightRadio: HTMLInputElement;
    themeDarkRadio: HTMLInputElement;
    transparentInput: HTMLInputElement;
    /**
    The legend checkbox, or `undefined` for markup without one.
    */
    legendInput: HTMLInputElement | undefined;
    /**
    Every extra export option input, keyed by its `data-export-option` id (e.g. `legend`). The
    shared shell renders these from the app's declarative list, so this stays generic — a new option
    needs no change here.
    */
    optionInputs: ReadonlyMap<string, HTMLInputElement>;
    previewImg: HTMLImageElement;
    cancelButton: HTMLButtonElement;
    downloadButton: HTMLButtonElement;
}

/**
An optional control. Markup variants differ, so a missing element is not the error a missing
required element is.
*/
function findIfPresent<T extends HTMLElement>(id: string, kind: new () => T): T | undefined {
    const element = document.querySelector(`#${CSS.escape(id)}`);
    return element instanceof kind ? element : undefined;
}

/**
 * Look up one export dialog's controls by id prefix (`png-…`, `svg-…`). The markup contract is
 * encoded once here instead of duplicated per format in the page wiring.
 */
export function collectDialogElements(prefix: string): DialogElements {
    return {
        dialog: mustFind(`${prefix}-dialog`, HTMLDialogElement),
        filenameInput: mustFind(`${prefix}-filename`, HTMLInputElement),
        themeLightRadio: mustFind(`${prefix}-theme-light`, HTMLInputElement),
        themeDarkRadio: mustFind(`${prefix}-theme-dark`, HTMLInputElement),
        transparentInput: mustFind(`${prefix}-transparent`, HTMLInputElement),
        legendInput: findIfPresent(`${prefix}-legend`, HTMLInputElement),
        optionInputs: collectOptionInputs(prefix),
        previewImg: mustFind(`${prefix}-preview-img`, HTMLImageElement),
        cancelButton: mustFind(`${prefix}-cancel`, HTMLButtonElement),
        downloadButton: mustFind(`${prefix}-download`, HTMLButtonElement),
    };
}

/**
Every `data-export-option` input in this dialog, keyed by its option id. Collection and the restore
in `show()` are generic; turning an id into a renderer option still needs an explicit request field
(`sheet-export-panels.ts`).
*/
function collectOptionInputs(prefix: string): ReadonlyMap<string, HTMLInputElement> {
    const inputs = new Map<string, HTMLInputElement>();
    const dialog = document.querySelector(`#${CSS.escape(`${prefix}-dialog`)}`);
    if (dialog === null) {
        return inputs;
    }
    for (const element of dialog.querySelectorAll('input[data-export-option]')) {
        if (!(element instanceof HTMLInputElement)) {
            continue;
        }
        const id = element.dataset.exportOption;
        if (id !== undefined) {
            inputs.set(id, element);
        }
    }
    return inputs;
}

/**
The controls every export dialog has, after normalization/validation.
*/
export interface CommonExportValues {
    filename: string;
    isTransparent: boolean;
    /**
    Each option is only present when the dialog has its control; otherwise it is left for the app
    to ignore.
    */
    shouldIncludeTitle?: boolean;
    shouldIncludeDescription?: boolean;
    shouldIncludeLegend?: boolean;
    /**
    The checked state of every `data-export-option` checkbox, keyed by its option id. An absent
    record (or absent id) is "nothing stored", which opens at the input's markup default.
    */
    optionValues?: Readonly<Record<string, boolean>>;
    theme: 'light' | 'dark';
}

type LegacyOptionField = 'shouldIncludeTitle' | 'shouldIncludeDescription' | 'shouldIncludeLegend';

/**
The explicit settings the three shipped option ids had before the id-keyed record existed. New ids
need no entry: they live only in `optionValues`.
*/
const LEGACY_OPTION_SETTINGS = new Map<string, LegacyOptionField>([
    ['title', 'shouldIncludeTitle'],
    ['description', 'shouldIncludeDescription'],
    ['legend', 'shouldIncludeLegend'],
]);

/**
The stored choice for one option id. The id-keyed record wins; the three legacy fields keep a record
written before it from losing its preference. `undefined` is "nothing stored", shown as the input's
markup default.
*/
function storedOption(settings: CommonExportValues, id: string): boolean | undefined {
    const value = settings.optionValues === undefined ? undefined : settings.optionValues[id];
    if (typeof value === 'boolean') {
        return value;
    }
    const field = LEGACY_OPTION_SETTINGS.get(id);
    return field === undefined ? undefined : settings[field];
}

/**
Every option input's checked state, keyed by its `data-export-option` id: the one mapping used by
both `show()` and the download snapshot.
*/
function readOptionValues(inputs: ReadonlyMap<string, HTMLInputElement>): Record<string, boolean> {
    const values: Record<string, boolean> = {};
    for (const [id, input] of inputs) {
        values[id] = input.checked;
    }
    return values;
}

/**
Refresh the three legacy fields from the same record, so a saved record keeps both shapes.
*/
function legacyOptionValues(
    values: Readonly<Record<string, boolean>>
): Partial<Pick<CommonExportValues, LegacyOptionField>> {
    const legacy: Partial<Pick<CommonExportValues, LegacyOptionField>> = {};
    for (const [id, field] of LEGACY_OPTION_SETTINGS) {
        if (Object.hasOwn(values, id)) {
            legacy[field] = values[id];
        }
    }
    return legacy;
}

export interface ExportDialogOptions<T extends CommonExportValues> {
    extension: 'png' | 'svg';
    fallbackFilename: string;
    /**
    Read the persisted settings shown when the dialog opens.
    */
    loadSettings(): T;
    /**
    Persist what the user chose on download.
    */
    saveSettings(settings: T): void;
    /**
    Merge the common control values into the last-known settings (adds format-specific fields).
    */
    readCommon(current: T, common: CommonExportValues): T;
    /**
    Called whenever a visual option changes (preview should refresh).
    */
    onOptionsChanged(): void;
    /**
    Called with the saved settings when Download is pressed.
    */
    onDownload(settings: T): void;
    /**
    Optional hook to populate format-specific controls (e.g. the PNG width field).
    */
    applyExtraSettings?(settings: T): void;
    /**
    Optional hook that runs once the controls show `settings`, before the modal opens — for work
    that must land in the first painted frame (e.g. reserving the preview's height).
    */
    onBeforeOpen?(settings: T): void;
}

/**
Release a preview's blob URL and its `src`, so a closed dialog holds no preview bytes.
*/
function releasePreview(img: HTMLImageElement): void {
    if (img.dataset.url !== undefined) {
        URL.revokeObjectURL(img.dataset.url);
        delete img.dataset.url;
    }
    img.removeAttribute('src');
}

export function createExportDialog<T extends CommonExportValues>(
    element: DialogElements,
    options: ExportDialogOptions<T>
): {
    show(): void;
    isOpen(): boolean;
    setPreviewUrl(url: string): void;
    hidePreview(): void;
} {
    let current = options.loadSettings();

    element.cancelButton.addEventListener('click', () => {
        element.dialog.close();
    });
    closeOnBackdrop(element.dialog);
    for (const control of [
        element.transparentInput,
        element.legendInput,
        element.themeLightRadio,
        element.themeDarkRadio,
    ]) {
        if (control === undefined) {
            continue;
        }
        control.addEventListener('change', () => {
            options.onOptionsChanged();
        });
    }
    // Every other data-export-option input gets the same listener. The legend is skipped because
    // the loop above already bound it, so no input fires the callback twice.
    for (const input of element.optionInputs.values()) {
        if (input === element.legendInput) {
            continue;
        }
        input.addEventListener('change', () => {
            options.onOptionsChanged();
        });
    }
    element.downloadButton.addEventListener('click', () => {
        const optionValues = readOptionValues(element.optionInputs);
        const common: CommonExportValues = {
            filename: normalizeFilename(
                element.filenameInput.value,
                options.fallbackFilename,
                options.extension
            ),
            isTransparent: element.transparentInput.checked,
            optionValues,
            theme: element.themeDarkRadio.checked ? 'dark' : 'light',
        };
        current = options.readCommon(
            current,
            Object.assign(common, legacyOptionValues(optionValues))
        );
        options.saveSettings(current);
        element.dialog.close();
        options.onDownload(current);
    });

    const preview = {
        show() {
            const settings = options.loadSettings();
            element.filenameInput.value = settings.filename;
            element.transparentInput.checked = settings.isTransparent;
            for (const [id, input] of element.optionInputs) {
                input.checked = storedOption(settings, id) ?? input.defaultChecked;
            }
            (settings.theme === 'dark' ? element.themeDarkRadio : element.themeLightRadio).checked =
                true;
            if (options.applyExtraSettings !== undefined) {
                options.applyExtraSettings(settings);
            }
            if (options.onBeforeOpen !== undefined) {
                options.onBeforeOpen(settings);
            }
            element.dialog.showModal();
            element.filenameInput.focus();
            element.filenameInput.select();
            options.onOptionsChanged();
        },
        isOpen: () => element.dialog.open,
        setPreviewUrl(url: string) {
            releasePreview(element.previewImg);
            element.previewImg.dataset.url = url;
            element.previewImg.src = url;
            element.previewImg.hidden = false;
        },
        hidePreview() {
            releasePreview(element.previewImg);
            element.previewImg.hidden = true;
        },
    };

    // Every way of closing (Cancel, backdrop, Escape, download) drops the preview's bytes.
    element.dialog.addEventListener('close', () => {
        preview.hidePreview();
    });

    return preview;
}

/**
The preview half of an export dialog, as needed by the refresher.
*/
export interface PreviewTarget {
    isOpen(): boolean;
    setPreviewUrl(url: string): void;
}

/**
 * Debounced preview refresher with a race guard: only the newest build may update the dialog,
 * and results are dropped once it has closed. `build` produces the preview blob; `onError` lets
 * the caller surface a fallback hint. Both export dialogs use this — the token bookkeeping
 * existed twice before.
 */
export function createPreviewRefresher(
    dialog: PreviewTarget,
    build: () => Promise<Blob>,
    onError?: () => void,
    delayMs = 0
): { refresh(): void } {
    // ReturnType, not `number`: the browser projects type the global as `number`, this package's
    // node-typed tests project as `NodeJS.Timeout`; both must compile against the same source.
    let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
    let token = 0;

    async function run(): Promise<void> {
        const my = ++token;
        try {
            const blob = await build();
            if (my !== token || !dialog.isOpen()) {
                return;
            }
            dialog.setPreviewUrl(URL.createObjectURL(blob));
        } catch {
            if (my === token && onError !== undefined) {
                onError();
            }
        }
    }

    return {
        refresh(): void {
            if (delayMs === 0) {
                void run();
                return;
            }
            globalThis.clearTimeout(timer);
            timer = globalThis.setTimeout(() => void run(), delayMs);
        },
    };
}
