/**
 * The export-dialog harness: one real `<dialog>` wired through `createExportDialog`, with an
 * in-memory settings store and a log of every callback.
 *
 * What the spec is after is the dialog's *contract* — what it shows on open, what a download
 * persists, and that every way of closing releases the preview — so the sheet, the exporter and the
 * preview build are deliberately absent. Those live in the apps (and in this package's node tests for
 * the width/size maths).
 */

import {
    type CommonExportValues,
    collectDialogElements,
    createExportDialog,
} from '../../src/index';

import { applyChromeVariables } from './chrome';

/**
One element the page must provide, narrowed once here so the code below needs no guards of its own.
*/
function required<T extends Element>(
    selector: string,
    isExpected: (element: Element) => element is T
): T {
    const element = document.querySelector(selector);
    if (element === null || !isExpected(element)) {
        throw new TypeError(`the harness page has no ${selector}`);
    }
    return element;
}

applyChromeVariables();

interface Settings extends CommonExportValues {
    readonly width: number;
}

const STORAGE_KEY = 'harness:png-export';

const DEFAULTS: Settings = {
    filename: 'sheet.png',
    isTransparent: false,
    shouldIncludeLegend: true,
    theme: 'light',
    width: 1500,
};

const isSettings = (value: unknown): value is Settings =>
    typeof value === 'object' &&
    value !== null &&
    'filename' in value &&
    typeof value.filename === 'string' &&
    'width' in value &&
    typeof value.width === 'number';

const events = required(
    '#events',
    (element): element is HTMLElement => element instanceof HTMLElement
);

const log = (line: string): void => {
    events.textContent += `${line}\n`;
};

const readSettings = (): Settings => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
        return DEFAULTS;
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        return isSettings(parsed) ? { ...DEFAULTS, ...parsed } : DEFAULTS;
    } catch {
        return DEFAULTS;
    }
};

const dialog = createExportDialog(collectDialogElements('png'), {
    extension: 'png',
    // Complete, extension included: `createSheetExportPanels` passes `${baseName}.png`, and a blank
    // field uses this verbatim.
    fallbackFilename: 'sheet.png',
    loadSettings: readSettings,
    saveSettings: (settings) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        log('save');
    },
    readCommon: (current, common) => ({ ...current, ...common }),
    onOptionsChanged: () => {
        log('options');
    },
    onDownload: (settings) => {
        log(`download ${settings.filename} ${settings.theme} ${String(settings.isTransparent)}`);
    },
    applyExtraSettings: (settings) => {
        log(`extra ${String(settings.width)}`);
    },
    onBeforeOpen: () => {
        log('before-open');
    },
});

required(
    '#open',
    (element): element is HTMLElement => element instanceof HTMLElement
).addEventListener('click', () => {
    dialog.show();
});

// Stands in for the debounced preview build the apps run: the dialog owns only what happens to the
// URL it is handed.
required(
    '#set-preview',
    (element): element is HTMLElement => element instanceof HTMLElement
).addEventListener('click', () => {
    dialog.setPreviewUrl('blob:harness-preview');
});

required(
    '#reset',
    (element): element is HTMLElement => element instanceof HTMLElement
).addEventListener('click', () => {
    events.textContent = '';
    localStorage.clear();
});
