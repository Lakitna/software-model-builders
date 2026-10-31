import { MAX_OPACITY, MIN_OPACITY, presetSwatchesFor } from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import {
    type ColorPicker,
    createColorPicker,
    createPresetPicker,
    createShapeFillControls,
} from '@repo/ui';
import { createCanvasEvents } from './editor/canvas-events';
import { createInlineEdit } from './editor/editing';
import { createSelectionUi } from './editor/selection-ui';
import type { EditorContext } from './editor/state';
import { divider, toolButton } from './editor/toolbar-kit';
import { createWidthField } from './editor/width-field';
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
} from './model';
import { renderPyramidSvg } from './render';
import { getActiveStyle } from './style-state';
import type { PyramidStyle } from './styles/types';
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

export interface EditorHost {
    getModel(): PyramidModel;
    /**
    A finished change: push to history, re-render everything, sync URL.
    */
    onCommit(): void;
    /**
    An in-progress change (dragging, live typing): sync the URL only.
    */
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface PyramidEditor {
    /**
    Rebuild canvas, selection UI and toolbar from the current model.
    */
    render(): void;
    didDeleteSelected(): boolean;
    clearSelection(): void;
}

/**
 * The WYSIWYG editor: a formatting toolbar directly above the pyramid canvas, click-to-select
 * layers, drag handles on the selected layer's edges for widths, vertical drag-and-drop to
 * reorder layers, inline "+" handles to insert layers, and single-click text editing right
 * where it is displayed.
 */
export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHost
): PyramidEditor {
    /**
    The editor's mutable state, in one object. The extracted modules receive this same object, so a
    write through `context` is a write the editor sees — there is no second binding to keep in step.
    */
    const context: EditorContext = {
        selected: undefined,
        svg: undefined,
        widthDrag: undefined,
        hoveredLayer: undefined,
        layerDrag: undefined,
    };

    /**
    The live model. The editor never holds a copy — every read goes through the host.
    */
    function model(): PyramidModel {
        return host.getModel();
    }

    /**
    Inline text editing: one input at a time, over the clicked text. See `editor/editing.ts`.
    */
    const inlineEdit = createInlineEdit({
        host,
        model: () => model(),
        render: () => {
            render();
        },
        canvas: canvasElement,
    });

    /**
    Canvas events and the drags. See `editor/canvas-events.ts`.
    */
    const canvasEvents = createCanvasEvents({
        context,
        host,
        inlineEdit,
        canvas: canvasElement,
        toolbar: toolbarElement,
        model: () => model(),
        render: () => {
            render();
        },
        renderSelectionUi: () => {
            selectionUi.render();
        },
    });
    canvasEvents.attach();

    /**
    The selection outline, width handles and insert buttons. See `editor/selection-ui.ts`.
    */
    const selectionUi = createSelectionUi({
        context,
        host,
        canvas: canvasElement,
        model: () => model(),
        style: () => getActiveStyle(),
        isDark: () => isDarkMode(),
        canvasEvents,
    });

    // --- Toolbar -------------------------------------------------------------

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

    function renderToolbar(): void {
        disposePickers();
        toolbarElement.textContent = '';

        const m = model();
        const selectedLayer = context.selected;
        const hasSelection = selectedLayer !== undefined && selectedLayer < m.layers.length;

        const undoButton = toolButton('↶', 'Undo (Ctrl+Z)', () => {
            host.undo();
        });
        undoButton.disabled = !host.canUndo();
        const redoButton = toolButton('↷', 'Redo (Ctrl+Y or Ctrl+Shift+Z)', () => {
            host.redo();
        });
        redoButton.disabled = !host.canRedo();
        toolbarElement.append(undoButton, redoButton, divider());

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

        toolbarElement.append(presetSelect, shapeSelect);

        if (!hasSelection) {
            return;
        }
        {
            const upButton = toolButton('↑', 'Move the selected layer up', () => {
                const index = context.selected;
                if (index === undefined || index === 0) {
                    return;
                }

                moveLayer(m, index, -1);

                context.selected = index - 1;
                host.onCommit();
            });
            upButton.disabled = selectedLayer === 0;
            const downButton = toolButton('↓', 'Move the selected layer down', () => {
                const index = context.selected;
                if (index === undefined || index === m.layers.length - 1) {
                    return;
                }

                moveLayer(m, index, 1);

                context.selected = index + 1;
                host.onCommit();
            });
            downButton.disabled = selectedLayer === m.layers.length - 1;
            const layerDeleteControl = toolButton(
                '🗑 Delete',
                'Delete the selected layer (Del)',
                () => {
                    didDeleteSelected();
                }
            );
            layerDeleteControl.disabled = !canRemoveLayer(m);
            toolbarElement.append(divider(), upButton, downButton, layerDeleteControl);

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
                shape: () => model().layers[selectedIndex],
                fills: () => getActiveStyle().fills,
                index: () => selectedIndex,
                ink: () => {
                    const active = getActiveStyle();
                    return isDarkMode() ? active.canvas.dark.ink : active.canvas.light.ink;
                },
                repaint: () => {
                    // Canvas only: `renderCanvas` leaves the toolbar (and the open picker) intact and
                    // keeps the selection, unlike `host.onLive`, which re-renders the whole editor.
                    renderCanvas();
                },
                onLive: () => {
                    host.onLive();
                },
                defaultOpacity: DEFAULT_LAYER_OPACITY,
                opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
                solidLabel: 'Layer colour',
                patch: {
                    opacity(_shape, value) {
                        const fill = context.svg?.querySelector(
                            `path.layer-fill[data-layer-index="${CSS.escape(String(selectedIndex))}"]`
                        );
                        fill?.setAttribute('fill-opacity', String(value));
                    },
                    stop(_shape, stopIndex, hex) {
                        // Per-layer ids make live stop editing possible without touching other layers.
                        const stopElement = context.svg?.querySelectorAll(
                            `#pyr-grad-${String(selectedIndex)} stop`
                        )[stopIndex];
                        stopElement?.setAttribute('stop-color', hex);
                    },
                    hatch(_shape, hex) {
                        // Per-layer ids make live tinting possible without touching other layers.
                        const line = context.svg?.querySelector(
                            `#pyr-pat-${String(selectedIndex)} path`
                        );
                        line?.setAttribute('stroke', hex);
                        const dot = context.svg?.querySelector(
                            `#pyr-pat-${String(selectedIndex)} circle`
                        );
                        dot?.setAttribute('fill', hex);
                    },
                    solid(_shape, hex) {
                        const poly = context.svg?.querySelector(
                            `path.layer-fill[data-layer-index="${CSS.escape(String(selectedIndex))}"]`
                        );
                        poly?.setAttribute('fill', hex);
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

            const widthField = createWidthField(m, { canvasEvents, host });

            toolbarElement.append(
                ...fillControls,
                widthField(selectedIndex, 'Top'),
                widthField(selectedIndex + 1, 'Bottom')
            );
        }
    }

    function render(): void {
        // A pending inline edit is committed before the DOM it lives in is replaced.
        if (inlineEdit.hasActive()) {
            inlineEdit.commitActive();
            return; // onCommit already triggered a re-render via the host
        }
        renderCanvas();
        renderToolbar();
    }

    /**
    Rebuild the canvas and its overlay, leaving the toolbar — and any open picker — alone. The fill
    tabs need this: they rewrite a layer's fill, which invalidates the SVG defs, but a toolbar rebuild
    would destroy the picker the user is still working in.
    */
    function renderCanvas(): void {
        canvasElement.textContent = '';
        canvasElement.classList.add('editing');
        context.svg = renderPyramidSvg(model(), {
            isEditing: true,
            isDark: isDarkMode(),
            style: getActiveStyle(),
        });
        canvasElement.append(context.svg);
        selectionUi.render();
        const { layerDrag } = context;
        if (layerDrag?.started !== true) {
            return;
        }
        context.svg
            .querySelectorAll(`path[data-layer-index="${CSS.escape(String(layerDrag.from))}"]`)
            .forEach((shape) => {
                shape.setAttribute('opacity', '0.45');
            });
    }

    function didDeleteSelected(): boolean {
        const index = context.selected;
        if (index === undefined) {
            return false;
        }
        const m = model();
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

    function clearSelection(): void {
        if (context.selected === undefined) {
            return;
        }

        context.selected = undefined;
        render();
    }

    return {
        render,
        didDeleteSelected,
        clearSelection,
    };
}
