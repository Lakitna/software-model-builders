/**
 * The picker's input handlers: what a channel row, a text field and the saturation square write.
 *
 * It is a module because these are the only paths that mutate the colour model, and the rule they
 * share — paint, then report through the live-edit cadence — is easier to keep honest in one place
 * than spread across the assembly.
 *
 * Boundaries: no DOM construction and no commit. `commit` and `dismiss` stay in `index.ts` because
 * they consult the popover lifecycle; this module only edits the model.
 */

import type { PickerChannelId } from './dom';
import type { applyHslPatch, applyRgbPatch } from './model';
import {
    type ColorModel,
    type ColorModelTab,
    applySquareFraction,
    didLoadColour,
    hexOf,
    setAlpha,
    textOf,
} from './model';

/**
What the handlers need from the picker that owns them.
*/
export interface InteractionDependencies {
    /**
    The live colour state these handlers mutate.
    */
    readonly colour: ColorModel;
    /**
    The saturation/value square whose pointer maths they translate.
    */
    readonly square: HTMLElement;
    /**
    Repaint after a model change.
    */
    readonly paint: () => void;
    /**
    The RGB/HSL writes owned by the render pass.
    */
    readonly editedRgb: (patch: Parameters<typeof applyRgbPatch>[1]) => void;
    readonly editedHsl: (patch: Parameters<typeof applyHslPatch>[1]) => void;
    /**
    The active model tab: the code field's canonical text depends on it, so an untouched commit can
    be told apart from a lossy one.
    */
    readonly tab: () => ColorModelTab;
    /**
    The live-edit cadence, late-bound to the assembly that owns it.
    */
    readonly schedule: () => void;
}

export interface Interactions {
    /**
    Paint the current state and queue one live report for the next frame.
    */
    afterEdit(): void;
    /**
    Apply one channel row's value to the colour model.
    */
    applyChannel(id: PickerChannelId, value: number): void;
    /**
    Read a text field into the model, flagging the field when it does not parse.
    */
    applyText(input: HTMLInputElement): void;
    /**
    Translate a square pointer event into saturation/value.
    */
    applySquarePointer(event: PointerEvent): void;
}

export function createInteractions(dependencies: InteractionDependencies): Interactions {
    const { colour, square } = dependencies;

    /**
     * Apply one channel row's value to the colour model. The rows live in `dom.ts`, which reports
     * only *which* channel moved; the transition itself belongs here, with the rest of the model
     * access, so a row can never write the state directly.
     */
    function applyChannel(id: PickerChannelId, value: number): void {
        channelAppliers[id](value);
    }

    /**
     * What each row writes. One entry per channel id, so a new row cannot be added without saying
     * what it edits.
     */
    const channelAppliers: Record<PickerChannelId, (value: number) => void> = {
        hue(value) {
            colour.hue = value;
            afterEdit();
        },
        red(value) {
            dependencies.editedRgb({ r: value });
        },
        green(value) {
            dependencies.editedRgb({ g: value });
        },
        blue(value) {
            dependencies.editedRgb({ b: value });
        },
        saturation(value) {
            dependencies.editedHsl({ s: value / 100 });
        },
        lightness(value) {
            dependencies.editedHsl({ l: value / 100 });
        },
        alpha(value) {
            setAlpha(colour, value / 100);
            afterEdit();
        },
    };

    function applyText(input: HTMLInputElement): void {
        const beforeHex = hexOf(colour);
        // The field's own canonical text: the HSL tab prints rounded degrees and percentages, so
        // parsing it back can shift the model by a byte even when the user edited nothing.
        const beforeCode = textOf(colour, dependencies.tab());
        if (!didLoadColour(colour, input.value, undefined)) {
            input.classList.add('is-invalid');
            return;
        }
        input.classList.remove('is-invalid');
        if (
            input.value === beforeHex ||
            input.value === beforeCode ||
            hexOf(colour) === beforeHex
        ) {
            return;
        }
        afterEdit();
    }

    /**
     * The square's pointer maths: left is saturation, top is brightness (1 at the top).
     */
    function applySquarePointer(event: PointerEvent): void {
        const box = square.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) {
            return;
        }
        applySquareFraction(
            colour,
            (event.clientX - box.left) / box.width,
            (event.clientY - box.top) / box.height
        );
        dependencies.paint();
        dependencies.schedule();
    }

    function afterEdit(): void {
        dependencies.paint();
        dependencies.schedule();
    }

    return { afterEdit, applyChannel, applyText, applySquarePointer };
}
