/**
 * The mindsets render cycle: rebuild the sheet from the model, replace the canvas, and sync the
 * toolbar to the model the author is now looking at.
 *
 * Moved out of the editor monolith so `editor.ts` stays a thin entry.
 */

import { isDarkMode } from '@repo/theme';

import { mindsetAt, type MindsetsModel } from '../model';
import { renderSheet } from '../render';
import { style, type MindsetsState } from './state';

export interface RendererDependencies {
    readonly state: MindsetsState;
    readonly canvas: HTMLElement;
    model(): MindsetsModel;
    syncToolbar(): void;
}

export interface Renderer {
    render(): void;
}

export function createRenderer(dependencies: RendererDependencies): Renderer {
    const { state } = dependencies;
    let isRendering = false;
    let isDirty = false;

    function render(): void {
        // A commit fired by the open input's removal — the blur `canvas.replaceChildren` triggers —
        // calls back in here from inside a paint. Painting now would leave the outer insertion last
        // and `state.svg` on the wrong sheet, so the current paint finishes and this request becomes
        // one more paint.
        if (isRendering) {
            isDirty = true;
            return;
        }
        isRendering = true;
        try {
            const result = renderSheet(dependencies.model(), {
                style: style(),
                isDark: isDarkMode(),
                isEditing: true,
                selected: state.selected,
            });
            dependencies.canvas.replaceChildren(result.svg, markerSummary(dependencies.model()));
            // Assign after the insertion: the sheet the editor maps presses through is the one that
            // landed, and the insertion is exactly where a commit can fire.
            state.svg = result.svg;
        } finally {
            isRendering = false;
        }
        if (isDirty) {
            isDirty = false;
            render();
        }
        dependencies.syncToolbar();
    }

    return { render };
}

/**
The suite names as real text beside the image: the sheet is one `role="img"`, so without this
the whole model would be a single label to assistive technology. It is deliberately outside the
SVG, so an export never carries it.
*/
function markerSummary(current: MindsetsModel): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'sr-only';
    wrapper.dataset.markerSummary = '';
    if (current.markers.length === 0) {
        return wrapper;
    }
    const heading = document.createElement('h2');
    heading.textContent = 'Test suites';
    wrapper.append(heading);
    const list = document.createElement('ul');
    for (const marker of current.markers) {
        const region = mindsetAt(current.regions, marker.at);
        const item = document.createElement('li');
        const name = marker.text.trim() === '' ? 'Empty suite' : marker.text.trim();
        item.textContent = `${name} — ${region?.label ?? 'Avoid zone'}`;
        list.append(item);
    }
    wrapper.append(list);
    return wrapper;
}
