/**
 * Inline text editing: click a label on the canvas and type on top of it.
 *
 * The editor itself — positioning, focus timing, Escape/blur, and one keyboard contract shared by
 * every builder — is `@repo/ui`'s `createInlineTextEditor`. This file only says where a graph field's
 * text lives: a `data-edit-field` element resolves to the model value plus a writer, so one input
 * serves the chart title, the axis title, phase labels, event callouts, curve labels and legend rows.
 *
 * Multi-line fields (events, legend rows) put the label on the first line and the note on the rest,
 * which is what the renderer draws anyway.
 */

import type { InlineTextEditor, InlineTextField } from '@repo/ui';
import { createInlineTextEditor } from '@repo/ui';

import type { GraphModel } from '../model';
import { itemAt } from './utility';

export interface InlineEditorOptions {
    /**
     * Where the input is absolutely positioned — the canvas host.
     */
    readonly canvas: HTMLElement;
    /**
     * The live model, read at open time so the writer closes over the current objects.
     */
    model(): GraphModel;
    /**
     * Repaint after a cancel (a commit repaints through `onCommit`).
     */
    render(): void;
    /**
     * A field was written: push history and repaint.
     */
    onCommit(): void;
}

/**
 * Committing, cancelling and the "one at a time" rule are the shared editor's; this alias keeps the
 * app's call sites reading in its own vocabulary.
 */
export type InlineEditor = InlineTextEditor;

export function createInlineEditor(options: InlineEditorOptions): InlineEditor {
    return createInlineTextEditor({
        canvas: options.canvas,
        resolve: (element) => fieldBinding(element, options.model()),
        // A commit repaints through `onCommit`, so a cancel is the only path that needs a repaint.
        render: () => {
            options.render();
        },
        onCommit: () => {
            options.onCommit();
        },
    });
}

/**
 * Resolve a `data-edit-field` element to its current text and a writer for new text.
 */
function fieldBinding(element: SVGElement, model: GraphModel): InlineTextField | undefined {
    const field = element.dataset.editField;
    if (field === undefined) {
        return undefined;
    }
    switch (field) {
        case 'title': {
            return {
                value: model.title ?? '',
                multiline: false,
                write: (next) => {
                    model.title = next;
                },
            };
        }
        case 'yaxis': {
            return {
                value: model.yAxisTitle ?? '',
                multiline: false,
                write: (next) => {
                    model.yAxisTitle = next;
                },
            };
        }
        case 'phase': {
            const phase = itemAt(model.phases, Number(element.dataset.phaseIndex));
            return phase === undefined
                ? undefined
                : {
                      value: phase.label,
                      multiline: false,
                      write: (next) => {
                          phase.label = next;
                      },
                  };
        }
        case 'event': {
            const event = itemAt(model.events, Number(element.dataset.eventIndex));
            if (event === undefined) {
                return undefined;
            }
            // One block for the whole callout: first line is the label, the rest are the note.
            return {
                value: event.note === '' ? event.label : `${event.label}\n${event.note}`,
                multiline: true,
                write: (next) => {
                    const newline = next.indexOf('\n');
                    event.label = newline === -1 ? next : next.slice(0, newline);
                    event.note = newline === -1 ? '' : next.slice(newline + 1);
                },
            };
        }
        case 'curve-label': {
            const curve = itemAt(model.curves, Number(element.dataset.curveIndex));
            return curve === undefined
                ? undefined
                : {
                      value: curve.label,
                      multiline: false,
                      write: (next) => {
                          curve.label = next;
                      },
                  };
        }
        case 'legend-block': {
            const curve = itemAt(model.curves, Number(element.dataset.curveIndex));
            if (curve === undefined) {
                return undefined;
            }
            // One block for the whole legend row: first line is the label, the rest are notes.
            return {
                value: curve.notes === '' ? curve.label : `${curve.label}\n${curve.notes}`,
                multiline: true,
                write: (next) => {
                    const newline = next.indexOf('\n');
                    curve.label = newline === -1 ? next : next.slice(0, newline);
                    curve.notes = newline === -1 ? '' : next.slice(newline + 1);
                },
            };
        }
        default: {
            return undefined;
        }
    }
}
