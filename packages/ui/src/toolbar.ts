/**
 * The toolbar's shared leading controls: undo/redo, and (for a flat toolbar) the preset picker.
 *
 * Every builder ships the same two history buttons in the same place with the same titles, and that
 * has drifted before (a redo title was the odd one out), so the pair is built here once. A segmented
 * toolbar uses `createHistoryControls` inside its own group; a flat toolbar uses `createToolbar`,
 * which also places the preset picker and hands back an append point for the builder's own controls.
 */

import { makeElement } from './ui';

/**
What the shared history buttons need from the builder: two actions and their availability.
`EditorHandlers` in the shell satisfies this structurally.
*/
export interface ToolbarHistory {
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

/**
The two buttons with the standard titles and accessible names, plus a `sync` that re-reads whether
each is enabled.
*/
export interface HistoryControls {
    readonly undo: HTMLButtonElement;
    readonly redo: HTMLButtonElement;
    sync(): void;
}

const UNDO_TITLE = 'Undo (Ctrl+Z)';
const REDO_TITLE = 'Redo (Ctrl+Y or Ctrl+Shift+Z)';

export function createHistoryControls(history: ToolbarHistory): HistoryControls {
    const undo = makeElement('button', {
        label: '↶',
        title: UNDO_TITLE,
        onClick: () => {
            history.undo();
        },
    });
    const redo = makeElement('button', {
        label: '↷',
        title: REDO_TITLE,
        onClick: () => {
            history.redo();
        },
    });
    // Glyph-only buttons need the action as their own accessible name.
    undo.setAttribute('aria-label', UNDO_TITLE);
    redo.setAttribute('aria-label', REDO_TITLE);
    const sync = (): void => {
        undo.disabled = !history.canUndo();
        redo.disabled = !history.canRedo();
    };
    sync();
    return { undo, redo, sync };
}

export interface ToolbarOptions {
    /**
     * The toolbar element the shared leading controls are appended to.
     */
    readonly element: HTMLElement;
    readonly history: ToolbarHistory;
    /**
     * The already-built preset picker (`createPresetPicker`), placed after a divider. Omit it for a
     * toolbar without presets.
     */
    readonly preset?: HTMLElement;
}

export interface Toolbar {
    /**
     * Append this builder's own controls after the shared leading ones.
     */
    append(...nodes: (Node | string)[]): void;
    /**
     * Re-read undo/redo availability after a model change.
     */
    sync(): void;
}

/**
 * Build a flat toolbar's leading controls — undo, redo, a divider, then the preset picker — and
 * return an append point for the builder's own controls plus the history `sync`.
 */
export function createToolbar(options: ToolbarOptions): Toolbar {
    const { element, history } = options;
    const controls = createHistoryControls(history);
    element.append(controls.undo, controls.redo);
    if (options.preset !== undefined) {
        element.append(makeElement('span', 'divider'), options.preset);
    }
    return {
        append: (...nodes) => {
            element.append(...nodes);
        },
        sync: () => {
            controls.sync();
        },
    };
}
