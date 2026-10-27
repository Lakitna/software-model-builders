/**
 * Inline text editing: click a label on the canvas and type on top of it.
 *
 * A field is resolved from its `data-edit-field` attribute into the model value plus a writer, so one
 * input implementation serves titles, axis titles, phase labels, event callouts, curve labels and
 * legend blocks. Multi-line fields (events, legend rows) put the label on the first line and the note
 * on the rest, which is what the renderer draws anyway.
 *
 * The editor owns at most one input at a time: starting a second commits the first, and a pointer
 * press on the canvas commits before hit-testing, so a pending edit never captures a drag.
 */

import type { GraphModel } from '../model';
import { itemAt } from './utility';

export interface InlineEditorOptions {
    /**
    Where the input is absolutely positioned — the canvas host.
    */
    readonly canvas: HTMLElement;
    /**
    The live model, read at open time so the writer closes over the current objects.
    */
    model(): GraphModel;
    /**
    Repaint after a cancel (commit repaints via `onCommit`).
    */
    render(): void;
    /**
    A field was written: push history and repaint.
    */
    onCommit(): void;
}

/**
A field resolved to its current text and a writer for new text.
*/
interface FieldBinding {
    readonly value: string;
    readonly multiline: boolean;
    readonly write: (next: string) => void;
}

export interface InlineEditor {
    /**
    Open an input over `element` when it names an editable field; otherwise do nothing.
    */
    start(element: SVGElement): void;
    /**
    Commit a pending edit, if any. Called before hit-testing a new pointer press.
    */
    commitActive(): void;
    hasActive(): boolean;
}

export function createInlineEditor(options: InlineEditorOptions): InlineEditor {
    let active: { readonly commit: () => void } | undefined;

    /**
    Resolve a `data-edit-field` element to its current text and a writer for new text.
    */
    function fieldBinding(element: SVGElement): FieldBinding | undefined {
        const field = element.dataset.editField;
        if (field === undefined) {
            return undefined;
        }
        const m = options.model();
        switch (field) {
            case 'title': {
                return { value: m.title ?? '', multiline: false, write: (v) => void (m.title = v) };
            }
            case 'yaxis': {
                return {
                    value: m.yAxisTitle ?? '',
                    multiline: false,
                    write: (v) => void (m.yAxisTitle = v),
                };
            }
            case 'phase': {
                const index = Number(element.dataset.phaseIndex);
                const phase = itemAt(m.phases, index);
                return phase === undefined
                    ? undefined
                    : {
                          value: phase.label,
                          multiline: false,
                          write: (v) => void (phase.label = v),
                      };
            }
            case 'event': {
                const index = Number(element.dataset.eventIndex);
                const event = itemAt(m.events, index);
                if (event === undefined) {
                    return undefined;
                }
                // One block for the whole callout: first line is the label, the rest are the note.
                return {
                    value: event.note === '' ? event.label : `${event.label}\n${event.note}`,
                    multiline: true,
                    write: (v) => {
                        const newline = v.indexOf('\n');
                        event.label = newline === -1 ? v : v.slice(0, newline);
                        event.note = newline === -1 ? '' : v.slice(newline + 1);
                    },
                };
            }
            case 'curve-label': {
                const index = Number(element.dataset.curveIndex);
                const curve = itemAt(m.curves, index);
                return curve === undefined
                    ? undefined
                    : {
                          value: curve.label,
                          multiline: false,
                          write: (v) => void (curve.label = v),
                      };
            }
            case 'legend-block': {
                const index = Number(element.dataset.curveIndex);
                const curve = itemAt(m.curves, index);
                if (curve === undefined) {
                    return undefined;
                }
                // One block for the whole legend row: first line is the label, the rest are notes.
                return {
                    value: curve.notes === '' ? curve.label : `${curve.label}\n${curve.notes}`,
                    multiline: true,
                    write: (v) => {
                        const newline = v.indexOf('\n');
                        curve.label = newline === -1 ? v : v.slice(0, newline);
                        curve.notes = newline === -1 ? '' : v.slice(newline + 1);
                    },
                };
            }
            default: {
                return undefined;
            }
        }
    }

    function open(
        element: SVGElement,
        value: string,
        isMultiline: boolean,
        write: (next: string) => void
    ): void {
        const canvasRect = options.canvas.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const input = document.createElement(isMultiline ? 'textarea' : 'input');
        input.className = `inline-editor${isMultiline ? ' multiline' : ''}`;
        input.value = value;
        input.style.position = 'absolute';
        input.style.left = `${String(Math.max(0, elementRect.left - canvasRect.left + options.canvas.scrollLeft - 4))}px`;
        input.style.top = `${String(Math.max(0, elementRect.top - canvasRect.top + options.canvas.scrollTop - 4))}px`;
        input.style.minWidth = `${String(Math.max(140, elementRect.width + 48))}px`;
        if (isMultiline) {
            input.style.height = `${String(Math.max(64, elementRect.height + 28))}px`;
        }
        options.canvas.append(input);
        input.focus();
        if (!isMultiline) {
            input.select();
        }

        let isDone = false;
        const commit = (): void => {
            if (isDone) {
                return;
            }
            isDone = true;
            write(input.value);
            active = undefined;
            input.remove();
            options.onCommit();
        };
        const cancel = (): void => {
            if (isDone) {
                return;
            }
            isDone = true;
            active = undefined;
            input.remove();
            options.render();
        };
        active = { commit };
        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (event) => {
            if (!(event instanceof KeyboardEvent)) {
                return;
            }
            const keyEvent = event;
            keyEvent.stopPropagation();
            if (keyEvent.key === 'Escape') {
                keyEvent.preventDefault();
                input.removeEventListener('blur', commit);
                cancel();
            } else if (
                keyEvent.key === 'Enter' &&
                (!isMultiline || keyEvent.ctrlKey || keyEvent.metaKey)
            ) {
                keyEvent.preventDefault();
                input.removeEventListener('blur', commit);
                commit();
            }
        });
    }

    return {
        start(element: SVGElement): void {
            const binding = fieldBinding(element);
            if (binding === undefined) {
                return;
            }
            open(element, binding.value, binding.multiline, binding.write);
        },
        commitActive(): void {
            active?.commit();
        },
        hasActive: () => active !== undefined,
    };
}
