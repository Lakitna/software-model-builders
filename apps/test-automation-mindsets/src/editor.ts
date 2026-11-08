/**
The editing surface: pick a region or a marker, drag a marker, pull a leader out of it, type on the
title, the description or a marker — and the toolbar that carries the view options, the colour
picker and the preset.

Everything shared lives in `@repo/ui`: the history, the inline text editor, the colour picker and its
fill tabs, the preset select. What is here is what only this builder knows — what a marker is, how a
pointer maps onto the plane, and which of the three colourable things the picker is editing.
*/
import {
    MAX_OPACITY,
    MIN_OPACITY,
    presetSwatchesFor,
    type MutableShapeFill,
    type PresetSwatch,
    type ShapeFill,
} from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import {
    createColorPicker,
    createInlineTextEditor,
    createPresetPicker,
    createShapeFillControls,
    createToolbar,
    makeElement,
    type ColorPicker,
    type ColorPickerFills,
    type EditableApp,
    type EditorHandlers,
    type InlineTextEditor,
} from '@repo/ui';

import {
    MAX_MARKERS,
    PRESETS,
    clampPoint,
    createPresetModel,
    fromScreenX,
    fromScreenY,
    mindsetAt,
    nextMarkerId,
    setView,
    viewOf,
    type Marker,
    type MindsetsModel,
    type ModelPoint,
} from './model';
import { layoutSheet, renderSheet, type RenderSelection } from './render';
import { MARKER_TEXT_MAX, clampMarkerAt, markerHit, measureMarker } from './render/marker-layout';
import { getActiveStyle } from './style-state';
import { regionColor, type MindsetsStyle } from './styles';

export interface EditorDom {
    readonly canvas: HTMLElement;
    readonly toolbar: HTMLElement;
}

export interface MindsetsEditor extends EditableApp {
    /**
    Arm the next canvas press as "place a marker here".
    */
    armPlacement(): void;
    /**
    Whether a marker is selected — the shell asks before it swallows an arrow key.
    */
    hasSelectedMarker(): boolean;
    /**
    Move the selected marker by one step, in percent across and log steps up.
    */
    nudge(deltaX: number, deltaY: number): void;
    /**
    Remove the selected marker.
    */
    deleteSelected(): void;
}

export type Warn = (message: string) => void;

/**
The active style, read at call time so a style switch is picked up without re-creating the editor.
*/
const style = (): MindsetsStyle => getActiveStyle();

/**
The picker's preset row: the colours the active style would itself have painted.
*/
const presetsForStyle = (): PresetSwatch[] =>
    presetSwatchesFor({
        fills: style().fills,
        palette: isDarkMode() ? style().regions.dark : style().regions.light,
    });

/**
The marker picker offers Colour and Gradient, never Pattern: a 13 px label over a hatch is noise,
while a gradient keeps its ramp as a frame around the solid text pad.
*/
function markerPickerFills(fills: ColorPickerFills | undefined): ColorPickerFills | undefined {
    if (fills === undefined) {
        return undefined;
    }
    const value = fills.value.startsWith('pat:') ? fills.chips.color.value : fills.value;
    return {
        ...fills,
        value,
        chips: {
            ...fills.chips,
            patterns: [],
            defaultKind: 'color',
            defaultPattern: undefined,
        },
        pattern: undefined,
    };
}

interface DragState {
    readonly marker: Marker;
    readonly mode: 'body' | 'leader';
    readonly startX: number;
    readonly startY: number;
    /**
    The marker was already selected when the press landed, so a press that does not move is a
    click on the selected marker — which types on it.
    */
    readonly wasSelected: boolean;
    moved: boolean;
}

export function createEditor(
    handlers: EditorHandlers<MindsetsModel>,
    dom: EditorDom,
    warn: Warn
): MindsetsEditor {
    const model = (): MindsetsModel => handlers.getModel();

    let selected: RenderSelection = {};
    let isArmed = false;
    let drag: DragState | undefined;
    let draft: MutableShapeFill | undefined;
    /**
    What `draft` was taken from. Separate from `selected`: the picker commits on the press that
    dismisses it, by which time the selection may already have moved on.
    */
    let draftTarget: RenderSelection = {};
    let pendingNewMarker: string | undefined;
    let svg: SVGSVGElement | undefined;

    dom.canvas.classList.add('editing');

    const sheet = () => layoutSheet(model(), style(), { isEditing: true });
    const plot = () => sheet().plot;

    /**
    Client coordinates in sheet units. The sheet scales with its container, so this goes through the
    SVG's own matrix rather than dividing by a remembered width.
    */
    function localPoint(event: MouseEvent | PointerEvent): DOMPoint | undefined {
        const element = svg;
        if (element === undefined) {
            return undefined;
        }
        const matrix = element.getScreenCTM() ?? undefined;
        if (matrix === undefined) {
            return undefined;
        }
        const point = element.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        return point.matrixTransform(matrix.inverse());
    }

    /**
    The same press, in model units.
    */
    function toModel(event: MouseEvent | PointerEvent): ModelPoint | undefined {
        const local = localPoint(event);
        if (local === undefined) {
            return undefined;
        }
        const box = plot();
        return clampPoint({
            x: fromScreenX(local.x, box),
            y: fromScreenY(local.y, box),
        });
    }

    /**
    The marker under a press, topmost first. Screen distance, because a marker's disc is a pixel size
    and must stay easy to hit at any scale.
    */
    function markerUnder(
        event: MouseEvent
    ): { marker: Marker; mode: DragState['mode'] } | undefined {
        const local = localPoint(event);
        if (local === undefined) {
            return undefined;
        }
        const current = model();
        const layout = sheet();
        // Topmost first, exactly as before: the last marker pushed wins an overlapping press.
        for (let index = current.markers.length - 1; index >= 0; index -= 1) {
            const marker = current.markers[index];
            const measured = measureMarker({
                marker,
                model: current,
                style: style(),
                isDark: isDarkMode(),
                plot: layout.plot,
                bounds: layout,
                index,
            });
            const mode = markerHit(measured, local);
            if (mode !== undefined) {
                return { marker, mode };
            }
        }
        return undefined;
    }

    function select(next: RenderSelection): void {
        selected = next;
        syncDraft();
        render();
    }

    /**
    The picker edits a live object; a region with no override starts from the colour the style would
    have painted, so opening the picker never changes the sheet by itself.
    */
    function syncDraft(): void {
        // A press elsewhere while the picker is open is dismissing it, and the picker commits on
        // that press: keep the in-flight draft (and its target) so the choice is not thrown away.
        if (draft !== undefined && colorPicker.isOpen()) {
            return;
        }
        draftTarget = selected;
        const current = model();
        draft = undefined;
        if (selected.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === selected.marker);
            draft =
                marker?.fill === undefined
                    ? { color: markerDefault(marker) }
                    : toMutable(marker.fill);
            return;
        }
        if (selected.region === undefined) {
            return;
        }
        const index = current.regions.findIndex((entry) => entry.id === selected.region);
        const region = current.regions.at(index);
        if (region === undefined || index === -1) {
            return;
        }
        const override = current.fills?.[region.id];
        draft =
            override === undefined
                ? { color: regionColor(style(), index, isDarkMode()) }
                : toMutable(override);
    }

    function markerDefault(marker: Marker | undefined): string {
        if (marker === undefined) {
            return style().canvas[isDarkMode() ? 'dark' : 'light'].markerInk;
        }
        const index = model().regions.findIndex(
            (region) => region.id === mindsetAt(model().regions, marker.at)?.id
        );
        return index === -1
            ? style().canvas[isDarkMode() ? 'dark' : 'light'].markerInk
            : regionColor(style(), index, isDarkMode());
    }

    function writeDraft(): void {
        if (draft === undefined) {
            return;
        }
        const current = model();
        // Written to the thing the draft was taken from, not to whatever is selected by the time the
        // picker commits — a dismissing press may have changed the selection.
        if (draftTarget.marker !== undefined) {
            const marker = current.markers.find((entry) => entry.id === draftTarget.marker);
            if (marker !== undefined) {
                marker.fill = { ...draft };
            }
            return;
        }
        if (draftTarget.region !== undefined) {
            current.fills = { ...current.fills, [draftTarget.region]: { ...draft } };
        }
    }

    function selectedIndex(): number {
        const current = model();
        if (selected.marker !== undefined) {
            return current.markers.findIndex((marker) => marker.id === selected.marker);
        }
        return selected.region === undefined
            ? 0
            : current.regions.findIndex((region) => region.id === selected.region);
    }

    const shapeFill = createShapeFillControls<MutableShapeFill>({
        shape: () => draft,
        fills: () => style().fills,
        index: () => selectedIndex(),
        ink: () => style().canvas[isDarkMode() ? 'dark' : 'light'].ink,
        repaint: () => {
            // The picker mutates the draft, so a canvas repaint has to write it first: rendering
            // from the model alone would keep painting the fill the author just replaced.
            writeDraft();
            render();
        },
        onLive: () => {
            handlers.onLive();
        },
        defaultOpacity: 1,
        opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
        solidLabel: 'Colour',
        patch: {
            opacity: () => {
                writeDraft();
                render();
            },
            stop: () => {
                writeDraft();
                render();
            },
            hatch: () => {
                writeDraft();
                render();
            },
            solid: () => {
                writeDraft();
                render();
            },
        },
    });

    const colorPicker: ColorPicker = createColorPicker({
        ariaLabel: 'Colour',
        value: '#000000',
        alpha: {
            min: MIN_OPACITY,
            max: MAX_OPACITY,
            read: () => shapeFill.opacity(),
        },
        presets: presetsForStyle(),
        isEditableTarget: (target) =>
            target instanceof Element && target.closest('[data-edit-field]') !== null,
        onInput: (hex, alpha) => {
            shapeFill.onInput(hex, alpha);
            writeDraft();
            render();
        },
        onChange: () => {
            shapeFill.onChange();
            writeDraft();
            handlers.onCommit();
        },
    });
    colorPicker.element.hidden = true;

    const inlineEditor: InlineTextEditor = createInlineTextEditor({
        canvas: dom.canvas,
        resolve: (element) => resolveField(element),
        render: () => {
            // A marker placed and then cancelled with nothing typed is not worth keeping.
            if (pendingNewMarker !== undefined) {
                const id = pendingNewMarker;
                pendingNewMarker = undefined;
                const current = model();
                const marker = current.markers.find((entry) => entry.id === id);
                if (marker?.text.trim() === '') {
                    current.markers = current.markers.filter((entry) => entry.id !== id);
                    selected = {};
                    syncDraft();
                    handlers.onCommit();
                    return;
                }
            }
            render();
        },
        onCommit: () => {
            pendingNewMarker = undefined;
            // A marker whose text is now blank is not worth keeping — the same rule whether it was
            // just placed or edited down to nothing.
            const current = model();
            if (current.markers.some((marker) => marker.text.trim() === '')) {
                current.markers = current.markers.filter((marker) => marker.text.trim() !== '');
                if (
                    selected.marker !== undefined &&
                    current.markers.every((marker) => marker.id !== selected.marker)
                ) {
                    selected = {};
                }
                syncDraft();
            }
            handlers.onCommit();
        },
    });

    function resolveField(
        element: SVGElement
    ): { value: string; multiline: boolean; write: (next: string) => void } | undefined {
        const field = element.dataset.editField;
        if (field === 'title') {
            return {
                value: model().title ?? '',
                multiline: false,
                write: (next) => {
                    model().title = next;
                },
            };
        }
        if (field === 'descriptor') {
            return {
                value: model().descriptor ?? '',
                multiline: true,
                write: (next) => {
                    model().descriptor = next;
                },
            };
        }
        if (field === 'region-label') {
            const region = model().regions.find((entry) => entry.id === element.dataset.regionId);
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
            const marker = model().markers.find((entry) => entry.id === markerId);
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

    // --- Pointer ------------------------------------------------------------------------------

    function placeMarker(point: ModelPoint): void {
        const current = model();
        if (current.markers.length >= MAX_MARKERS) {
            warn(`A model holds at most ${String(MAX_MARKERS)} markers.`);
            isArmed = false;
            syncToolbar();
            return;
        }
        const marker: Marker = {
            id: nextMarkerId(current.markers),
            text: '',
            at: point,
            target: undefined,
        };
        const layout = sheet();
        marker.at = clampMarkerAt(point, marker, {
            model: current,
            style: style(),
            isDark: isDarkMode(),
            plot: layout.plot,
            bounds: layout,
            index: current.markers.length,
        });
        current.markers.push(marker);
        isArmed = false;
        selected = { marker: marker.id };
        pendingNewMarker = marker.id;
        syncDraft();
        handlers.onCommit();
        const group = dom.canvas.querySelector(`[data-marker-text="${CSS.escape(marker.id)}"]`);
        if (group instanceof SVGElement) {
            inlineEditor.start(group);
        }
    }

    function onPointerDown(event: PointerEvent): void {
        if (event.button !== 0) {
            return;
        }
        const { target } = event;
        if (!isArmed && target instanceof Element) {
            // Only the free-standing text fields edit on the first press; a region's name belongs to
            // a thing you can select, so it follows the marker rule below.
            const field = target.closest<SVGElement>('[data-edit-field]');
            const fieldName = field?.dataset.editField;
            if (field !== null && (fieldName === 'title' || fieldName === 'descriptor')) {
                inlineEditor.start(field);
                return;
            }
        }
        if (isArmed) {
            const point = toModel(event);
            if (point !== undefined) {
                placeMarker(point);
            }
            return;
        }
        const hit = markerUnder(event);
        if (hit !== undefined) {
            const wasSelected = selected.marker === hit.marker.id;
            selected = { marker: hit.marker.id };
            syncDraft();
            drag = {
                marker: hit.marker,
                mode: hit.mode,
                startX: event.clientX,
                startY: event.clientY,
                wasSelected,
                moved: false,
            };
            dom.canvas.setPointerCapture(event.pointerId);
            // Re-rendering a marker that is already selected would destroy the node under the
            // pointer — and with it the click the inline editor needs to open.
            if (!wasSelected) {
                render();
            }
            return;
        }
        const pressedLabel =
            target instanceof Element ? target.closest('[data-region-label]') : undefined;
        const labelId =
            pressedLabel instanceof SVGElement ? pressedLabel.dataset.regionLabel : undefined;
        const labelRegion =
            labelId === undefined
                ? undefined
                : model().regions.find((entry) => entry.id === labelId);
        if (labelRegion !== undefined) {
            // A label sits on its own region, so it selects that region — the same rule as a marker:
            // the first press selects, a press on the selected one types on it.
            if (selected.region !== labelRegion.id) {
                select({ region: labelRegion.id });
                return;
            }
            const text = dom.canvas.querySelector(
                `[data-edit-field="region-label"][data-region-id="${CSS.escape(labelRegion.id)}"]`
            );
            if (text instanceof SVGElement) {
                inlineEditor.start(text);
            }
            return;
        }
        const point = toModel(event);
        const region = point === undefined ? undefined : mindsetAt(model().regions, point);
        if (region !== undefined) {
            select({ region: region.id });
            return;
        }
        select({});
    }

    function onPointerMove(event: PointerEvent): void {
        const gesture = drag;
        if (gesture === undefined) {
            return;
        }
        if (
            !gesture.moved &&
            Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 3
        ) {
            return;
        }
        gesture.moved = true;
        const point = toModel(event);
        if (point === undefined) {
            return;
        }
        if (gesture.mode === 'body') {
            const current = model();
            const index = current.markers.findIndex((marker) => marker.id === gesture.marker.id);
            if (index !== -1) {
                const layout = sheet();
                gesture.marker.at = clampMarkerAt(point, gesture.marker, {
                    model: current,
                    style: style(),
                    isDark: isDarkMode(),
                    plot: layout.plot,
                    bounds: layout,
                    index,
                });
            }
        } else {
            gesture.marker.target = point;
        }
        render();
    }

    function onPointerUp(event: PointerEvent): void {
        const gesture = drag;
        if (gesture === undefined) {
            return;
        }
        drag = undefined;
        if (dom.canvas.hasPointerCapture(event.pointerId)) {
            dom.canvas.releasePointerCapture(event.pointerId);
        }
        if (gesture.moved) {
            handlers.onCommit();
            return;
        }
        if (!gesture.wasSelected) {
            return;
        }
        // A press that did not move on an already-selected marker is a click: type on it.
        const group = dom.canvas.querySelector(
            `[data-marker-text="${CSS.escape(gesture.marker.id)}"]`
        );
        if (group instanceof SVGElement) {
            inlineEditor.start(group);
        }
    }

    function onDoubleClick(event: MouseEvent): void {
        const group =
            event.target instanceof Element
                ? event.target.closest('[data-marker-text]')
                : undefined;
        if (group instanceof SVGElement) {
            inlineEditor.start(group);
        }
    }

    dom.canvas.addEventListener('pointerdown', onPointerDown);
    dom.canvas.addEventListener('pointermove', onPointerMove);
    dom.canvas.addEventListener('pointerup', onPointerUp);
    dom.canvas.addEventListener('pointercancel', onPointerUp);
    dom.canvas.addEventListener('dblclick', onDoubleClick);

    // --- Toolbar ------------------------------------------------------------------------------

    // History first, in the same two buttons every builder ships — built by the shared toolbar.

    // The two view toggles live in the payload, so a shared link reproduces the sheet its author was
    // reading — and so an export can never disagree with the screen.
    const avoidToggle = checkbox('Show avoid zones', viewOf(model()).avoidZones, (isChecked) => {
        setView(model(), { avoidZones: isChecked });
        handlers.onCommit();
    });
    const labelToggle = checkbox(
        'Show region labels',
        viewOf(model()).regionLabels,
        (isChecked) => {
            setView(model(), { regionLabels: isChecked });
            handlers.onCommit();
        }
    );
    const placementButton = makeElement('button', {
        label: 'Add marker',
        title: 'Place a marker: the next press on the chart puts it there',
        onClick: () => {
            armPlacement();
        },
    });
    const removalButton = makeElement('button', {
        label: 'Remove',
        title: 'Remove the selected marker',
        onClick: () => {
            deleteSelected();
        },
    });
    removalButton.disabled = true;
    placementButton.classList.add('tool');
    removalButton.classList.add('tool');

    const presetPicker = createPresetPicker({
        presets: PRESETS.map((preset) => ({ name: preset.name })),
        title: 'Replace the whole model with a preset',
        placeholder: 'Use preset',
        onPick: (index) => {
            selected = {};
            syncDraft();
            handlers.replaceModel(createPresetModel(index));
        },
    });

    // Order: history | preset | marker controls (with the contextual colour trigger beside them) |
    // view toggles. The same groups, in the same order, in every builder.
    const toolbar = createToolbar({
        element: dom.toolbar,
        history: handlers,
        preset: presetPicker,
    });
    toolbar.append(
        divider(),
        placementButton,
        removalButton,
        colorPicker.element,
        divider(),
        avoidToggle.element,
        labelToggle.element
    );

    function syncToolbar(): void {
        toolbar.sync();
        // Undo can change the view, so the boxes follow the model rather than their last click.
        const view = viewOf(model());
        avoidToggle.input.checked = view.avoidZones;
        labelToggle.input.checked = view.regionLabels;
        removalButton.disabled = selected.marker === undefined;
        placementButton.setAttribute('aria-pressed', String(isArmed));
        placementButton.classList.toggle('active', isArmed);
        if (draft === undefined) {
            colorPicker.element.hidden = true;
            colorPicker.close();
            return;
        }
        colorPicker.element.hidden = false;
        colorPicker.setFills(
            selected.marker === undefined ? shapeFill.fills() : markerPickerFills(shapeFill.fills())
        );
        colorPicker.setValue(shapeFill.seed());
        colorPicker.setPresets(presetsForStyle());
        colorPicker.element.setAttribute('aria-label', shapeFill.label());
    }

    // --- The editor's public surface -----------------------------------------------------------

    function render(): void {
        const result = renderSheet(model(), {
            style: style(),
            isDark: isDarkMode(),
            isEditing: true,
            selected,
        });
        ({ svg } = result);
        dom.canvas.replaceChildren(result.svg, markerSummary(model()));
        syncToolbar();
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

    function armPlacement(): void {
        isArmed = !isArmed;
        syncToolbar();
    }

    function hasSelectedMarker(): boolean {
        return selected.marker !== undefined;
    }

    function nudge(deltaX: number, deltaY: number): void {
        if (selected.marker === undefined) {
            return;
        }
        const marker = model().markers.find((entry) => entry.id === selected.marker);
        if (marker === undefined) {
            return;
        }
        const current = model();
        const index = current.markers.findIndex((entry) => entry.id === marker.id);
        const layout = sheet();
        marker.at = clampMarkerAt(
            {
                x: marker.at.x + deltaX,
                // The y axis is logarithmic, so a nudge is a factor, not a sum.
                y: marker.at.y * (deltaY >= 0 ? 1.1 : 1 / 1.1) ** Math.abs(deltaY),
            },
            marker,
            {
                model: current,
                style: style(),
                isDark: isDarkMode(),
                plot: layout.plot,
                bounds: layout,
                index,
            }
        );
        render();
    }

    function deleteSelected(): void {
        if (selected.marker === undefined) {
            return;
        }
        const { marker: id } = selected;
        const current = model();
        if (current.markers.every((marker) => marker.id !== id)) {
            return;
        }
        current.markers = current.markers.filter((marker) => marker.id !== id);
        selected = {};
        syncDraft();
        handlers.onCommit();
    }

    syncDraft();

    return {
        render,
        clearSelection(): void {
            if (selected.marker === undefined && selected.region === undefined) {
                return;
            }
            select({});
        },
        armPlacement,
        hasSelectedMarker,
        nudge,
        deleteSelected,
    };
}

// --- Small DOM helpers --------------------------------------------------------------------------

function divider(): HTMLSpanElement {
    const span = makeElement('span', 'divider');
    span.setAttribute('aria-hidden', 'true');
    return span;
}

/**
A toolbar checkbox: the label is the click target, and the input is exposed so a repaint can follow
the model rather than the last click.
*/
interface ToggleControl {
    readonly element: HTMLLabelElement;
    readonly input: HTMLInputElement;
}

function checkbox(
    label: string,
    isChecked: boolean,
    onChange: (isNowChecked: boolean) => void
): ToggleControl {
    const wrapper = makeElement('label', 'field field-inline');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = isChecked;
    input.addEventListener('change', () => {
        onChange(input.checked);
    });
    const text = makeElement('span', '');
    text.textContent = label;
    wrapper.append(input, text);
    return { element: wrapper, input };
}

/**
The picker edits a mutable object, so a stored fill is copied before it is handed over.
*/
function toMutable(fill: ShapeFill): MutableShapeFill {
    return {
        ...fill,
        gradientColors: fill.gradientColors === undefined ? undefined : [...fill.gradientColors],
    };
}
