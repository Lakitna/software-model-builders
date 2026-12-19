/**
 * The curve fill half of the picker, shared with the pyramid: the menu, the chips, the hatch density,
 * the gradient stops and direction, and the live edits. This builder supplies only the selected
 * curve, the toolbar sync as its repaint, and the surgical patches.
 *
 * Moved out of `editor.ts` so the entry stays within its wiring budget.
 */

import { isDarkMode } from '@repo/theme';
import { type ShapeFillControls, createShapeFillControls } from '@repo/ui';
import {
    type Curve,
    DEFAULT_OPACITY,
    type GraphModel,
    MAX_OPACITY,
    MIN_OPACITY,
} from '../../model';
import { getActiveStyle } from '../../style-state';
import type { EditorContext } from '../state';

/**
The theme's ink: the last-resort hatch colour. Shared by the picker's chips and the renderer, so a
preview of a style-driven hatch cannot disagree with the canvas.
*/
function patternInk(style: ReturnType<typeof getActiveStyle>): string {
    return isDarkMode() ? style.canvas.dark.ink : style.canvas.light.ink;
}

export interface CurveFillDependencies {
    readonly context: EditorContext;
    model(): GraphModel;
    render(): void;
    onLive(): void;
    onClose(): void;
    updateCurveOpacity(index: number): void;
    updateCurvePattern(index: number, color: string): void;
    updateCurveColor(index: number): void;
}

export function createCurveFillControls(dependencies: CurveFillDependencies): ShapeFillControls {
    const { context } = dependencies;

    /**
    The selected curve, or undefined when nothing (or something stale) is picked.
    */
    function selected(): Curve | undefined {
        const { selectedCurve } = context;
        return selectedCurve === undefined ? undefined : dependencies.model().curves[selectedCurve];
    }

    return createShapeFillControls<Curve>({
        shape: () => selected(),
        fills: () => getActiveStyle().fills,
        index: () => context.selectedCurve ?? 0,
        ink: () => patternInk(getActiveStyle()),
        repaint: () => {
            // `render()` only re-syncs this toolbar, so the picker (created once) stays open.
            dependencies.render();
        },
        onLive: () => {
            dependencies.onLive();
        },
        defaultOpacity: DEFAULT_OPACITY,
        opacityBounds: { min: MIN_OPACITY, max: MAX_OPACITY },
        solidLabel: 'Curve colour',
        patch: {
            opacity() {
                if (context.selectedCurve !== undefined) {
                    dependencies.updateCurveOpacity(context.selectedCurve);
                }
            },
            stop(_curve, stopIndex, hex) {
                // Surgical stop update: the def is a live node, and a full re-render would close the
                // popover the stop is being edited in.
                const stops =
                    context.svg === undefined
                        ? undefined
                        : context.svg.querySelectorAll(
                              `#graph-grad-${String(context.selectedCurve ?? 0)} stop`
                          );
                const stopElement = stops === undefined ? undefined : stops[stopIndex];
                if (stopElement !== undefined) {
                    stopElement.setAttribute('stop-color', hex);
                }
            },
            hatch(_curve, hex) {
                if (context.selectedCurve !== undefined) {
                    dependencies.updateCurvePattern(context.selectedCurve, hex);
                }
            },
            solid() {
                if (context.selectedCurve !== undefined) {
                    dependencies.updateCurveColor(context.selectedCurve);
                }
            },
        },
        onClose: () => {
            // The popover is no longer anchored on a swatch: the toolbar trigger is next.
            dependencies.onClose();
        },
    });
}
