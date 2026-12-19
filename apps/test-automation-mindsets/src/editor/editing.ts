/**
 * Inline text editing for the mindsets sheet: title, description, region labels and marker text.
 *
 * The editor itself (positioning, focus timing, Escape/blur, one keyboard contract) is `@repo/ui`'s
 * `createInlineTextEditor`; this file only says where a mindsets field's text lives, and applies the
 * "a marker with no text is not worth keeping" rule on the two paths that can leave one blank.
 */

import { createInlineTextEditor, type InlineTextEditor, type InlineTextField } from '@repo/ui';

import { MARKER_TEXT_MAX } from '../render/marker-layout';
import type { MindsetsModel } from '../model';
import type { MindsetsState } from './state';

export type InlineEditor = InlineTextEditor;

export interface InlineEditingDependencies {
    readonly canvas: HTMLElement;
    readonly state: MindsetsState;
    model(): MindsetsModel;
    render(): void;
    onCommit(): void;
    syncDraft(): void;
}

export function createInlineEditing(dependencies: InlineEditingDependencies): InlineEditor {
    const { state } = dependencies;

    function resolveField(element: SVGElement): InlineTextField | undefined {
        const field = element.dataset.editField;
        if (field === 'title') {
            return {
                value: dependencies.model().title ?? '',
                multiline: false,
                write: (next) => {
                    dependencies.model().title = next;
                },
            };
        }
        if (field === 'descriptor') {
            return {
                value: dependencies.model().descriptor ?? '',
                multiline: true,
                write: (next) => {
                    dependencies.model().descriptor = next;
                },
            };
        }
        if (field === 'region-label') {
            const region = dependencies
                .model()
                .regions.find((entry) => entry.id === element.dataset.regionId);
            if (region === undefined) {
                return undefined;
            }
            return {
                value: region.label,
                multiline: false,
                write: (next) => {
                    region.label = next;
                },
            };
        }
        const markerId = element.dataset.markerText;
        if (markerId !== undefined) {
            const marker = dependencies.model().markers.find((entry) => entry.id === markerId);
            if (marker === undefined) {
                return undefined;
            }
            return {
                value: marker.text,
                multiline: false,
                write: (next) => {
                    // Old links may carry more; the model keeps it, new typing is capped.
                    marker.text = next.slice(0, MARKER_TEXT_MAX);
                },
            };
        }
        return undefined;
    }

    return createInlineTextEditor({
        canvas: dependencies.canvas,
        resolve: (element) => resolveField(element),
        render: () => {
            // A marker placed and then cancelled with nothing typed is not worth keeping.
            if (state.pendingNewMarker !== undefined) {
                const id = state.pendingNewMarker;
                state.pendingNewMarker = undefined;
                const current = dependencies.model();
                const marker = current.markers.find((entry) => entry.id === id);
                if (marker !== undefined) {
                    const text = marker.text.trim();
                    if (text === '') {
                        current.markers = current.markers.filter((entry) => entry.id !== id);
                        // No armed arrow: this drop follows a placement whose selection went through select.
                        state.selected = {};
                        dependencies.syncDraft();
                        dependencies.onCommit();
                        return;
                    }
                }
            }
            dependencies.render();
        },
        onCommit: () => {
            state.pendingNewMarker = undefined;
            // A marker whose text is now blank is not worth keeping — the same rule whether it was
            // just placed or edited down to nothing.
            const current = dependencies.model();
            if (current.markers.some((marker) => marker.text.trim() === '')) {
                current.markers = current.markers.filter((marker) => marker.text.trim() !== '');
                if (
                    state.selected.marker !== undefined &&
                    current.markers.every((marker) => marker.id !== state.selected.marker)
                ) {
                    // No armed arrow: the selection that could arm one went through select.
                    state.selected = {};
                }
                dependencies.syncDraft();
            }
            dependencies.onCommit();
        },
    });
}
