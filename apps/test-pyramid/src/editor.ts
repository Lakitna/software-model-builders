import {
    MAX_OPACITY,
    MIN_OPACITY,
    clampPatternScale,
    insertGradientStop,
    normalizeGradientAngle,
    presetSwatchesFor,
    removeGradientStop,
    shapeOpacity,
} from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import { type ColorPicker, createColorPicker } from '@repo/ui';
import { createCanvasEvents } from './editor/canvas-events';
import { createInlineEdit } from './editor/editing';
import { createSelectionUi } from './editor/selection-ui';
import type { EditorContext } from './editor/state';
import { divider, toolButton } from './editor/toolbar-kit';
import { createWidthField } from './editor/width-field';
import { type FillChipGroups, fillChipsFor, fillChoiceOf, fillSelectionFor } from './fill-options';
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
    moveLayer,
    removeLayer,
} from './model';
import { effectiveLayerGradient, effectiveLayerPattern, renderPyramidSvg } from './render';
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
            const selectedIndex = selected;

            /**
            Apply one fill choice to this layer. The vocabulary lives in `@repo/styles`, so the two
            builders cannot drift apart; the picker's chips hand back these same values. The picker
            commits afterwards, so this only touches the model.
            */
            const applyFillChoice = (value: string, colour: string): FillChipGroups => {
                const choice = fillChoiceOf(value);
                if (choice === undefined) {
                    return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
                }
                delete layer.fillPattern;
                delete layer.gradientColors;
                switch (choice.kind) {
                    case 'styleDefault': {
                        delete layer.colorCustom;
                        break;
                    }
                    case 'customColor': {
                        // Paint the colour the picker is showing, not whatever the layer carried
                        // before: the chip the user pressed showed that colour.
                        layer.colorCustom = true;
                        layer.color = colour;
                        break;
                    }
                    case 'pattern': {
                        // The same rule for a hatch: the colour the picker previewed in the tile is
                        // the colour the hatch paints, so the two can never disagree.
                        layer.fillPattern = choice.name;
                        layer.patternColor = colour;
                        delete layer.colorCustom;
                        break;
                    }
                    case 'customGradient': {
                        // Seed from what the layer shows now, so switching to custom never changes
                        // the look — it just unlocks the stops. A style that ships no gradients has
                        // nothing to inherit, so the seed is the one the popover displayed.
                        const current = effectiveLayerGradient(style, layer, selectedIndex);
                        layer.gradientColors = current
                            ? [...current.stops]
                            : fillChipsFor(
                                  style,
                                  layer,
                                  layer.color,
                                  selectedIndex,
                                  ink
                              ).gradientStops.map((chip) => chip.background);
                        delete layer.colorCustom;
                        break;
                    }
                    case 'styleGradient': {
                        // `.at()` keeps "this style may not ship that many gradients" representable.
                        const gradient = (style.fills.gradients ?? []).at(choice.index);
                        if (gradient !== undefined) {
                            layer.gradientColors = [...gradient.stops];
                        }
                        delete layer.colorCustom;
                        break;
                    }
                    default: {
                        break;
                    }
                }
                // A density belongs to the hatch that is painted: leaving Pattern drops it, while
                // switching hatch to hatch keeps it, so the Scale row stays where the user put it.
                if (choice.kind !== 'pattern') {
                    delete layer.patternScale;
                }
                // An angle belongs to the ramp it describes: leaving Gradient drops it.
                if (choice.kind !== 'customGradient' && choice.kind !== 'styleGradient') {
                    delete layer.gradientAngle;
                }
                // Repaint the canvas alone: `renderCanvas` leaves the toolbar (and the open picker)
                // intact and keeps the selection, unlike `host.onLive`, which re-renders the whole
                // editor and drops it. History is written when the picker closes.
                renderCanvas();
                // Hand the chips back: a gradient choice rewrites the stops, and the Gradient tab has
                // to show the ones the layer now has rather than the ones it was holding.
                return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
            };

            /**
            Is this layer painted with a hatch *right now*? Checked per input rather than once, because
            the picker can change the fill kind while it is still open.
            */
            const isTintingPatternNow = (): boolean => {
                const pattern = effectiveLayerPattern(style, layer, selectedIndex, ink);
                return pattern !== undefined && pattern.name !== 'none';
            };

            // For hatched layers the picker tints the pattern (keeping the hatch style), for gradient
            // layers it edits the stops the Gradient tab selects, and for solid layers it sets the
            // layer's own colour. One picker in every case: a gradient is authored inside the popover,
            // not through a toolbar swatch per stop. It is also this layer's only opacity control:
            // its alpha row writes `layer.opacity` — the picker's alpha row is the app's only opacity
            // control.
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
            /**
            The gradient stop the open popover points at. Stops are edited in there, so this index is
            what `onInput` writes to and the toolbar keeps a single swatch.
            */
            let activeStop = 0;
            /**
            What the popover's editor starts on: the gradient's first stop for a gradient layer, the
            hatch's ink for a hatched one, else the layer's own colour.
            */
            const editorSeed = isTintingPattern
                ? (layer.patternColor ?? patternColor)
                : (customStops?.[0] ?? layer.color);
            let editorLabel = 'Layer colour';
            if (isTintingPattern) {
                editorLabel = 'Pattern colour';
            }
            if (isCustomGradient) {
                editorLabel = 'Gradient colour';
            }

            const fillControls: HTMLElement[] = [];
            const picker = createColorPicker({
                ariaLabel: editorLabel,
                value: editorSeed,
                alpha: {
                    min: MIN_OPACITY,
                    max: MAX_OPACITY,
                    read: () => shapeOpacity(layer, DEFAULT_LAYER_OPACITY),
                },
                presets,
                fills: {
                    value: fillSelectionFor(layer),
                    chips: fillChipsFor(style, layer, layer.color, selectedIndex, ink),
                    select: applyFillChoice,
                    selectStop: (index) => {
                        activeStop = index;
                    },
                    pattern: {
                        setScale: (scale) => {
                            layer.patternScale = clampPatternScale(scale);
                            // Canvas only: the toolbar, the popover and the selection survive.
                            renderCanvas();
                            return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
                        },
                    },
                    gradient: {
                        setAngle: (angle) => {
                            layer.gradientAngle = normalizeGradientAngle(angle);
                            renderCanvas();
                            return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
                        },
                        addStop: () => {
                            // `activeStop` is the picker's, told through `selectStop`: the new stop goes
                            // right after the one being edited, coloured by its neighbours.
                            layer.gradientColors = insertGradientStop(
                                layer.gradientColors ?? [],
                                activeStop
                            );
                            renderCanvas();
                            return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
                        },
                        removeStop: () => {
                            layer.gradientColors = removeGradientStop(
                                layer.gradientColors ?? [],
                                activeStop
                            );
                            renderCanvas();
                            return fillChipsFor(style, layer, layer.color, selectedIndex, ink);
                        },
                    },
                },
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
                    // A gradient is authored in the popover: its Gradient tab picks the stop, and this
                    // writes the colour onto that stop. Checked per input, because the picker can turn
                    // the layer into a gradient while it is still open.
                    const stops = layer.gradientColors;
                    if (
                        stops !== undefined &&
                        layer.colorCustom !== true &&
                        layer.fillPattern === undefined
                    ) {
                        stops[activeStop] = hex;
                        // Surgical update of this layer's own gradient def (per-layer ids make
                        // live editing possible without touching other layers).
                        const stopElement = context.svg?.querySelectorAll(
                            `#pyr-grad-${String(selectedIndex)} stop`
                        )[activeStop];
                        stopElement?.setAttribute('stop-color', hex);
                        host.onLive();
                        return;
                    }
                    // Read the hatch at input time: the picker's Pattern tab can apply one while
                    // this popover is still open, and the colour must land on the hatch.
                    if (isTintingPatternNow()) {
                        layer.patternColor = hex;
                        // Surgical update of this layer's own pattern def — per-layer ids make
                        // live tinting possible without touching other layers.
                        if (svg && selected !== undefined) {
                            const line = svg.querySelector(`#pyr-pat-${String(selected)} path`);
                            line?.setAttribute('stroke', hex);
                            const dot = svg.querySelector(`#pyr-pat-${String(selected)} circle`);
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

            const widthField = createWidthField(m, { canvasEvents, host });

            toolbarElement.append(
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
