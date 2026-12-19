/**
 * The pyramid's formatting toolbar: presets, the shape select, the layer controls (reorder, delete),
 * the fill picker and the two width fields.
 *
 * Built through `@repo/ui`'s `createToolbarComposer` for the layer buttons and divider, and the shared
 * flat `createToolbar` for the leading undo/redo + preset row. Rebuilt from scratch on every render;
 * the colour pickers it mounts are destroyed first because each owns a popover parked in
 * `document.body`.
 *
 * Moved out of `editor.ts`. The editor keeps only the wiring.
 */

import { MAX_OPACITY, MIN_OPACITY, presetSwatchesFor } from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import {
    type ColorPicker,
    type EditorHandlers,
    createColorPicker,
    createPresetPicker,
    createShapeFillControls,
    createToolbar,
    createToolbarComposer,
} from '@repo/ui';

import {
    DEFAULT_LAYER_OPACITY,
    type GeneratorLayer,
    MIN_LAYERS,
    PRESETS,
    type PyramidModel,
    SHAPES,
    SHAPE_LABELS,
    type ShapeName,
    applyShape,
    canRemoveLayer,
    cloneModel,
    moveLayer,
    removeLayer,
} from '../model';
import { getActiveStyle } from '../style-state';
import type { PyramidStyle } from '../styles/types';
import { createWidthField } from './domain/width-field';
import type { Selection } from './selection';
import type { EditorContext } from './state';

/**
Narrow a shape name: the shape table is the register of what exists.
*/
function isShapeName(value: string): value is ShapeName {
    return Object.hasOwn(SHAPE_LABELS, value);
}

/**
The style's palette for a theme. Presets use it even when the fill rule ignores it (classic is
data-driven), because it is exactly what a user wants to pick from.
*/
function paletteForPresets(style: PyramidStyle, isDark: boolean): readonly string[] {
    return isDark ? style.layers.palette.dark : style.layers.palette.light;
}

export interface EditorToolbarDependencies {
    readonly toolbarElement: HTMLElement;
    readonly context: EditorContext;
    readonly host: EditorHandlers<PyramidModel>;
    readonly selection: Selection;
    model(): PyramidModel;
}

export interface EditorToolbar {
    renderToolbar(): void;
    didDeleteSelected(): boolean;
}

export function createEditorToolbar(dependencies: EditorToolbarDependencies): EditorToolbar {
    const { context, host, toolbarElement } = dependencies;

    /**
    The colour pickers mounted in the toolbar. `renderToolbar` destroys them before it rebuilds,
    because each picker owns a popover parked in `document.body` (never in the toolbar itself).
    */
    let activePickers: ColorPicker[] = [];

    function disposePickers(): void {
        for (const picker of activePickers) {
            picker.destroy();
        }
        activePickers = [];
    }

    function didDeleteSelected(): boolean {
        const index = context.selected;
        if (index === undefined) {
            return false;
        }
        const m = dependencies.model();
        if (index < 0 || index >= m.layers.length || m.layers.length <= MIN_LAYERS) {
            return false;
        }
        removeLayer(m, index);
        if (index >= m.layers.length) {
            context.selected = m.layers.length - 1;
        }
        host.onCommit();
        return true;
    }

    function renderToolbar(): void {
        disposePickers();
        toolbarElement.textContent = '';

        const m = dependencies.model();
        const selectedLayer = context.selected;
        const hasSelection = selectedLayer !== undefined && selectedLayer < m.layers.length;

        const presetSelect = createPresetPicker({
            presets: PRESETS,
            className: 'tool-select',
            title: 'Replace the entire pyramid with a preset',
            placeholder: 'Use preset…',
            onPick: (index) => {
                // Clone: presets hold static data and the editor mutates models in place.
                const fresh = cloneModel(PRESETS[index].data);
                m.version = fresh.version;
                m.title = fresh.title;
                m.descriptor = fresh.descriptor;
                m.layers = fresh.layers;
                m.widths = fresh.widths;
                context.selected = undefined;
                host.onCommit();
            },
        });

        const shapeSelect = document.createElement('select');
        shapeSelect.className = 'tool-select';
        shapeSelect.title = 'Reshape all edges to a preset';
        shapeSelect.setAttribute('aria-label', 'Apply shape');
        const shapePlaceholder = document.createElement('option');
        shapePlaceholder.value = '';
        shapePlaceholder.textContent = 'Apply shape…';
        shapeSelect.append(shapePlaceholder);
        for (const shape of SHAPES) {
            const option = document.createElement('option');
            option.value = shape;
            option.textContent = SHAPE_LABELS[shape];
            shapeSelect.append(option);
        }
        shapeSelect.addEventListener('change', () => {
            const { value } = shapeSelect;
            if (value === '') {
                return;
            }
            if (isShapeName(value)) {
                applyShape(m, value);
            }
            shapeSelect.value = '';
            host.onCommit();
        });

        const toolbar = createToolbar({
            element: toolbarElement,
            history: host,
            preset: presetSelect,
        });
        toolbar.append(shapeSelect);

        if (!hasSelection) {
            return;
        }
        {
            const composer = createToolbarComposer({ element: toolbarElement });
            composer.divider(toolbarElement);
            composer.button(
                toolbarElement,
                '↑',
                'Move the selected layer up',
                () => {
                    const index = context.selected;
                    if (index === undefined || index === 0) {
                        return;
                    }

                    moveLayer(m, index, -1);

                    context.selected = index - 1;
                    host.onCommit();
                },
                () => (context.selected ?? 0) > 0
            );
            composer.button(
                toolbarElement,
                '↓',
                'Move the selected layer down',
                () => {
                    const index = context.selected;
                    if (index === undefined || index === m.layers.length - 1) {
                        return;
                    }

                    moveLayer(m, index, 1);

                    context.selected = index + 1;
                    host.onCommit();
                },
                () => {
                    const index = context.selected;
                    return index !== undefined && index < dependencies.model().layers.length - 1;
                }
            );
            composer.button(
                toolbarElement,
                '🗑 Delete',
                'Delete the selected layer (Del)',
                () => {
                    didDeleteSelected();
                },
                () => canRemoveLayer(dependencies.model())
            );

            const style = getActiveStyle();
            const selectedIndex = selectedLayer;
            const isDark = isDarkMode();
            const palette = paletteForPresets(style, isDark);
            const presets = presetSwatchesFor({ fills: style.fills, palette });

            /**
            The fill half of the picker, shared with the graph: the menu, the chips, the hatch density,
            the gradient stops and direction, and the live gradient/hatch/solid edits. This builder
            supplies only the selected layer, the canvas-only repaint and the surgical patches.
            */
            const shapeFill = createShapeFillControls<GeneratorLayer>({
                shape: () => dependencies.model().layers[selectedIndex],
                fills: () => getActiveStyle().fills,
                index: () => selectedIndex,
                ink: () => {
                    const active = getActiveStyle();
                    return isDarkMode() ? active.canvas.dark.ink : active.canvas.light.ink;
                },
                repaint: () => {
                    // Canvas only: `renderCanvas` leaves the toolbar (and the open picker) intact and
                    // keeps the selection, unlike `host.onLive`, which re-renders the whole editor.
                    dependencies.selection.renderCanvas();
                },
                onLive: () => {
                    host.onLive();
                },
                defaultOpacity: DEFAULT_LAYER_OPACITY,
                opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
                solidLabel: 'Layer colour',
                patch: {
                    opacity(_shape, value) {
                        const { svg } = context;
                        if (svg === undefined) {
                            return;
                        }
                        const fill = svg.querySelector(
                            `path.layer-fill[data-layer-index="${CSS.escape(String(selectedIndex))}"]`
                        );
                        if (fill !== null) {
                            fill.setAttribute('fill-opacity', String(value));
                        }
                    },
                    stop(_shape, stopIndex, hex) {
                        // Per-layer ids make live stop editing possible without touching other layers.
                        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
                        const stopElement = context.svg?.querySelectorAll(
                            `#pyr-grad-${String(selectedIndex)} stop`
                        )[stopIndex];
                        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
                        stopElement?.setAttribute('stop-color', hex);
                    },
                    hatch(_shape, hex) {
                        const { svg } = context;
                        if (svg === undefined) {
                            return;
                        }
                        // Per-layer ids make live tinting possible without touching other layers.
                        const line = svg.querySelector(`#pyr-pat-${String(selectedIndex)} path`);
                        if (line !== null) {
                            line.setAttribute('stroke', hex);
                        }
                        const dot = svg.querySelector(`#pyr-pat-${String(selectedIndex)} circle`);
                        if (dot !== null) {
                            dot.setAttribute('fill', hex);
                        }
                    },
                    solid(_shape, hex) {
                        const { svg } = context;
                        if (svg === undefined) {
                            return;
                        }
                        const poly = svg.querySelector(
                            `path.layer-fill[data-layer-index="${CSS.escape(String(selectedIndex))}"]`
                        );
                        if (poly !== null) {
                            poly.setAttribute('fill', hex);
                        }
                    },
                },
            });

            const fillControls: HTMLElement[] = [];
            const picker = createColorPicker({
                ariaLabel: shapeFill.label(),
                value: shapeFill.seed(),
                alpha: {
                    min: MIN_OPACITY,
                    max: MAX_OPACITY,
                    read: () => shapeFill.opacity(),
                },
                presets,
                fills: shapeFill.fills(),
                isEditableTarget: (target) =>
                    target instanceof Element && target.closest('[data-edit-field]') !== null,
                onInput: (hex, alpha) => {
                    shapeFill.onInput(hex, alpha);
                },
                onChange: () => {
                    shapeFill.onChange();
                    host.onCommit();
                },
            });
            activePickers.push(picker);
            fillControls.push(picker.element);

            const widthField = createWidthField(m, {
                canvasEvents: dependencies.selection,
                host,
            });

            toolbarElement.append(
                ...fillControls,
                widthField(selectedIndex, 'Top'),
                widthField(selectedIndex + 1, 'Bottom')
            );

            composer.update();
        }
    }

    return { renderToolbar, didDeleteSelected };
}
