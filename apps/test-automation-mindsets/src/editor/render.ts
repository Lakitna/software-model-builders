/**
 * The mindsets render cycle: rebuild the sheet from the model, replace the canvas, and sync the
 * toolbar to the model the author is now looking at.
 *
 * Moved out of the editor monolith so `editor.ts` stays a thin entry.
 */

import { isDarkMode } from '@repo/theme';

import { mindsetAt, viewOf, type MindsetsModel } from '../model';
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
            dependencies.canvas.replaceChildren(result.svg, sheetInventory(dependencies.model()));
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
The sheet's words as real text beside the image: the sheet is one `role="img"`, so without this the
whole model would be a single label to assistive technology. It names the regions the sheet draws,
the shown avoid zones and the test suites. It is deliberately outside the SVG, so an export never
carries it.
*/
function sheetInventory(current: MindsetsModel): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'sr-only';
    wrapper.dataset.markerSummary = '';
    const view = viewOf(current);
    if (view.regionLabels) {
        wrapper.append(heading('Mindsets'), listOf(current.regions.map((region) => region.label)));
        if (view.avoidZones) {
            wrapper.append(heading('Avoid zones'), listOf(current.avoid.map(() => 'Avoid')));
        }
    }
    if (current.markers.length > 0) {
        wrapper.append(heading('Test suites'));
        const list = document.createElement('ul');
        for (const marker of current.markers) {
            const region = mindsetAt(current.regions, marker.at);
            const item = document.createElement('li');
            const name = marker.text.trim() === '' ? 'Empty suite' : marker.text.trim();
            item.textContent = `${name} — ${(region === undefined ? undefined : region.label) ?? 'Avoid zone'}`;
            list.append(item);
        }
        wrapper.append(list);
    }
    return wrapper;
}

function heading(text: string): HTMLHeadingElement {
    const element = document.createElement('h2');
    element.textContent = text;
    return element;
}

function listOf(labels: readonly string[]): HTMLUListElement {
    const list = document.createElement('ul');
    for (const label of labels) {
        const item = document.createElement('li');
        item.textContent = label;
        list.append(item);
    }
    return list;
}
