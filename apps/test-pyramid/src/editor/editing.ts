/**
 * Inline text editing: click a title, layer label or notes block and type on top of it.
 *
 * The editor itself — positioning, focus timing, Escape/blur, and one keyboard contract shared by
 * every builder — is `@repo/ui`'s `createInlineTextEditor`. This file only says where a pyramid
 * field's text lives: on the model (title, descriptor) or on a layer (label, notes), both addressed
 * by the `data-edit-field` / `data-layer-index` attributes the renderer already emits.
 */

import type { InlineTextEditor, InlineTextField } from '@repo/ui';
import { createInlineTextEditor } from '@repo/ui';

import type { EditorHost } from '../editor';
import type { PyramidModel } from '../model';

export interface InlineEditDependencies {
    readonly host: EditorHost;
    model(): PyramidModel;
    render(): void;
    readonly canvas: HTMLElement;
}

/**
 * Committing, cancelling and the "one at a time" rule are the shared editor's; this alias keeps the
 * app's call sites reading in its own vocabulary.
 */
export type InlineEdit = InlineTextEditor;

export function createInlineEdit(dependencies: InlineEditDependencies): InlineEdit {
    return createInlineTextEditor({
        canvas: dependencies.canvas,
        resolve: (element) => fieldBinding(element, dependencies.model()),
        // A commit repaints through `host.onCommit`, so a cancel is the only path that needs a repaint.
        render: () => {
            dependencies.render();
        },
        onCommit: () => {
            dependencies.host.onCommit();
        },
    });
}

/**
 * Resolve a `data-edit-field` element to its current text and a writer for new text.
 */
function fieldBinding(element: SVGElement, model: PyramidModel): InlineTextField | undefined {
    const field = element.dataset.editField;
    if (field === undefined) {
        return undefined;
    }
    const index = element.dataset.layerIndex;
    const layer = index === undefined ? undefined : model.layers.at(Number(index));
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
        case 'descriptor': {
            return {
                value: model.descriptor ?? '',
                multiline: true,
                write: (next) => {
                    model.descriptor = next;
                },
            };
        }
        case 'label': {
            return layer === undefined
                ? undefined
                : {
                      value: layer.label,
                      multiline: false,
                      write: (next) => {
                          layer.label = next;
                      },
                  };
        }
        case 'notes': {
            return layer === undefined
                ? undefined
                : {
                      value: layer.notes,
                      multiline: true,
                      write: (next) => {
                          layer.notes = next;
                      },
                  };
        }
        default: {
            return undefined;
        }
    }
}
