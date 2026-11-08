/**
 * The graph's formatting toolbar.
 *
 * Data-driven: each segment declares when it is visible and each control registers a `sync` closure
 * that refreshes its enabled/checked/value state, so `update()` only runs the registrations and
 * adding a control stays a local change at its call site. Three segments separated by dividers:
 * generic (undo/redo + preset, always), curve (shown only with a selection, where inapplicable
 * controls are disabled rather than hidden, so the row never jumps) and graph (the two toggles).
 *
 * Moved out of `editor.ts`. The editor keeps the colour picker built here, because the legend
 * swatch re-anchors that same popover on itself (`editor/swatch-picker.ts`).
 */

import { type PresetSwatch, presetSwatchesFor } from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import {
    type ColorPicker,
    type ColorPickerAnchor,
    type ShapeFillControls,
    createColorPicker,
    createHistoryControls,
    createPresetPicker,
} from '@repo/ui';
import type { EditorHost } from '../editor';
import {
    type Curve,
    type GraphModel,
    MAX_OPACITY,
    MIN_OPACITY,
    canRemoveCurve,
    cloneModel,
    didMoveCurve,
    didRemoveCurve,
} from '../model';
import { PRESETS } from '../presets';
import { getActiveStyle } from '../style-state';
import type { EditorContext } from './state';
import { createToolbarKit } from './toolbar-kit';
import { afterMove } from './utility';

/**
The active style's own colours — palette, hatch colours and gradient stops — for the picker's preset
row. Same rule the renderer paints with (`@repo/styles`), so a preset is always a colour this style
would have used. Module-level because it reads nothing from the toolbar's closure.
*/
function presetsForStyle(): PresetSwatch[] {
    const style = getActiveStyle();
    const isDark = isDarkMode();
    // Presets are the style's palette even when the fill rule ignores it: classic is data-driven,
    // but its palette is exactly what a user wants to pick from.
    const palette = isDark ? style.curves.palette.dark : style.curves.palette.light;
    return presetSwatchesFor({ fills: style.fills, palette });
}

/**
One segment of the toolbar, with the divider that hides with it.
*/
interface ToolbarSegment {
    readonly element: HTMLElement;
    readonly divider: HTMLElement | undefined;
    visible(): boolean;
}

export interface GraphToolbarOptions {
    readonly element: HTMLElement;
    readonly context: EditorContext;
    readonly host: EditorHost;
    model(): GraphModel;
    readonly shapeFill: ShapeFillControls;
    /**
    Where the curve picker opens: the legend swatch while it is driving the popover, else undefined
    so the popover sits under the toolbar button. Read on every open.
    */
    anchor(): ColorPickerAnchor | undefined;
}

export interface GraphToolbar {
    /**
    The curve fill picker. The legend swatch re-anchors this same popover on itself.
    */
    readonly colorPicker: ColorPicker;
    /**
    Refresh every segment's visibility and every control's state.
    */
    update(): void;
}

export function createGraphToolbar(options: GraphToolbarOptions): GraphToolbar {
    const { context, host, element, shapeFill } = options;

    const segments: ToolbarSegment[] = [];
    const syncs: (() => void)[] = [];
    const toolbar = createToolbarKit({ element, segments, syncs });

    /**
    Signature of the preset row last handed to the picker, so a sync only rebuilds it when the style
    or the theme actually changed the colours.
    */
    let presetsSignature = '';

    /**
    The selected curve, or undefined when nothing (or something stale) is picked.
    */
    function selected(): Curve | undefined {
        const index = context.selectedCurve;
        return index === undefined ? undefined : options.model().curves[index];
    }

    const colorPicker = buildToolbar();

    return { colorPicker, update };

    function buildToolbar(): ColorPicker {
        element.textContent = '';

        const segGeneric = toolbar.segment();
        const gHistory = toolbar.group(segGeneric);
        const history = createHistoryControls(host);
        gHistory.append(history.undo, history.redo);
        syncs.push(() => {
            history.sync();
        });

        // Preset picker: applying replaces the whole model. The selection is cleared BEFORE the
        // replace — replaceModel renders immediately, and stale selection state would paint
        // handles on the new model's first curve.
        const presetSelect = createPresetPicker({
            presets: PRESETS,
            title: 'Apply a preset',
            placeholder: 'Preset…',
            onPick: (index) => {
                context.selectedCurve = undefined;
                context.selectedPoint = undefined;
                host.replaceModel(cloneModel(PRESETS[index].data));
            },
        });
        segGeneric.append(presetSelect);

        const segCurve = toolbar.segment(() => selected() !== undefined);
        const gCurves = toolbar.group(segCurve);
        toolbar.button(
            gCurves,
            '🗑',
            'Delete selected curve',
            () => {
                const index = context.selectedCurve;
                if (index === undefined || !didRemoveCurve(options.model(), index)) {
                    return;
                }

                context.selectedCurve = undefined;
                context.selectedPoint = undefined;
                host.onCommit();
            },
            () => selected() !== undefined && canRemoveCurve(options.model())
        );

        /**
        Fill controls, mirroring the pyramid's layer toolbar: one fill-tab picker per curve. It edits
        the gradient's active stop when the curve paints a gradient, tints the hatch when hatched and
        sets the curve colour otherwise — and it is the curve's only opacity control: there is no
        separate opacity slider.
        */
        const gFill = toolbar.group(segCurve);

        const picker = createColorPicker({
            ariaLabel: shapeFill.label(),
            value: shapeFill.seed(),
            // The legend swatch re-anchors this same popover on itself; the toolbar trigger leaves
            // this undefined so the popover sits under the button. Read on every open.
            anchor: () => options.anchor(),
            // The picker's alpha row is this app's only opacity control: the separate range slider
            // is gone, so this reads the selected curve at open time.
            alpha: {
                min: MIN_OPACITY,
                max: MAX_OPACITY,
                read: () => shapeFill.opacity(),
            },
            presets: presetsForStyle(),
            // An outside press on an editable label opens the inline editor; committing here would
            // re-render and close it again (see `ColorPickerOptions.isEditableTarget`).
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

        gFill.append(picker.element);

        syncs.push(() => {
            const curve = selected();
            if (curve === undefined) {
                picker.setFills(undefined);
                picker.close();
                picker.element.hidden = true;
                return;
            }
            // The fill tabs are the shared fill menu: the shape's value plus the chips the style
            // offers, rebuilt from the model on every sync.
            picker.setFills(shapeFill.fills());
            // One swatch, whatever the fill: a gradient shows the stop the popover is editing, so the
            // trigger and the popover can never disagree about which colour they are showing.
            picker.setValue(shapeFill.seed());
            picker.element.hidden = false;
            picker.element.setAttribute('aria-label', shapeFill.label());

            // Presets depend on the style and the theme, so refresh them only when they change.
            const presets = presetsForStyle();
            const presetSignature = presets.map((swatch) => swatch.color).join(',');
            if (presetSignature === presetsSignature) {
                return;
            }
            presetsSignature = presetSignature;
            picker.setPresets(presets);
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
                const index = context.selectedCurve;
                if (index === undefined || !didMoveCurve(options.model(), index, -1)) {
                    return;
                }

                // Follow the moved curve so the selection stays on it.
                context.selectedCurve = afterMove(index, index, index - 1);
                host.onCommit();
            },
            () => context.selectedCurve !== undefined && context.selectedCurve > 0
        );
        toolbar.button(
            gOrder,
            '⟩',
            'Bring curve forward',
            () => {
                const index = context.selectedCurve;
                if (index === undefined || !didMoveCurve(options.model(), index, 1)) {
                    return;
                }

                context.selectedCurve = afterMove(index, index, index + 1);
                host.onCommit();
            },
            () =>
                context.selectedCurve !== undefined &&
                context.selectedCurve < options.model().curves.length - 1
        );

        const segGraph = toolbar.segment();
        const gToggles = toolbar.group(segGraph);
        toolbar.check(
            gToggles,
            'Snap to phases',
            () => context.isSnapEnabled,
            (checked) => {
                context.isSnapEnabled = checked;
            }
        );
        toolbar.check(
            gToggles,
            'Numeric axis',
            () => options.model().numericAxis,
            (checked) => {
                options.model().numericAxis = checked;
                host.onCommit();
            }
        );

        return picker;
    }

    function update(): void {
        for (const segment of segments) {
            const isVisible = segment.visible();
            segment.element.style.display = isVisible ? '' : 'none';
            // A hidden segment takes its leading divider with it, so the row never shows a
            // dangling separator when the curve segment is collapsed.
            if (segment.divider !== undefined) {
                segment.divider.style.display = isVisible ? '' : 'none';
            }
        }
        for (const sync of syncs) {
            sync();
        }
    }
}
