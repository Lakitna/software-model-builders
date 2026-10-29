/**
 * The WYSIWYG graph editor: a formatting toolbar above the canvas plus direct manipulation on the
 * SVG. Click a curve to select it and reveal its control points; drag a point freely, or hold
 * Shift (or turn on "Snap to phases") to lock its x to the nearest phase tick. Click "+" affordances
 * to add points, double-click a curve to add one where you click, and click any label / note /
 * title to edit its text in place. Phase labels are click-to-edit too and drag sideways to
 * reorder; hovering one reveals a ✕ that removes the phase, and the "+" at the end of the axis row
 * appears on hover (graph or phase) or while editing. The legend shows one editable block per
 * curve: first line = label, rest = notes; its swatch is the curve's color picker (a native popup
 * anchored on the swatch) and hovering the row reveals a ✕ that removes the curve. Curves are
 * added from the "+ Add curve" legend row. The toolbar is segmented — generic (undo/redo + preset,
 * always), curve (shown only with a selection; inapplicable controls are disabled, not hidden),
 * and graph (Snap/Numeric toggles) — separated by dividers so the row never jumps.
 * All canvas interactions run on pointerdown.
 *
 * The editor mutates the model in place through the helpers in model.ts and asks the host to
 * commit (history + full re-render) or just sync the URL (live drag).
 */

import {
    clampPatternScale,
    type FillChipGroups,
    fillChipsFor,
    fillChoiceOf,
    fillSelectionFor,
    insertGradientStop,
    normalizeGradientAngle,
    type PresetSwatch,
    presetSwatchesFor,
    removeGradientStop,
    shapeOpacity,
} from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import { type ColorPicker, type ColorPickerAnchor, createColorPicker, makeElement } from '@repo/ui';
import { createInlineEditor } from './editor/editing';
import { createLiveUpdates } from './editor/live-updates';
import { createPainting } from './editor/painting';
import { createPointerHandling } from './editor/pointer';
import type { EditorContext } from './editor/state';
import { createSwatchPicker } from './editor/swatch-picker';
import { createToolbarKit } from './editor/toolbar-kit';
import { afterMove, itemAt } from './editor/utility';
import {
    canRemoveCurve,
    canRemovePoint,
    clampOpacity,
    cloneModel,
    type Curve,
    type CurvePoint,
    DEFAULT_OPACITY,
    didMoveCurve,
    didRemoveCurve,
    didRemovePoint,
    didSetPoint,
    type GraphModel,
    MAX_OPACITY,
    MIN_OPACITY,
} from './model';
import { PRESETS } from './presets';
import type { GraphGeom } from './render';
import { effectiveCurveGradient, effectiveCurvePattern } from './render';
import { getActiveStyle } from './style-state';

/**
The active style's own colours — palette, hatch colours and gradient stops — for the picker's preset
row. Same rule the renderer paints with (`@repo/styles`), so a preset is always a colour this style
would have used. Module-level because it reads nothing from the editor's closure.
*/
function presetsForStyle(): PresetSwatch[] {
    const style = getActiveStyle();
    const isDark = isDarkMode();
    // Presets are the style's palette even when the fill rule ignores it: classic is data-driven,
    // but its palette is exactly what a user wants to pick from.
    const palette = isDark ? style.curves.palette.dark : style.curves.palette.light;
    return presetSwatchesFor({ fills: style.fills, palette });
}

export interface EditorHost {
    getModel(): GraphModel;
    /**
    Replace the whole model (preset application). The host pushes history + re-renders.
    */
    replaceModel(next: GraphModel): void;
    /**
    A finished change: push to history, re-render everything, sync URL.
    */
    onCommit(): void;
    /**
    An in-progress change (dragging, live color): sync the URL only.
    */
    onLive(): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface GraphEditor {
    render(): void;
    deleteSelected(): void;
    clearSelection(): void;
    /**
    Nudge the selected control point by (dx, dy) model units; true if a point was moved.
    */
    nudge(dx: number, dy: number): boolean;
}

/**
The editor accent (selection rings, handles, "+" badges) follows the style's canvas accent.
*/
function accent(): string {
    const { canvas } = getActiveStyle();
    return (isDarkMode() ? canvas.dark : canvas.light).eventLabel;
}

/**
The theme's ink: the last-resort hatch colour. Shared by the picker's chips and the renderer, so a
preview of a style-driven hatch cannot disagree with the canvas.
*/
function patternInk(style: ReturnType<typeof getActiveStyle>): string {
    return isDarkMode() ? style.canvas.dark.ink : style.canvas.light.ink;
}

/**
Where the curve's fill controls live in the toolbar. Gradients are authored inside the picker's
Gradient tab (one swatch, not one per stop), so nothing here needs a per-stop input count.
*/

export function createEditor(
    toolbarElement: HTMLElement,
    canvasElement: HTMLElement,
    host: EditorHost
): GraphEditor {
    let selectedCurve: number | undefined;
    let selectedPoint: CurvePoint | undefined;
    let isSnapEnabled = false;
    let geom: GraphGeom | undefined;
    let svg: SVGSVGElement | undefined;
    let handlePoints: CurvePoint[] = [];

    /**
     * The toolbar is data-driven. Each segment declares when it is visible; each control registers
     * a `sync` closure that refreshes its enabled/checked/value state. `updateToolbar` just runs
     * the registrations, so adding a control is a local change at its call site.
     */
    const toolbarSegments: {
        element: HTMLElement;
        /**
        Divider rendered before this segment (undefined for the first); hides with it.
        */
        divider: HTMLElement | undefined;
        visible(): boolean;
    }[] = [];
    const toolbarSyncs: (() => void)[] = [];

    /**
    The widget builders (segment, group, button, range, check). See `editor/toolbar-kit.ts`.
    */
    const toolbar = createToolbarKit({
        element: toolbarElement,
        segments: toolbarSegments,
        syncs: toolbarSyncs,
    });

    /**
    The legend swatch is another way into the *same* picker: it selects that curve and re-anchors the
    popover on the swatch. There used to be a second, colour-only picker here, which is why patterns
    and gradients "did not work" from the legend. Cleared whenever the popover closes. See
    `editor/swatch-picker.ts`.
    */
    let swatchAnchor: ColorPickerAnchor | undefined;

    /**
    Signature of the preset row last handed to the pickers, so a sync only rebuilds them when the
    style or the theme actually changed the colours.
    */
    let presetsSignature = '';

    /**
    Inline text editing: one input at a time, over the clicked label. See `editor/editing.ts`.
    */
    const inlineEditor = createInlineEditor({
        canvas: canvasElement,
        model: () => host.getModel(),
        render: () => {
            render();
        },
        onCommit: () => {
            host.onCommit();
        },
    });

    /**
    The editor's mutable state, shared with the extracted modules. A write through `context` is a write
    to this closure's own binding — there is no copy to keep in step.
    */
    const context: EditorContext = {
        get selectedCurve() {
            return selectedCurve;
        },
        set selectedCurve(value) {
            selectedCurve = value;
        },
        get selectedPoint() {
            return selectedPoint;
        },
        set selectedPoint(value) {
            selectedPoint = value;
        },
        get isSnapEnabled() {
            return isSnapEnabled;
        },
        set isSnapEnabled(value) {
            isSnapEnabled = value;
        },
        get geom() {
            return geom;
        },
        set geom(value) {
            geom = value;
        },
        get svg() {
            return svg;
        },
        set svg(value) {
            svg = value;
        },
        get handlePoints() {
            return handlePoints;
        },
        set handlePoints(value) {
            handlePoints = value;
        },
    };

    /**
    The selected curve, or undefined when nothing (or something stale) is picked.
    */
    const selected = (): Curve | undefined =>
        selectedCurve === undefined ? undefined : model().curves[selectedCurve];

    /**
    The hatch the selected curve shows, or undefined when it paints no hatch (including a `none`
    hatch, which is a deliberate "no fill" rather than something to tint).
    */
    function hatchOf(curve: Curve): { readonly color: string } | undefined {
        if (selectedCurve === undefined) {
            return undefined;
        }
        const style = getActiveStyle();
        const ink = isDarkMode() ? style.canvas.dark.ink : style.canvas.light.ink;
        const pattern = effectiveCurvePattern(style, curve, selectedCurve, ink);
        return pattern === undefined || pattern.name === 'none' ? undefined : pattern;
    }

    /**
    Apply one fill-menu choice to the selected curve. The vocabulary lives in `@repo/styles`, so this
    is the same set of transitions the pyramid's toolbar performs. Returns the chips as they now are,
    because choosing a gradient rewrites the curve's stops.
    */
    function applyFillChoice(value: string, colour: string): FillChipGroups | undefined {
        const curve = selected();
        if (curve === undefined || selectedCurve === undefined) {
            return undefined;
        }
        const style = getActiveStyle();
        const choice = fillChoiceOf(value);
        delete curve.fillPattern;
        delete curve.gradientColors;
        switch (choice?.kind) {
            case 'styleDefault': {
                delete curve.colorCustom;
                break;
            }
            case 'customColor': {
                // Paint the colour the picker is showing, not whatever the curve carried before:
                // the chip the user pressed showed that colour.
                curve.colorCustom = true;
                curve.color = colour;
                break;
            }
            case 'pattern': {
                // The same rule for a hatch: the colour the picker previewed in the tile is the
                // colour the hatch paints, so the two can never disagree.
                curve.fillPattern = choice.name;
                curve.patternColor = colour;
                delete curve.colorCustom;
                break;
            }
            case 'customGradient': {
                // Seed from what the curve shows now, so switching to custom never changes the look.
                // A style that ships no gradients has nothing to inherit, so the seed is the one the
                // popover displayed.
                const current = effectiveCurveGradient(style, curve, selectedCurve);
                curve.gradientColors = current
                    ? [...current.stops]
                    : fillChipsFor({
                          fills: style.fills,
                          shape: curve,
                          color: curve.color,
                          index: selectedCurve,
                          ink: patternInk(style),
                      }).gradientStops.map((chip) => chip.background);
                delete curve.colorCustom;
                break;
            }
            case 'styleGradient': {
                // `.at()` keeps "this style may not ship that many gradients" representable.
                const gradient = (style.fills.gradients ?? []).at(choice.index);
                if (gradient !== undefined) {
                    curve.gradientColors = [...gradient.stops];
                }
                delete curve.colorCustom;
                break;
            }
            case undefined: {
                break;
            }
            default: {
                break;
            }
        }
        // A density belongs to the hatch that is painted: leaving Pattern drops it, while switching
        // hatch to hatch keeps it, so the Scale row stays where the user put it.
        if (choice?.kind !== 'pattern') {
            delete curve.patternScale;
        }
        // Repaint so the canvas shows the fill at once. `render()` only syncs the toolbar, so the open
        // picker and the selection survive; history is written when the picker closes.
        render();
        // Hand the chips back: a gradient choice rewrites the stops, and the Gradient tab has to show
        // the ones the curve now has rather than the ones it was holding.
        return fillChipsFor({
            fills: style.fills,
            shape: curve,
            color: curve.color,
            index: selectedCurve,
            ink: patternInk(style),
        });
    }

    const curvePicker = buildToolbar();

    /**
    The legend swatch, bridged onto that same picker: it selects the curve and re-anchors the popover
    on the swatch. See `editor/swatch-picker.ts`.
    */
    const swatchPicker = createSwatchPicker({
        svg: () => svg,
        picker: curvePicker,
        setAnchor: (anchor) => {
            swatchAnchor = anchor;
        },
        select: (index) => {
            if (selectedCurve === index) {
                return;
            }
            selectedCurve = index;
            context.selectedPoint = undefined;
            // Re-render first: the overlay and the toolbar's fills must describe this curve before
            // the popover reads them, and the swatch node is replaced by that render.
            render();
        },
    });

    /**
    Pointer handling — hit-testing and the drag gestures. See `editor/pointer.ts`.
    */
    const pointer = createPointerHandling({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
        buildOverlay: (m) => {
            painting.buildOverlay(m);
        },
        updateCurve: (index) => {
            liveUpdates.updateCurve(index);
        },
        updateEvent: (index) => {
            liveUpdates.updateEvent(index);
        },
        // `repositionHandles` is itself part of the live-update group, so the dependency is
        // satisfied by the instance once it exists.
        repositionHandles: () => {
            liveUpdates.repositionHandles();
        },
        updateToolbar: () => {
            updateToolbar();
        },
        inlineEditor,
        swatchPicker,
        canvas: canvasElement,
    });

    /**
    The cheap repaints that run during a gesture. See `editor/live-updates.ts`.
    */
    const liveUpdates = createLiveUpdates({
        context,
        host,
        model: () => model(),
        render: () => {
            render();
        },
    });

    /**
    The whole-SVG render and the editing overlay. See `editor/painting.ts`.
    */
    const painting = createPainting({
        context,
        host,
        model: () => model(),
        buildOverlay: (m) => {
            painting.buildOverlay(m);
        },
        updateToolbar: () => {
            updateToolbar();
        },
        repositionHandles: () => {
            liveUpdates.repositionHandles();
        },
        accent,
        canvas: canvasElement,
    });

    /**
    Rebuild the sheet and its overlay. Delegates to `editor/painting.ts`; every other module calls
    this one.
    */
    function render(): void {
        painting.render();
    }

    canvasElement.addEventListener('pointerdown', (event) => {
        pointer.onPointerDown(event);
    });

    function model(): GraphModel {
        return host.getModel();
    }

    // --- Toolbar -------------------------------------------------------------

    function buildToolbar(): ColorPicker {
        toolbarElement.textContent = '';
        // Three segments separated by visual dividers: generic (always), curve (selection only),
        // graph (always). Within the curve segment, controls that cannot apply to the current
        // curve/selection are disabled rather than hidden, so nothing shifts.
        const segGeneric = toolbar.segment();
        const gHistory = toolbar.group(segGeneric);
        toolbar.button(
            gHistory,
            '↶',
            'Undo (Ctrl+Z)',
            () => {
                host.undo();
            },
            () => host.canUndo()
        );
        toolbar.button(
            gHistory,
            '↷',
            'Redo (Ctrl+Y)',
            () => {
                host.redo();
            },
            () => host.canRedo()
        );

        // Preset picker: applying replaces the whole model. The selection is cleared BEFORE the
        // replace — replaceModel renders immediately, and stale selection state would paint
        // handles on the new model's first curve.
        const presetSelect = document.createElement('select');
        presetSelect.title = 'Apply a preset';
        presetSelect.setAttribute('aria-label', 'Use preset');
        presetSelect.append(
            makeElement('option', '', 'Preset…'),
            ...PRESETS.map((preset, index) => makeElement('option', String(index), preset.name))
        );
        presetSelect.addEventListener('change', () => {
            const { value } = presetSelect;
            if (value === '') {
                return;
            }
            selectedCurve = undefined;
            selectedPoint = undefined;
            host.replaceModel(cloneModel(PRESETS[Number(value)].data));
            presetSelect.value = '';
        });
        segGeneric.append(presetSelect);

        const segCurve = toolbar.segment(() => selected() !== undefined);
        const gCurves = toolbar.group(segCurve);
        toolbar.button(
            gCurves,
            '🗑',
            'Delete selected curve',
            () => {
                if (selectedCurve === undefined || !didRemoveCurve(model(), selectedCurve)) {
                    return;
                }

                selectedCurve = undefined;
                selectedPoint = undefined;
                host.onCommit();
            },
            () => selected() !== undefined && canRemoveCurve(model())
        );

        /**
        Fill controls, mirroring the pyramid's layer toolbar: one fill-tab picker per curve. It edits
        the gradient's active stop when the curve paints a gradient, tints the hatch when hatched and
        sets the curve colour otherwise — and it is the curve's only opacity control: there is no
        separate opacity slider.
        */
        const gFill = toolbar.group(segCurve);

        /**
        The gradient stop the open popover points at: stop editing lives in there, so the toolbar keeps
        one swatch and this index says which stop `onInput` writes to.
        */
        let activeStop = 0;

        const colorPicker = createColorPicker({
            ariaLabel: 'Curve colour',
            value: '#000000',
            // The legend swatch re-anchors this same popover on itself; the toolbar trigger leaves
            // this undefined so the popover sits under the button. Read on every open.
            anchor: () => swatchAnchor,
            // The picker's alpha row is this app's only opacity control: the separate range slider
            // is gone, so this reads the selected curve at open time.
            alpha: {
                min: MIN_OPACITY,
                max: MAX_OPACITY,
                read: () => {
                    const curve = selected();
                    return curve === undefined
                        ? DEFAULT_OPACITY
                        : shapeOpacity(curve, DEFAULT_OPACITY);
                },
            },
            presets: presetsForStyle(),
            // An outside press on an editable label opens the inline editor; committing here would
            // re-render and close it again (see `ColorPickerOptions.isEditableTarget`).
            isEditableTarget: (target) =>
                target instanceof Element && target.closest('[data-edit-field]') !== null,
            onInput: (hex, alpha) => {
                const curve = selected();
                if (curve === undefined) {
                    return;
                }
                if (alpha !== undefined) {
                    curve.opacity = clampOpacity(alpha);
                    if (selectedCurve !== undefined) {
                        liveUpdates.updateCurveOpacity(selectedCurve);
                    }
                }
                // A gradient is authored in the popover: its Gradient tab picks the stop, and this
                // writes the colour onto that stop. Checked per input, because the picker can turn the
                // curve into a gradient while it is still open.
                const stops = curve.gradientColors;
                if (
                    stops !== undefined &&
                    curve.colorCustom !== true &&
                    curve.fillPattern === undefined
                ) {
                    stops[activeStop] = hex;
                    // Surgical stop update: the def is a live node, and a full re-render would
                    // close the popover the stop is being edited in.
                    if (selectedCurve !== undefined) {
                        const stopElement = svg?.querySelectorAll(
                            `#graph-grad-${String(selectedCurve)} stop`
                        )[activeStop];
                        stopElement?.setAttribute('stop-color', hex);
                    }
                    host.onLive();
                    return;
                }
                // Read the hatch at input time: a pattern can be applied from the picker's Pattern tab
                // while this popover is still open, and the colour must land on the hatch.
                const hatch = hatchOf(curve);
                if (hatch === undefined) {
                    curve.color = hex;
                    // A hand-picked colour is data now: it beats style defaults AND overrides.
                    curve.colorCustom = true;
                    delete curve.fillPattern;
                    delete curve.gradientColors;
                    if (selectedCurve !== undefined) {
                        liveUpdates.updateCurveColor(selectedCurve);
                    }
                } else {
                    curve.patternColor = hex;
                    // The hatch is a def, and the band's edge follows it in styles without an ink
                    // outline: patch both so the tint is visible while the popover is still open.
                    if (selectedCurve !== undefined) {
                        liveUpdates.updateCurvePattern(selectedCurve, hex);
                    }
                }
                host.onLive();
            },
            onChange: () => {
                const curve = selected();
                // Store opacity only when it differs from the default, so the URL stays minimal.
                if (curve?.opacity === DEFAULT_OPACITY) {
                    delete curve.opacity;
                }
                // The popover is no longer anchored on a swatch: the toolbar trigger is next.
                swatchAnchor = undefined;
                host.onCommit();
            },
        });

        gFill.append(colorPicker.element);

        toolbarSyncs.push(() => {
            const curve = selected();
            if (curve === undefined) {
                colorPicker.setFills(undefined);
                colorPicker.close();
                colorPicker.element.hidden = true;
                return;
            }
            const style = getActiveStyle();
            // The fill tabs are the fill menu: the shape's value plus the chips the style offers.
            colorPicker.setFills({
                value: fillSelectionFor(curve),
                chips: fillChipsFor({
                    fills: style.fills,
                    shape: curve,
                    color: curve.color,
                    index: selectedCurve ?? 0,
                    ink: patternInk(style),
                }),
                select: applyFillChoice,
                selectStop: (index) => {
                    activeStop = index;
                },
                pattern: {
                    setScale: (scale) => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        target.patternScale = clampPatternScale(scale);
                        // `render()` re-syncs this toolbar, so the picker survives (it is created
                        // once) and the defs are rebuilt at the new tile size.
                        render();
                        return fillChipsFor({
                            fills: style.fills,
                            shape: target,
                            color: target.color,
                            index: selectedCurve ?? 0,
                            ink: patternInk(style),
                        });
                    },
                },
                gradient: {
                    setAngle: (angle) => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        target.gradientAngle = normalizeGradientAngle(angle);
                        render();
                        return fillChipsFor({
                            fills: style.fills,
                            shape: target,
                            color: target.color,
                            index: selectedCurve ?? 0,
                            ink: patternInk(style),
                        });
                    },
                    addStop: () => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        // `activeStop` is the picker's, told through `selectStop`: the new stop sits
                        // right after the one being edited, coloured by its neighbours.
                        target.gradientColors = insertGradientStop(
                            target.gradientColors ?? [],
                            activeStop
                        );
                        render();
                        return fillChipsFor({
                            fills: style.fills,
                            shape: target,
                            color: target.color,
                            index: selectedCurve ?? 0,
                            ink: patternInk(style),
                        });
                    },
                    removeStop: () => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        target.gradientColors = removeGradientStop(
                            target.gradientColors ?? [],
                            activeStop
                        );
                        render();
                        return fillChipsFor({
                            fills: style.fills,
                            shape: target,
                            color: target.color,
                            index: selectedCurve ?? 0,
                            ink: patternInk(style),
                        });
                    },
                },
            });

            const hatch = hatchOf(curve);
            const stops = curve.gradientColors;
            const isCustomGradient =
                stops !== undefined &&
                curve.colorCustom !== true &&
                curve.fillPattern === undefined;

            // One swatch, whatever the fill: a gradient shows the stop the popover is editing, so the
            // trigger and the popover can never disagree about which colour they are showing.
            let seed = hatch === undefined ? curve.color : hatch.color;
            if (isCustomGradient) {
                seed = stops.at(activeStop) ?? curve.color;
            }
            colorPicker.setValue(seed);
            colorPicker.element.hidden = false;
            let label = 'Curve colour';
            if (hatch !== undefined) {
                label = 'Pattern colour';
            }
            if (isCustomGradient) {
                label = 'Gradient colour';
            }
            colorPicker.element.setAttribute('aria-label', label);

            // Presets depend on the style and the theme, so refresh them only when they change.
            const presets = presetsForStyle();
            const presetSignature = presets.map((swatch) => swatch.color).join(',');
            if (presetSignature === presetsSignature) {
                return;
            }
            presetsSignature = presetSignature;
            colorPicker.setPresets(presets);
        });

        const gStyle = toolbar.group(segCurve);
        toolbar.check(
            gStyle,
            'Smooth',
            () => selected()?.smooth ?? false,
            (checked) => {
                const curve = selected();
                if (curve === undefined) {
                    return;
                }

                curve.smooth = checked;
                host.onCommit();
            }
        );

        const gOrder = toolbar.group(segCurve);
        toolbar.button(
            gOrder,
            '⟨',
            'Send curve backward',
            () => {
                if (selectedCurve === undefined || !didMoveCurve(model(), selectedCurve, -1)) {
                    return;
                }

                // Follow the moved curve so the selection stays on it.
                selectedCurve = afterMove(selectedCurve, selectedCurve, selectedCurve - 1);
                host.onCommit();
            },
            () => selectedCurve !== undefined && selectedCurve > 0
        );
        toolbar.button(
            gOrder,
            '⟩',
            'Bring curve forward',
            () => {
                if (selectedCurve === undefined || !didMoveCurve(model(), selectedCurve, 1)) {
                    return;
                }

                selectedCurve = afterMove(selectedCurve, selectedCurve, selectedCurve + 1);
                host.onCommit();
            },
            () => selectedCurve !== undefined && selectedCurve < model().curves.length - 1
        );

        const segGraph = toolbar.segment();
        const gToggles = toolbar.group(segGraph);
        toolbar.check(
            gToggles,
            'Snap to phases',
            () => isSnapEnabled,
            (checked) => {
                isSnapEnabled = checked;
            }
        );
        toolbar.check(
            gToggles,
            'Numeric axis',
            () => model().numericAxis,
            (checked) => {
                model().numericAxis = checked;
                host.onCommit();
            }
        );

        return colorPicker;
    }

    function updateToolbar(): void {
        for (const segment of toolbarSegments) {
            const isVisible = segment.visible();
            segment.element.style.display = isVisible ? '' : 'none';
            // A hidden segment takes its leading divider with it, so the row never shows a
            // dangling separator when the curve segment is collapsed.
            if (segment.divider !== undefined) {
                segment.divider.style.display = isVisible ? '' : 'none';
            }
        }
        for (const sync of toolbarSyncs) {
            sync();
        }
    }

    // --- Public actions ------------------------------------------------------

    function deleteSelected(): void {
        const m = model();
        if (selectedPoint !== undefined && selectedCurve !== undefined) {
            const curve = itemAt(m.curves, selectedCurve);
            if (curve && canRemovePoint(curve)) {
                didRemovePoint(m, selectedCurve, curve.points.indexOf(selectedPoint));
                selectedPoint = undefined;
                host.onCommit();
                return;
            }
        }
        if (selectedCurve === undefined || !didRemoveCurve(m, selectedCurve)) {
            return;
        }

        selectedCurve = undefined;
        selectedPoint = undefined;
        host.onCommit();
    }

    function clearSelection(): void {
        if (selectedCurve === undefined && selectedPoint === undefined) {
            return;
        }
        selectedCurve = undefined;
        selectedPoint = undefined;
        render();
    }

    function didNudge(dx: number, dy: number): boolean {
        if (selectedPoint === undefined || selectedCurve === undefined) {
            return false;
        }
        const curve = itemAt(model().curves, selectedCurve);
        if (curve?.points.includes(selectedPoint) !== true) {
            return false;
        }
        didSetPoint(model(), selectedCurve, {
            point: selectedPoint,
            x: selectedPoint.x + dx,
            y: selectedPoint.y + dy,
        });
        host.onCommit();
        return true;
    }

    return { render, deleteSelected, clearSelection, nudge: didNudge };
}
