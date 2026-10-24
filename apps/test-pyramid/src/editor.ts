import { isDarkMode } from '@repo/theme';
import {
    applyShape,
    canAddLayer,
    canRemoveLayer,
    clampWidth,
    cloneModel,
    insertLayer,
    MAX_WIDTH,
    MIN_LAYERS,
    MIN_WIDTH,
    moveLayer,
    PRESETS,
    removeLayer,
    reorderLayer,
    SHAPE_LABELS,
    SHAPES,
    type PyramidModel,
    type ShapeName,
} from './model';
import {
    edgeGeometry,
    effectiveLayerGradient,
    effectiveLayerPattern,
    layerHeightFor,
    layerPolygonPoints,
    layerShapePath,
    renderPyramidSvg,
    unitFor,
} from './render';
import { getActiveStyle } from './style-state';
import type { PatternName } from './styles/types';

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

const SVG_NS = 'http://www.w3.org/2000/svg';

const PATTERN_LABELS: Record<PatternName, string> = {
    none: 'Plain (no fill)',
    diag45: 'Diagonal hatch',
    'diag-45': 'Reverse diagonal hatch',
    cross: 'Cross hatch',
    dots: 'Dots',
    horizontal: 'Horizontal lines',
};

function hitElement(event: MouseEvent): Element | null {
    return document.elementFromPoint(event.clientX, event.clientY);
}

function dataValue(element: Element, key: string): string | undefined {
    return (element as HTMLElement | SVGElement).dataset[key];
}

function toolButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool';
    button.textContent = text;
    button.title = title;
    button.addEventListener('click', onClick);
    return button;
}

function divider(): HTMLSpanElement {
    const span = document.createElement('span');
    span.className = 'divider';
    return span;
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
    let activeInline: { commit: () => void } | undefined;
    let layerDrag: { from: number; insertAt: number; startY: number; started: boolean } | undefined;

    // --- Canvas event delegation (attached once; canvas content is rebuilt per render) ---
    canvasElement.addEventListener('dblclick', onCanvasDoubleClick);
    canvasElement.addEventListener('pointerdown', onPointerDown);
    canvasElement.addEventListener('pointerover', onCanvasPointerOver);

    function model(): PyramidModel {
        return host.getModel();
    }

    /**
     * Resolve the element under the cursor from coordinates. The DOM is rebuilt whenever an
     * edit commits, so the original event target may already be detached.
     */
    function onCanvasDoubleClick(event: MouseEvent): void {
        if (widthDrag !== undefined || activeInline !== undefined || layerDrag !== undefined)
            return;
        const target = hitElement(event);
        const polygon = target?.closest('path[data-layer-index]');
        if (polygon !== null && polygon !== undefined) {
            startInlineEdit('label', Number(dataValue(polygon, 'layerIndex')));
        }
    }

    /**
     * Track which layer the pointer is over (layer body, chip, label or legend notes row).
     * The hover outline is drawn inside the editing-UI group, which always sits above every
     * layer — no reordering needed, no occlusion by neighboring layers.
     */
    function onCanvasPointerOver(event: PointerEvent): void {
        if (svg === undefined) return;
        const target = event.target as Element;
        let index: number | undefined;
        const hit = target.closest('[data-layer-index]');
        if (
            hit !== null &&
            hit.closest('.editing-ui') === null &&
            (hit.matches('polygon, path') ||
                hit.matches('[data-edit-field]') ||
                hit.matches('rect[data-label-chip]'))
        ) {
            index = Number(dataValue(hit, 'layerIndex'));
        }
        if (index === hoveredLayer) return;
        hoveredLayer = index;
        updateHoverOutline();
    }

    function updateHoverOutline(): void {
        if (svg === undefined) return;
        const ui = svg.querySelector('.editing-ui');
        if (ui === null) return;
        const m = model();
        let group = ui.querySelector('g.hover-ui');
        if (
            hoveredLayer === selected ||
            hoveredLayer === undefined ||
            hoveredLayer >= m.layers.length
        ) {
            group?.remove();
            return;
        }
        if (group === null) {
            group = document.createElementNS(SVG_NS, 'g');
            group.setAttribute('class', 'hover-ui');
            // Below the selection handles/tint but above all layer polygons.
            ui.insertBefore(group, ui.firstChild);
        }
        group.textContent = '';
        const points = layerPolygonPoints(m, hoveredLayer, getActiveStyle());
        for (const cls of ['hover-inner', 'hover-outline']) {
            const polygon = document.createElementNS(SVG_NS, 'polygon');
            polygon.setAttribute('class', cls);
            polygon.setAttribute('points', points);
            group.append(polygon);
        }
    }

    // --- Pointer down: selection, inline editing, insert, drag start ----------
    function onPointerDown(event: PointerEvent): void {
        const rawTarget = event.target as Element;

        // 1. Width resize handle drag
        const handle = rawTarget.closest('.width-handle');
        if (handle !== null) {
            event.preventDefault();
            widthDrag = {
                edge: Number(dataValue(handle, 'edge')),
                side: dataValue(handle, 'side') === 'left' ? 'left' : 'right',
            };
            updateDragBadge();
            // Capture on the persistent canvas so re-renders during the drag are safe.
            canvasElement.setPointerCapture(event.pointerId);
            canvasElement.addEventListener('pointermove', onDragMove);
            canvasElement.addEventListener('pointerup', onDragEnd);
            canvasElement.addEventListener('pointercancel', onDragEnd);
            return;
        }

        // 2. Interactions inside the inline editor itself are the browser's business
        if (rawTarget.closest('.inline-edit') !== null) {
            return;
        }

        // 3. A pending inline edit is committed first, so this same pointer press can open
        //    the next editor / tool in one click.
        if (activeInline !== undefined) {
            activeInline.commit();
        }

        const target = hitElement(event);
        if (target === null) return;

        // 4. Inline "+" handles: insert a layer at this edge and select it.
        const layerAddHandle = target.closest('.add-layer');
        if (layerAddHandle !== null) {
            event.preventDefault();
            const edge = Number(dataValue(layerAddHandle, 'addEdge'));
            if (canAddLayer(model())) {
                insertLayer(model(), edge);
                selected = edge;
                host.onCommit();
            }
            return;
        }

        // 4b. Model-level editable text: title (above) and descriptor (below) the pyramid.
        const modelFieldElement = target.closest(
            '[data-edit-field="title"], [data-edit-field="descriptor"]'
        );
        if (modelFieldElement !== null) {
            startInlineEdit(dataValue(modelFieldElement, 'editField') as 'title' | 'descriptor');
            return;
        }

        const hit = target.closest('[data-layer-index]');
        const next = hit === null ? undefined : Number(dataValue(hit, 'layerIndex'));

        // 5. Editable text: single click selects the layer and opens the inline editor.
        const fieldElement = hit?.closest('[data-edit-field]') ?? undefined;
        if (fieldElement !== undefined && next !== undefined) {
            if (next !== selected) {
                selected = next;
                render();
            }
            startInlineEdit(dataValue(fieldElement, 'editField') as 'label' | 'notes', next);
            return;
        }

        // 6. Layer body: select, and start a potential reorder drag.
        const polygon = target.closest('path[data-layer-index]');
        if (polygon !== null) {
            if (next !== selected) {
                selected = next;
                render();
            }
            const from = Number(dataValue(polygon, 'layerIndex'));
            layerDrag = { from, insertAt: from, startY: event.clientY, started: false };
            canvasElement.setPointerCapture(event.pointerId);
            canvasElement.addEventListener('pointermove', onLayerDragMove);
            canvasElement.addEventListener('pointerup', onLayerDragEnd);
            canvasElement.addEventListener('pointercancel', onLayerDragEnd);
            return;
        }

        // 7. Empty canvas: deselect.
        if (selected === undefined) {
            return;
        }

        selected = undefined;
        render();
    }

    function onLayerDragMove(event: PointerEvent): void {
        if (layerDrag === undefined || svg === undefined) return;
        if (!layerDrag.started) {
            if (Math.abs(event.clientY - layerDrag.startY) < 6) return;
            layerDrag.started = true;
            // Dim the dragged layer in place: a pointermove never rebuilds the SVG.
            svg.querySelectorAll(
                `path[data-layer-index="${CSS.escape(String(layerDrag.from))}"]`
            ).forEach((shape) => {
                shape.setAttribute('opacity', '0.45');
            });
        }
        const ctm = svg.getScreenCTM();
        if (ctm === null) return;
        const point = svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const svgY = point.matrixTransform(ctm.inverse()).y;
        const m = model();
        const style = getActiveStyle();
        const layerHeight = layerHeightFor(m, style);
        // Rows start below the title band (see edgeGeometry), not at the raw padding.
        const bandsTop = edgeGeometry(m, 0, style).y;
        const band = Math.floor((svgY - bandsTop) / layerHeight);
        let insertAt: number;
        if (band < 0) {
            insertAt = 0;
        } else if (band >= m.layers.length) {
            insertAt = m.layers.length;
        } else {
            const within = svgY - (bandsTop + band * layerHeight);
            insertAt = within < layerHeight / 2 ? band : band + 1;
        }
        layerDrag.insertAt = insertAt;
        updateDropIndicator();
    }

    function onLayerDragEnd(): void {
        canvasElement.removeEventListener('pointermove', onLayerDragMove);
        canvasElement.removeEventListener('pointerup', onLayerDragEnd);
        canvasElement.removeEventListener('pointercancel', onLayerDragEnd);
        if (layerDrag === undefined) return;
        const drag = layerDrag;
        layerDrag = undefined;
        if (!drag.started) {
            return; // plain press without movement; selection was handled on pointerdown
        }
        const m = model();
        const to = drag.insertAt > drag.from ? drag.insertAt - 1 : drag.insertAt;
        if (drag.from >= 0 && drag.from < m.layers.length && drag.from !== to) {
            reorderLayer(m, drag.from, to);
            selected = to;
        }
        host.onCommit();
    }

    function onDragMove(event: PointerEvent): void {
        if (widthDrag === undefined || svg === undefined) return;
        const ctm = svg.getScreenCTM();
        if (ctm === null) return;
        const point = svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const svgPoint = point.matrixTransform(ctm.inverse());
        const style = getActiveStyle();
        const { centerX } = edgeGeometry(model(), widthDrag.edge, style);
        // Signed distance per dragged side: past the horizontal middle the width sticks at 0,
        // mirroring the 100 cap at the other end.
        const distance = widthDrag.side === 'right' ? svgPoint.x - centerX : centerX - svgPoint.x;
        const width = clampWidth((distance * 2) / unitFor(model(), style));
        if (width === model().widths[widthDrag.edge]) return;
        model().widths[widthDrag.edge] = width;
        updateGeometryLive();
        host.onLive();
    }

    function onDragEnd(): void {
        if (widthDrag === undefined) return;
        widthDrag = undefined;
        canvasElement.removeEventListener('pointermove', onDragMove);
        canvasElement.removeEventListener('pointerup', onDragEnd);
        canvasElement.removeEventListener('pointercancel', onDragEnd);
        host.onCommit();
    }

    /**
     * Update geometry attributes in place (polygons, outline, handles, toolbar numbers)
     * without rebuilding the toolbar DOM — keeps focused inputs alive.
     */
    function updateGeometryLive(): void {
        if (svg === undefined) return;
        const m = model();
        const style = getActiveStyle();
        for (const index of m.layers.keys()) {
            // Both the fill path and the overlay stroke path share the same geometry.
            const d = layerShapePath(m, index, style);
            svg.querySelectorAll(`path[data-layer-index="${CSS.escape(String(index))}"]`).forEach(
                (shape) => {
                    shape.setAttribute('d', d);
                }
            );
        }
        if (selected !== undefined && selected < m.layers.length) {
            const outline = svg.querySelector('.selection-outline');
            if (outline !== null) {
                outline.setAttribute('points', layerPolygonPoints(m, selected, style));
            }
            const inner = svg.querySelector('.selection-inner');
            if (inner !== null) {
                inner.setAttribute('points', layerPolygonPoints(m, selected, style));
            }
        }
        updateHoverOutline();
        svg.querySelectorAll('.width-handle').forEach((handle) => {
            const element = handle as SVGCircleElement;
            const edge = Number(element.dataset.edge);
            const geometry = edgeGeometry(m, edge, style);
            element.setAttribute(
                'cx',
                String(element.dataset.side === 'left' ? geometry.leftX : geometry.rightX)
            );
            element.setAttribute('cy', String(geometry.y));
        });
        toolbarElement
            .querySelectorAll<HTMLInputElement>('input[data-width-edge]')
            .forEach((input) => {
                const edge = Number(input.dataset.widthEdge);
                if (document.activeElement !== input) {
                    input.value = String(m.widths[edge] ?? 0);
                }
            });
        updateDragBadge();
    }

    /**
     * Create or move the live width badge in place — a drag pointermove must not rebuild the SVG.
     * `renderSelectionUi` draws the same badge for full renders.
     */
    function updateDragBadge(): void {
        if (svg === undefined) return;
        const existing = svg.querySelector<SVGTextElement>('.drag-badge');
        if (widthDrag === undefined) {
            existing?.remove();
            return;
        }
        const m = model();
        const style = getActiveStyle();
        const geometry = edgeGeometry(m, widthDrag.edge, style);
        let badge = existing;
        if (badge === null) {
            badge = document.createElementNS(SVG_NS, 'text');
            badge.setAttribute('text-anchor', 'middle');
            badge.setAttribute('class', 'drag-badge');
            (svg.querySelector('.editing-ui') ?? svg).append(badge);
        }
        badge.setAttribute('x', String(geometry.rightX));
        badge.setAttribute('y', String(geometry.y - 12));
        badge.textContent = String(m.widths[widthDrag.edge] ?? 0);
    }

    /**
     * Create or move the reorder drop line in place. `renderSelectionUi` calls this too, so a full
     * render and a pointermove cannot disagree about where the line goes.
     */
    function updateDropIndicator(): void {
        if (svg === undefined) return;
        const existing = svg.querySelector<SVGLineElement>('.drop-indicator');
        if (layerDrag?.started !== true) {
            existing?.remove();
            return;
        }
        const m = model();
        const style = getActiveStyle();
        const indicatorY =
            edgeGeometry(m, 0, style).y + layerDrag.insertAt * layerHeightFor(m, style);
        let indicator = existing;
        if (indicator === null) {
            const pyramidWidth = edgeGeometry(m, 0, style).centerX * 2;
            indicator = document.createElementNS(SVG_NS, 'line');
            indicator.setAttribute('class', 'drop-indicator');
            indicator.setAttribute('x1', '8');
            indicator.setAttribute('x2', String(pyramidWidth - 8));
            (svg.querySelector('.editing-ui') ?? svg).append(indicator);
        }
        indicator.setAttribute('y1', String(indicatorY));
        indicator.setAttribute('y2', String(indicatorY));
    }

    // --- Inline text editing (WYSIWYG: edit where you see) ------------------
    function startInlineEdit(
        field: 'label' | 'notes' | 'title' | 'descriptor',
        index?: number
    ): void {
        if (svg === undefined || activeInline !== undefined) return;
        const m = model();
        if (index !== undefined && m.layers.at(index) === undefined) return;
        const target = svg.querySelector(
            index === undefined
                ? `[data-edit-field="${field}"]`
                : `[data-edit-field="${field}"][data-layer-index="${String(index)}"]`
        );
        if (target === null) return;

        const targetRect = target.getBoundingClientRect();
        const canvasRect = canvasElement.getBoundingClientRect();
        // Where the value lives: on the model (title/descriptor) or on a layer (label/notes).
        const store: { get(): string; set(value: string): void } =
            index === undefined
                ? {
                      get: () => m[field as 'title' | 'descriptor'] ?? '',
                      set: (value: string) => {
                          m[field as 'title' | 'descriptor'] = value;
                      },
                  }
                : {
                      get: () => m.layers[index][field as 'label' | 'notes'],
                      set: (value: string) => {
                          m.layers[index][field as 'label' | 'notes'] = value;
                      },
                  };
        const current = store.get();
        const isMultiline = field === 'notes' || field === 'descriptor';

        const input = document.createElement(isMultiline ? 'textarea' : 'input');
        input.className = 'inline-edit';
        input.value = current;
        const width = Math.max(isMultiline ? 240 : 160, targetRect.width + 60);
        input.style.width = `${String(width)}px`;
        // Center the editor on the target text (CSS translate(-50%,-50%) completes the centering).
        input.style.left = `${String(targetRect.left + targetRect.width / 2 - canvasRect.left + canvasElement.scrollLeft)}px`;
        input.style.top = `${String(targetRect.top + targetRect.height / 2 - canvasRect.top + canvasElement.scrollTop)}px`;
        if (isMultiline) {
            (input as HTMLTextAreaElement).rows = Math.max(
                2,
                Math.min(8, current.split('\n').length + 1)
            );
        }

        let isDone = false;
        const finish = (isCommit: boolean): void => {
            if (isDone) return;
            isDone = true;
            activeInline = undefined;
            const value = input.value;
            input.remove();
            if (isCommit) {
                store.set(value);
                host.onCommit();
            } else {
                render();
            }
        };
        activeInline = {
            commit: () => {
                finish(true);
            },
        };

        input.addEventListener('blur', () => {
            finish(true);
        });
        input.addEventListener('keydown', (event: Event) => {
            const keyboardEvent = event as KeyboardEvent;
            keyboardEvent.stopPropagation();
            if (keyboardEvent.key === 'Escape') {
                keyboardEvent.preventDefault();
                finish(false);
            } else if (keyboardEvent.key === 'Enter' && (!isMultiline || !keyboardEvent.shiftKey)) {
                keyboardEvent.preventDefault();
                finish(true);
            }
        });

        canvasElement.append(input);
        // Defer focus: the mousedown default action (moving focus away) must not immediately
        // blur the just-opened editor. Caret at end — clicking to edit should not select all.
        globalThis.setTimeout(() => {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        }, 0);
    }

    // --- Toolbar -------------------------------------------------------------
    function renderToolbar(): void {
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
            if (presetSelect.value === '') return;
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
            const value = shapeSelect.value;
            if (value === '') return;
            applyShape(m, value as ShapeName);
            shapeSelect.value = '';
            host.onCommit();
        });

        toolbarElement.append(presetSelect, shapeSelect);

        if (!hasSelection || selected === undefined) return;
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

            // Fill-mode select: styles whose layers are not plain colors (hatch patterns,
            // candy gradients) get per-layer options; 'Custom color' reveals the picker.
            const fillSelect = document.createElement('select');
            fillSelect.className = 'tool-select';
            fillSelect.title = 'How this layer is filled';
            fillSelect.setAttribute('aria-label', 'Layer fill');
            const fillOptions: { value: string; label: string }[] = [
                { value: '', label: 'Style default' },
                { value: 'color', label: 'Custom color' },
            ];
            if (style.fills.mode === 'pattern') {
                const patternNames = new Set(style.fills.patterns.map((pattern) => pattern.name));
                for (const name of patternNames) {
                    fillOptions.push({ value: `pat:${name}`, label: PATTERN_LABELS[name] });
                }
            }
            // The style's predefined gradients stay as the default cycle per layer
            // position; instead of picking a different preset, the user authors their own
            // stops from the currently shown gradient.
            if ((style.fills.gradients ?? []).length > 0 || layer.gradientColors !== undefined) {
                fillOptions.push({ value: 'grad:custom', label: 'Custom gradient' });
            }
            // An override travels with the layer across styles (a hatched layer stays
            // hatched in Cartoon) — keep it visible and resettable even when the current
            // style's own option list doesn't include it.
            const existingPattern = layer.fillPattern;
            if (
                existingPattern !== undefined &&
                fillOptions.every((option) => option.value !== `pat:${existingPattern}`)
            ) {
                fillOptions.push({
                    value: `pat:${existingPattern}`,
                    label: PATTERN_LABELS[existingPattern],
                });
            }
            for (const option of fillOptions) {
                const element = document.createElement('option');
                element.value = option.value;
                element.textContent = option.label;
                fillSelect.append(element);
            }
            let selectedFill = '';
            if (layer.colorCustom === true) {
                selectedFill = 'color';
            } else if (layer.fillPattern !== undefined) {
                selectedFill = `pat:${layer.fillPattern}`;
            } else if (layer.gradientColors !== undefined) {
                selectedFill = 'grad:custom';
            }
            fillSelect.value = selectedFill;
            const selectedIndex = selected;
            fillSelect.addEventListener('change', () => {
                const value = fillSelect.value;
                delete layer.fillPattern;
                delete layer.gradientColors;
                if (value === '') {
                    delete layer.colorCustom;
                } else if (value === 'color') {
                    layer.colorCustom = true;
                } else if (value.startsWith('pat:')) {
                    layer.fillPattern = value.slice(4) as PatternName;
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
            // for solid layers it sets the layer's own color as before.
            const ink = (isDarkMode() ? style.canvas.dark : style.canvas.light).ink;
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
                    stopLabels = stops.map((_, index) => `color ${String(index + 1)}`);
                }
                for (const [stopIndex, stop] of stops.entries()) {
                    const stopInput = document.createElement('input');
                    stopInput.type = 'color';
                    stopInput.className = 'tool-color';
                    stopInput.value = stop;
                    stopInput.title = `Gradient ${stopLabels[stopIndex]}`;
                    stopInput.addEventListener('input', () => {
                        stops[stopIndex] = stopInput.value;
                        // Surgical update of this layer's own gradient def (per-layer ids
                        // make live editing possible without touching other layers).
                        if (svg !== undefined) {
                            const stopElement = svg.querySelectorAll(
                                `#pyr-grad-${String(selectedIndex)} stop`
                            )[stopIndex];
                            stopElement.setAttribute('stop-color', stopInput.value);
                        }
                        host.onLive();
                    });
                    stopInput.addEventListener('change', () => {
                        host.onCommit();
                    });
                    fillControls.push(stopInput);
                }
            } else {
                const colorInput = document.createElement('input');
                colorInput.type = 'color';
                colorInput.className = 'tool-color';
                colorInput.value = isTintingPattern
                    ? (layer.patternColor ?? patternColor)
                    : layer.color;
                colorInput.title = isTintingPattern ? 'Pattern color' : 'Layer color';
                colorInput.addEventListener('input', () => {
                    if (isTintingPattern) {
                        layer.patternColor = colorInput.value;
                        // Surgical update of this layer's own pattern def — per-layer ids make
                        // live tinting possible without touching other layers.
                        if (svg && selected !== undefined) {
                            const line = svg.querySelector(`#pyr-pat-${String(selected)} path`);
                            line?.setAttribute('stroke', colorInput.value);
                            const dot = svg.querySelector(`#pyr-pat-${String(selected)} circle`);
                            dot?.setAttribute('fill', colorInput.value);
                        }
                        host.onLive();
                        return;
                    }
                    layer.color = colorInput.value;
                    // A hand-picked color is data now: it beats style defaults AND overrides.
                    layer.colorCustom = true;
                    delete layer.fillPattern;
                    delete layer.gradientColors;
                    fillSelect.value = 'color';
                    // Surgical fill update: rebuilding the toolbar would close the color picker.
                    if (svg && selected !== undefined) {
                        const poly = svg.querySelector(
                            `path.layer-fill[data-layer-index="${CSS.escape(String(selected))}"]`
                        );
                        poly?.setAttribute('fill', colorInput.value);
                    }
                    host.onLive();
                });
                colorInput.addEventListener('change', () => {
                    host.onCommit();
                });
                fillControls.push(colorInput);
            }

            const widthField = (edgeIndex: number, labelText: string): HTMLSpanElement => {
                const wrap = document.createElement('span');
                wrap.className = 'width-field';
                const label = document.createElement('label');
                label.textContent = labelText;
                const number = document.createElement('input');
                // Explicit association: the label is a sibling of the input, so clicking it
                // must be told which control it names.
                number.id = `width-edge-${String(edgeIndex)}`;
                label.htmlFor = number.id;
                number.type = 'number';
                number.min = String(MIN_WIDTH);
                number.max = String(MAX_WIDTH);
                number.value = String(m.widths[edgeIndex] ?? 0);
                number.dataset.widthEdge = String(edgeIndex);
                number.title = `Width of ${labelText.toLowerCase()} edge of the selected layer (0–${String(MAX_WIDTH)})`;
                number.addEventListener('input', () => {
                    m.widths[edgeIndex] = clampWidth(Number(number.value));
                    updateGeometryLive();
                    host.onLive();
                });
                number.addEventListener('change', () => {
                    number.value = String(m.widths[edgeIndex]);
                    host.onCommit();
                });
                wrap.append(label, number);
                return wrap;
            };

            toolbarElement.append(
                fillSelect,
                ...fillControls,
                widthField(selected, 'Top'),
                widthField(selected + 1, 'Bottom')
            );
        }
    }

    // --- Selection outline, handles, insert buttons --------------------------
    function renderSelectionUi(): void {
        if (svg === undefined) return;
        const m = model();
        const style = getActiveStyle();
        if (selected !== undefined && selected >= m.layers.length) selected = undefined;
        const group = document.createElementNS(SVG_NS, 'g');
        group.setAttribute('class', 'editing-ui');

        if (selected !== undefined) {
            const tint = document.createElementNS(SVG_NS, 'polygon');
            tint.setAttribute('class', 'selection-tint');
            tint.setAttribute('points', layerPolygonPoints(m, selected, style));
            tint.setAttribute('opacity', '0.12');
            tint.setAttribute('pointer-events', 'none');
            group.append(tint);

            const inner = document.createElementNS(SVG_NS, 'polygon');
            inner.setAttribute('class', 'selection-inner');
            inner.setAttribute('points', layerPolygonPoints(m, selected, style));
            inner.setAttribute('fill', 'none');
            inner.setAttribute('pointer-events', 'none');
            group.append(inner);

            const outline = document.createElementNS(SVG_NS, 'polygon');
            outline.setAttribute('class', 'selection-outline');
            outline.setAttribute('points', layerPolygonPoints(m, selected, style));
            outline.setAttribute('fill', 'none');
            outline.setAttribute('pointer-events', 'none');
            group.append(outline);
        }

        // Inline "+" insert handles: only on the selected layer's top and bottom edges,
        // centered horizontally — keeps the pyramid clean when nothing is selected.
        if (selected !== undefined && canAddLayer(m)) {
            for (const edge of [selected, selected + 1]) {
                const geometry = edgeGeometry(m, edge, style);
                const insertButton = document.createElementNS(SVG_NS, 'g');
                insertButton.setAttribute('class', 'add-layer');
                insertButton.dataset.addEdge = String(edge);
                const insertTitle = document.createElementNS(SVG_NS, 'title');
                insertTitle.textContent =
                    edge === selected ? 'Add a layer above' : 'Add a layer below';
                insertButton.append(insertTitle);
                const insertCircle = document.createElementNS(SVG_NS, 'circle');
                insertCircle.setAttribute('cx', String(geometry.centerX));
                insertCircle.setAttribute('cy', String(geometry.y));
                insertCircle.setAttribute('r', '10');
                insertButton.append(insertCircle);
                const plus = document.createElementNS(SVG_NS, 'text');
                plus.setAttribute('x', String(geometry.centerX));
                plus.setAttribute('y', String(geometry.y - 1.5));
                plus.setAttribute('text-anchor', 'middle');
                plus.setAttribute('dominant-baseline', 'central');
                plus.setAttribute('class', 'add-layer-plus');
                plus.textContent = '+';
                insertButton.append(plus);
                group.append(insertButton);
            }
        }

        if (selected !== undefined) {
            for (const edge of [selected, selected + 1]) {
                const geometry = edgeGeometry(m, edge, style);
                for (const side of ['left', 'right'] as const) {
                    const handle = document.createElementNS(SVG_NS, 'circle');
                    handle.setAttribute('class', 'width-handle');
                    handle.dataset.edge = String(edge);
                    handle.dataset.side = side;
                    handle.setAttribute(
                        'cx',
                        String(side === 'left' ? geometry.leftX : geometry.rightX)
                    );
                    handle.setAttribute('cy', String(geometry.y));
                    handle.setAttribute('r', '7');
                    const handleTitle = document.createElementNS(SVG_NS, 'title');
                    handleTitle.textContent = 'Drag to resize this edge';
                    handle.append(handleTitle);
                    group.append(handle);
                }
                if (widthDrag?.edge !== edge) continue;
                const badge = document.createElementNS(SVG_NS, 'text');
                badge.setAttribute('x', String(edgeGeometry(m, edge, style).rightX));
                badge.setAttribute('y', String(edgeGeometry(m, edge, style).y - 12));
                badge.setAttribute('text-anchor', 'middle');
                badge.setAttribute('class', 'drag-badge');
                badge.textContent = String(m.widths[edge]);
                group.append(badge);
            }
        }

        svg.append(group);
        // Full renders and drag pointermoves share one code path for the drop line.
        updateDropIndicator();
        // Layer labels always paint above everything, including the editing-UI overlays.
        for (const element of svg.querySelectorAll(
            'rect[data-label-chip], [data-edit-field="label"]'
        )) {
            svg.append(element);
        }
        updateHoverOutline();
    }

    function render(): void {
        // A pending inline edit is committed before the DOM it lives in is replaced.
        if (activeInline !== undefined) {
            activeInline.commit();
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
        renderSelectionUi();
        if (layerDrag?.started) {
            svg.querySelectorAll(
                `path[data-layer-index="${CSS.escape(String(layerDrag.from))}"]`
            ).forEach((shape) => {
                shape.setAttribute('opacity', '0.45');
            });
        }
        renderToolbar();
    }

    function didDeleteSelected(): boolean {
        if (selected === undefined) return false;
        const m = model();
        if (selected < 0 || selected >= m.layers.length || m.layers.length <= MIN_LAYERS)
            return false;
        removeLayer(m, selected);
        if (selected >= m.layers.length) selected = m.layers.length - 1;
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
