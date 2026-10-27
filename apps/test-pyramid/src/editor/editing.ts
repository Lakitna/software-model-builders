/**
 * Inline text editing: click a title, layer label or notes block and type on top of it.
 *
 * The input is positioned over the text it edits and centred on it, so the value never appears to
 * jump. Focus is deferred by a timeout on purpose: the mousedown that opened the editor is still
 * dispatching, and a synchronous `focus()` would be blurred immediately by the default action.
 *
 * Moved out of `editor.ts`; state arrives as `EditorContext` and helpers as `dependencies`.
 */

import type { PyramidModel } from '../model';
import type { EditorHost } from '../editor';
import type { EditorContext } from './state';

type InlineField = 'label' | 'notes' | 'title' | 'descriptor';

export interface InlineEditDependencies {
    readonly context: EditorContext;
    readonly host: EditorHost;
    model(): PyramidModel;
    render(): void;
    readonly canvas: HTMLElement;
}

export interface InlineEdit {
    start(field: InlineField, index?: number): void;
    /**
    Commit the open editor, if any. Called before anything that rebuilds the canvas.
    */
    commitActive(): void;
    hasActive(): boolean;
}

export function createInlineEdit(dependencies: InlineEditDependencies): InlineEdit {
    const { context } = dependencies;

    function start(field: 'label' | 'notes' | 'title' | 'descriptor', index?: number): void {
        if (context.svg === undefined || context.activeInline !== undefined) {
            return;
        }
        const m = dependencies.model();
        if (index !== undefined && m.layers.at(index) === undefined) {
            return;
        }
        const target = context.svg.querySelector(
            index === undefined
                ? `[data-edit-field="${field}"]`
                : `[data-edit-field="${field}"][data-layer-index="${String(index)}"]`
        );
        if (target === null) {
            return;
        }

        const targetRect = target.getBoundingClientRect();
        const canvasRect = dependencies.canvas.getBoundingClientRect();
        // Where the value lives: on the model (title/descriptor) or on a layer (label/notes).
        const layer = index === undefined ? undefined : m.layers[index];
        const store: { get(): string; set(value: string): void } =
            layer === undefined
                ? {
                      get: () => (field === 'title' ? (m.title ?? '') : (m.descriptor ?? '')),
                      set: (value: string) => {
                          if (field === 'title') {
                              m.title = value;
                          } else if (field === 'descriptor') {
                              m.descriptor = value;
                          }
                      },
                  }
                : {
                      get: () => (field === 'label' ? layer.label : layer.notes),
                      set: (value: string) => {
                          if (field === 'label') {
                              layer.label = value;
                          } else if (field === 'notes') {
                              layer.notes = value;
                          }
                      },
                  };
        const current = store.get();
        const isMultiline = field === 'notes' || field === 'descriptor';

        const input = document.createElement(isMultiline ? 'textarea' : 'input');
        input.className = 'inline-edit';
        input.value = current;
        const width = Math.max(isMultiline ? 240 : 160, targetRect.width + 60);
        input.style.width = `${String(width)}px`;
        // Center the editor on the target text (CSS translate(-50%,-50%) completes the centering).
        input.style.left = `${String(targetRect.left + targetRect.width / 2 - canvasRect.left + dependencies.canvas.scrollLeft)}px`;
        input.style.top = `${String(targetRect.top + targetRect.height / 2 - canvasRect.top + dependencies.canvas.scrollTop)}px`;
        if (isMultiline && input instanceof HTMLTextAreaElement) {
            input.rows = Math.max(2, Math.min(8, current.split('\n').length + 1));
        }

        let isDone = false;
        const finish = (isCommit: boolean): void => {
            if (isDone) {
                return;
            }
            isDone = true;
            context.activeInline = undefined;
            const { value } = input;
            input.remove();
            if (isCommit) {
                store.set(value);
                dependencies.host.onCommit();
            } else {
                dependencies.render();
            }
        };
        context.activeInline = {
            commit: () => {
                finish(true);
            },
        };

        input.addEventListener('blur', () => {
            finish(true);
        });
        input.addEventListener('keydown', (event) => {
            if (!(event instanceof KeyboardEvent)) {
                return;
            }
            const keyboardEvent = event;
            keyboardEvent.stopPropagation();
            if (keyboardEvent.key === 'Escape') {
                keyboardEvent.preventDefault();
                finish(false);
            } else if (keyboardEvent.key === 'Enter' && (!isMultiline || !keyboardEvent.shiftKey)) {
                keyboardEvent.preventDefault();
                finish(true);
            }
        });

        dependencies.canvas.append(input);
        // Defer focus: the mousedown default action (moving focus away) must not immediately
        // blur the just-opened editor. Caret at end â€” clicking to edit should not select all.
        globalThis.setTimeout(() => {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        }, 0);
    }

    return {
        start,
        commitActive(): void {
            context.activeInline?.commit();
        },
        hasActive: () => context.activeInline !== undefined,
    };
}
