/**
 * The fill half of a colour picker, wired once for every builder.
 *
 * Both editors used to build the same `ColorPickerFills` object and the same `onInput` branch chain
 * against their own layer/curve type — the fill menu's vocabulary, the chips, the pattern scale, the
 * gradient stops and the direction, the live gradient-stop edit, the live hatch tint and the live
 * solid repaint. Only three things are actually app-specific: which shape is selected, how to do the
 * surgical repaint during a drag, and how to repaint the canvas. This module owns the rest, so a
 * transition can no longer exist in two versions (the copies had already drifted).
 *
 * Boundaries: `@repo/ui` has no runtime dependency on `@repo/builder` — the package's only reach into
 * it is the manifest's `import type { Builder }` — and this module knows nothing about layers,
 * curves or presets: it speaks `ShapeFill`, `StyleFills` and the picker's own contract.
 */

import {
    type FillChipGroups,
    type MutableShapeFill,
    type StyleFills,
    applyFillChoiceToShape,
    clampOpacity,
    clampPatternScale,
    fillChipsFor,
    fillChoiceOf,
    fillSelectionFor,
    insertGradientStop,
    MIN_GRADIENT_STOPS,
    normalizeGradientAngle,
    patternForShape,
    removeGradientStop,
    shapeOpacity,
} from '@repo/styles';

import type { ColorPickerFills } from './color-picker';

export interface ShapeFillHost<TShape extends MutableShapeFill> {
    /**
    The shape being edited, or `undefined` when nothing is selected (the picker then hides its fill
    tabs and the toolbar hides its trigger).
    */
    shape(): TShape | undefined;
    /**
    The active style's fill data.
    */
    fills(): StyleFills;
    /**
    The shape's position in the style's cycle — hatches and gradients cycle per shape.
    */
    index(): number;
    /**
    The active theme's ink: the last-resort hatch colour, exactly as the renderer resolves it.
    */
    ink(): string;
    /**
    Canvas-only repaint. Never a full editor render: the pyramid rebuilds its toolbar on one, which
    would destroy the popover the user is working in.
    */
    repaint(): void;
    /**
    Sync the URL during a live edit (`host.onLive` in every app). It never repaints.
    */
    onLive(): void;
    /**
    This builder's opacity default, so a shape at the default never stores an `opacity` field.
    */
    readonly defaultOpacity: number;
    readonly opacityBounds: { readonly min: number; readonly max: number };
    /**
    The trigger's accessible name when the shape is neither hatched nor a gradient — the builder's
    own wording (`Layer colour`, `Curve colour`).
    */
    readonly solidLabel: string;
    /**
    Surgical repaints, so a drag is visible before the popover closes. Each one patches the live DOM
    for `shape` only; a full re-render would close the picker.
    */
    readonly patch: {
        opacity(shape: TShape, value: number): void;
        stop(shape: TShape, stopIndex: number, hex: string): void;
        hatch(shape: TShape, hex: string): void;
        solid(shape: TShape, hex: string): void;
    };
    /**
    Runs when the popover closes, before the app records history — for state the app keeps outside
    the model (the graph clears its legend-swatch anchor here).
    */
    onClose?(shape: TShape): void;
}

export interface ShapeFillControls {
    /**
    The picker's fill tabs as they are now, or `undefined` when nothing is selected.
    */
    fills(): ColorPickerFills | undefined;
    /**
    Live edit from the picker: the colour at its current alpha.
    */
    onInput(hex: string, alpha: number | undefined): void;
    /**
    The popover closed: drop a default opacity and hand control back for the app's commit.
    */
    onChange(): void;
    /**
    The colour the trigger swatch shows: the hatch's ink, the gradient stop being edited, else the
    shape's own colour.
    */
    seed(): string;
    /**
    The trigger's accessible name, named for what the editor is actually painting.
    */
    label(): string;
    /**
    The shape's opacity, for the picker's alpha row.
    */
    opacity(): number;
}

export function createShapeFillControls<TShape extends MutableShapeFill>(
    host: ShapeFillHost<TShape>
): ShapeFillControls {
    /**
    Which gradient stop the shared colour editor points at. The picker owns this through
    `selectStop`; `onInput` writes whatever stop it last named.
    */
    let activeStop = 0;

    function chipsFor(shape: TShape): FillChipGroups {
        return fillChipsFor({
            fills: host.fills(),
            shape,
            color: shape.color,
            index: host.index(),
            ink: host.ink(),
        });
    }

    /**
    The hatch the shape paints right now, or `undefined` when it paints none. Read per input, because
    the picker can apply a hatch while the popover is still open.
    */
    function hatchOf(shape: TShape): { readonly color: string } | undefined {
        const pattern = patternForShape(host.fills(), shape, host.index(), host.ink());
        return pattern === undefined || pattern.name === 'none' ? undefined : pattern;
    }

    function isGradient(shape: TShape): boolean {
        return (
            shape.gradientColors !== undefined &&
            shape.colorCustom !== true &&
            shape.fillPattern === undefined
        );
    }

    function selected(): TShape | undefined {
        return host.shape();
    }

    return {
        seed(): string {
            const shape = selected();
            if (shape === undefined) {
                return '#000000';
            }
            const gradientStops = shape.gradientColors;
            const gradientStop =
                gradientStops === undefined ? undefined : gradientStops.at(activeStop);
            const hatch = hatchOf(shape);
            if (isGradient(shape)) {
                return gradientStop ?? shape.color;
            }
            return hatch === undefined ? shape.color : hatch.color;
        },

        label(): string {
            const shape = selected();
            if (shape === undefined) {
                return host.solidLabel;
            }
            const isPattern = hatchOf(shape) !== undefined;
            const fillLabel = isPattern ? 'Pattern colour' : host.solidLabel;
            return isGradient(shape) ? 'Gradient colour' : fillLabel;
        },

        opacity(): number {
            const shape = selected();
            return shape === undefined
                ? host.defaultOpacity
                : shapeOpacity(shape, host.defaultOpacity);
        },

        fills(): ColorPickerFills | undefined {
            const shape = selected();
            if (shape === undefined) {
                return undefined;
            }
            return {
                value: fillSelectionFor(shape),
                chips: chipsFor(shape),
                select: (value, colour) => {
                    const target = selected();
                    const choice = fillChoiceOf(value);
                    if (target === undefined || choice === undefined) {
                        // Nothing to apply: `undefined` means "keep the chips you have".
                        return;
                    }
                    applyFillChoiceToShape(target, choice, {
                        fills: host.fills(),
                        index: host.index(),
                        colour,
                        ink: host.ink(),
                    });
                    // Canvas only: the toolbar (and the open popover) must survive.
                    host.repaint();
                    return chipsFor(target);
                },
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
                        // The tile size is part of the chips, so they are rebuilt and handed back.
                        host.repaint();
                        return chipsFor(target);
                    },
                },
                gradient: {
                    setAngle: (angle) => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        target.gradientAngle = normalizeGradientAngle(angle);
                        host.repaint();
                        return chipsFor(target);
                    },
                    addStop: () => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        // The new stop goes right after the one being edited, coloured by its
                        // neighbours, so the ramp deepens instead of changing. Seed from the ramp
                        // the row shows: a stored list under the minimum is ignored by
                        // `gradientForShape`, so the row is showing the style's ramp, not that list.
                        const shown = chipsFor(target).gradientStops.map((chip) => chip.background);
                        const base =
                            target.gradientColors !== undefined &&
                            target.gradientColors.length >= MIN_GRADIENT_STOPS
                                ? target.gradientColors
                                : shown;
                        target.gradientColors = insertGradientStop(base, activeStop);
                        host.repaint();
                        return chipsFor(target);
                    },
                    removeStop: () => {
                        const target = selected();
                        if (target === undefined) {
                            return;
                        }
                        const shown = chipsFor(target).gradientStops.map((chip) => chip.background);
                        const base =
                            target.gradientColors !== undefined &&
                            target.gradientColors.length >= MIN_GRADIENT_STOPS
                                ? target.gradientColors
                                : shown;
                        target.gradientColors = removeGradientStop(base, activeStop);
                        host.repaint();
                        return chipsFor(target);
                    },
                },
            };
        },

        onInput(hex, alpha): void {
            const shape = selected();
            if (shape === undefined) {
                return;
            }
            if (alpha !== undefined) {
                shape.opacity = clampOpacity(alpha, host.defaultOpacity);
                // A slider no longer commits on release, so nothing else would repaint until close.
                host.patch.opacity(shape, shapeOpacity(shape, host.defaultOpacity));
            }
            // A gradient is authored in the popover: its Gradient tab picks the stop, and this writes
            // the colour onto that stop.
            if (isGradient(shape)) {
                const stops = shape.gradientColors;
                if (stops !== undefined) {
                    stops[activeStop] = hex;
                    host.patch.stop(shape, activeStop, hex);
                    host.onLive();
                    return;
                }
            }
            if (hatchOf(shape) === undefined) {
                shape.color = hex;
                // A hand-picked colour is data now: it beats style defaults AND overrides.
                shape.colorCustom = true;
                delete shape.fillPattern;
                delete shape.gradientColors;
                host.patch.solid(shape, hex);
            } else {
                shape.patternColor = hex;
                host.patch.hatch(shape, hex);
            }
            host.onLive();
        },

        onChange(): void {
            const shape = selected();
            if (shape === undefined) {
                return;
            }
            // Store opacity only when it differs from the default, so a payload stays as small as it
            // was before the picker owned alpha.
            if (shape.opacity === host.defaultOpacity) {
                delete shape.opacity;
            }
            if (host.onClose !== undefined) {
                host.onClose(shape);
            }
        },
    };
}
