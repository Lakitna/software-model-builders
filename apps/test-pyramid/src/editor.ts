import { MAX_OPACITY, MIN_OPACITY, presetSwatchesFor, shapeOpacity } from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import { type ColorPicker, createColorPicker } from '@repo/ui';
import { createCanvasEvents } from './editor/canvas-events';
import { createInlineEdit } from './editor/editing';
import { createSelectionUi } from './editor/selection-ui';
import type { EditorContext } from './editor/state';
import { divider, toolButton } from './editor/toolbar-kit';
import { createWidthField } from './editor/width-field';
import { fillOptionsFor, fillSelectionFor } from './fill-options';
import {
    DEFAULT_LAYER_OPACITY,
    MIN_LAYERS,
    PRESETS,
    type PyramidModel,
    SHAPES,
    SHAPE_LABELS,
    type ShapeName,
    applyShape,
    canRemoveLayer,
    clampOpacity,
    cloneModel,
    isPatternName,
    moveLayer,
    removeLayer,
} from './model';
import { effectiveLayerGradient, effectiveLayerPattern, renderPyramidSvg } from './render';
import { getActiveStyle } from './style-state';
import type { PyramidStyle } from './styles/types';
/**
Narrow a `<select>` value to a shape name: the select is built from the same table.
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
    let selected: number | undefined;
    let svg: SVGSVGElement | undefined;
    let widthDrag: { edge: number; side: 'left' | 'right' } | undefined;
    let hoveredLayer: number | undefined;
    let layerDrag: { from: number; insertAt: number; startY: number; started: boolean } | undefined;

    /**
    The editor's mutable state, shared with the extracted modules. A write through `context` is a
    write to this closure's own binding.
    */
    const context: EditorContext = {
        get selected() {
            return selected;
        },
        set selected(value) {
            selected = value;
        },
        get svg() {
            return svg;
        },
        set svg(value) {
            svg = value;
        },
        get widthDrag() {
            return widthDrag;
        },
        set widthDrag(value) {
            widthDrag = value;
        },
        get hoveredLayer() {
            return hoveredLayer;
        },
        set hoveredLayer(value) {
            hoveredLayer = value;
        },
        get layerDrag() {
            return layerDrag;
        },
        set layerDrag(value) {
            layerDrag = value;
        },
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
        const hasSelection = selected !== undefined && selected < m.layers.length;

        const undoButton = toolButton('↶', 'Undo (Ctrl+Z)', () => {
            host.undo();
        });
        undoButton.disabled = !host.canUndo();
        const redoButton = toolButton('↷', 'Redo (Ctrl+Y or Ctrl+Shift+Z)', () => {
            host.redo();
        });
        redoButton.disabled = !host.canRedo();
        toolbarElement.append(undoButton, redoButton, divider());

        const presetSelect = document.createElement('select');
        presetSelect.className = 'tool-select';
        presetSelect.title = 'Replace the entire pyramid with a preset';
        presetSelect.setAttribute('aria-label', 'Use preset');
        const presetPlaceholder = document.createElement('option');
        presetPlaceholder.value = '';
        presetPlaceholder.textContent = 'Use preset…';
        presetSelect.append(presetPlaceholder);
        for (const [index, preset] of PRESETS.entries()) {
            const option = document.createElement('option');
            option.value = String(index);
            option.textContent = preset.name;
            presetSelect.append(option);
        }
        presetSelect.addEventListener('change', () => {
            if (presetSelect.value === '') {
                return;
            }
            // Clone: presets hold static data and the editor mutates models in place.
            const fresh = cloneModel(PRESETS[Number(presetSelect.value)].data);
            m.version = fresh.version;
            m.title = fresh.title;
            m.descriptor = fresh.descriptor;
            m.layers = fresh.layers;
            m.widths = fresh.widths;
            presetSelect.value = '';
            selected = undefined;
            host.onCommit();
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

        if (!hasSelection || selected === undefined) {
            return;
        }
        {
            const upButton = toolButton('↑', 'Move the selected layer up', () => {
                if (selected === undefined || selected === 0) {
                    return;
                }

                moveLayer(m, selected, -1);

                selected -= 1;
                host.onCommit();
            });
            upButton.disabled = selected === 0;
            const downButton = toolButton('↓', 'Move the selected layer down', () => {
                if (selected === undefined || selected === m.layers.length - 1) {
                    return;
                }

                moveLayer(m, selected, 1);

                selected += 1;
                host.onCommit();
            });
            downButton.disabled = selected === m.layers.length - 1;
            const layerDeleteControl = toolButton(
                '🗑 Delete',
                'Delete the selected layer (Del)',
                () => {
                    didDeleteSelected();
                }
            );
            layerDeleteControl.disabled = !canRemoveLayer(m);
            toolbarElement.append(divider(), upButton, downButton, layerDeleteControl);

            const layer = m.layers[selected];
            const style = getActiveStyle();

            // Fill-mode select: which fills this style offers, and which one the layer is showing —
            // both pure functions, so the menu cannot disagree with the renderer's precedence.
            const fillSelect = document.createElement('select');
            fillSelect.className = 'tool-select';
            fillSelect.title = 'How this layer is filled';
            fillSelect.setAttribute('aria-label', 'Layer fill');
            const fillOptions = fillOptionsFor(style, layer);
            for (const option of fillOptions) {
                const element = document.createElement('option');
                element.value = option.value;
                element.textContent = option.label;
                fillSelect.append(element);
            }
            fillSelect.value = fillSelectionFor(layer);
            const selectedIndex = selected;
            fillSelect.addEventListener('change', () => {
                const { value } = fillSelect;
                delete layer.fillPattern;
                delete layer.gradientColors;
                if (value === '') {
                    delete layer.colorCustom;
                } else if (value === 'color') {
                    layer.colorCustom = true;
                } else if (value.startsWith('pat:')) {
                    const pattern = value.slice(4);
                    if (isPatternName(pattern)) {
                        layer.fillPattern = pattern;
                    }
                    delete layer.colorCustom;
                } else if (value === 'grad:custom') {
                    // Seed the custom gradient with the stops the layer currently shows,
                    // so switching to custom never changes the look — it just unlocks it.
                    const current = effectiveLayerGradient(style, layer, selectedIndex);
                    layer.gradientColors = current
                        ? [...current.stops]
                        : [layer.color, layer.color];
                    delete layer.colorCustom;
                }
                host.onCommit();
            });

            // For hatched layers the picker tints the pattern (keeping the hatch style);
            // for custom-gradient layers one picker per stop edits the gradient itself;
            // for solid layers it sets the layer's own colour. The solid/tint picker is also this
            // layer's only opacity control: its alpha row writes `layer.opacity` (PLAN2.md §3).
            const isDark = isDarkMode();
            const { ink } = isDark ? style.canvas.dark : style.canvas.light;
            const palette = paletteForPresets(style, isDark);
            const presets = presetSwatchesFor({ fills: style.fills, palette });
            const layerPattern = effectiveLayerPattern(style, layer, selected, ink);
            const isTintingPattern = layerPattern !== undefined && layerPattern.name !== 'none';
            const patternColor = layerPattern?.color ?? layer.color;
            const customStops = layer.gradientColors;
            const isCustomGradient =
                customStops !== undefined &&
                layer.colorCustom !== true &&
                layer.fillPattern === undefined;

            const fillControls: HTMLElement[] = [];
            if (isCustomGradient) {
                const stops = customStops;
                let stopLabels: string[];
                if (stops.length === 2) {
                    stopLabels = ['start', 'end'];
                } else if (stops.length === 3) {
                    stopLabels = ['start', 'middle', 'end'];
                } else {
                    stopLabels = stops.map((_, index) => `colour ${String(index + 1)}`);
                }
                for (const [stopIndex, stop] of stops.entries()) {
                    // No alpha: a stop cannot carry one, and the toolbar says so on hover.
                    const picker = createColorPicker({
                        ariaLabel: `Gradient ${stopLabels[stopIndex]}`,
                        value: stop,
                        presets,
                        onInput: (hex) => {
                            stops[stopIndex] = hex;
                            // Surgical update of this layer's own gradient def (per-layer ids
                            // make live editing possible without touching other layers).
                            const stopElement = context.svg?.querySelectorAll(
                                `#pyr-grad-${String(selectedIndex)} stop`
                            )[stopIndex];
                            stopElement?.setAttribute('stop-color', hex);
                            host.onLive();
                        },
                        onChange: () => {
                            host.onCommit();
                        },
                    });
                    activePickers.push(picker);
                    fillControls.push(picker.element);
                }
            } else {
                const picker = createColorPicker({
                    ariaLabel: isTintingPattern ? 'Pattern colour' : 'Layer colour',
                    value: isTintingPattern ? (layer.patternColor ?? patternColor) : layer.color,
                    alpha: {
                        min: MIN_OPACITY,
                        max: MAX_OPACITY,
                        read: () => shapeOpacity(layer, DEFAULT_LAYER_OPACITY),
                    },
                    presets,
                    isEditableTarget: (target) =>
                        target instanceof Element && target.closest('[data-edit-field]') !== null,
                    onInput: (hex, alpha) => {
                        if (alpha !== undefined) {
                            layer.opacity = clampOpacity(alpha);
                            // Paint the new opacity now: a slider no longer commits on release, so
                            // nothing else would repaint until Done.
                            const fill = context.svg?.querySelector(
                                `path.layer-fill[data-layer-index="${CSS.escape(
                                    String(selectedIndex)
                                )}"]`
                            );
                            fill?.setAttribute(
                                'fill-opacity',
                                String(shapeOpacity(layer, DEFAULT_LAYER_OPACITY))
                            );
                        }
                        if (isTintingPattern) {
                            layer.patternColor = hex;
                            // Surgical update of this layer's own pattern def — per-layer ids make
                            // live tinting possible without touching other layers.
                            if (svg && selected !== undefined) {
                                const line = svg.querySelector(`#pyr-pat-${String(selected)} path`);
                                line?.setAttribute('stroke', hex);
                                const dot = svg.querySelector(
                                    `#pyr-pat-${String(selected)} circle`
                                );
                                dot?.setAttribute('fill', hex);
                            }
                            host.onLive();
                            return;
                        }
                        layer.color = hex;
                        // A hand-picked colour is data now: it beats style defaults AND overrides.
                        layer.colorCustom = true;
                        delete layer.fillPattern;
                        delete layer.gradientColors;
                        fillSelect.value = 'color';
                        // Surgical fill update: rebuilding the toolbar would close the picker.
                        if (svg && selected !== undefined) {
                            const poly = svg.querySelector(
                                `path.layer-fill[data-layer-index="${CSS.escape(String(selected))}"]`
                            );
                            poly?.setAttribute('fill', hex);
                        }
                        host.onLive();
                    },
                    onChange: () => {
                        // Store opacity only when it differs from the default, so the payload and
                        // the URL stay as small as they were before the picker owned alpha.
                        if (layer.opacity === DEFAULT_LAYER_OPACITY) {
                            delete layer.opacity;
                        }
                        host.onCommit();
                    },
                });
                activePickers.push(picker);
                fillControls.push(picker.element);
            }

            const widthField = createWidthField(m, { canvasEvents, host });

            toolbarElement.append(
                fillSelect,
                ...fillControls,
                widthField(selected, 'Top'),
                widthField(selected + 1, 'Bottom')
            );
        }
    }

    function render(): void {
        // A pending inline edit is committed before the DOM it lives in is replaced.
        if (inlineEdit.hasActive()) {
            inlineEdit.commitActive();
            return; // onCommit already triggered a re-render via the host
        }
        canvasElement.textContent = '';
        canvasElement.classList.add('editing');
        svg = renderPyramidSvg(model(), {
            isEditing: true,
            isDark: isDarkMode(),
            style: getActiveStyle(),
        });
        canvasElement.append(svg);
        selectionUi.render();
        if (layerDrag?.started === true) {
            svg.querySelectorAll(
                `path[data-layer-index="${CSS.escape(String(layerDrag.from))}"]`
            ).forEach((shape) => {
                shape.setAttribute('opacity', '0.45');
            });
        }
        renderToolbar();
    }

    function didDeleteSelected(): boolean {
        if (selected === undefined) {
            return false;
        }
        const m = model();
        if (selected < 0 || selected >= m.layers.length || m.layers.length <= MIN_LAYERS) {
            return false;
        }
        removeLayer(m, selected);
        if (selected >= m.layers.length) {
            selected = m.layers.length - 1;
        }
        host.onCommit();
        return true;
    }

    function clearSelection(): void {
        if (selected === undefined) {
            return;
        }

        selected = undefined;
        render();
    }

    return {
        render,
        didDeleteSelected,
        clearSelection,
    };
}
