/**
 * Where the popover sits: anchoring it under its trigger (or a supplied rect), and letting the user
 * drag it away. No picker state is touched — the only thing kept here is whether the user has moved
 * it, which is what stops a resize from snapping it back.
 */

import { clampTo } from './model';

/**
Where the popover points. The trigger supplies its own rect; the graph's legend swatch supplies the
swatch's, because a swatch *is* the curve's colour control.
*/
export interface ColorPickerAnchor {
    readonly left: number;
    readonly top: number;
    readonly bottom: number;
}

const VIEWPORT_MARGIN = 8;
const TRIGGER_GAP = 6;

/**
How long after a dismissing pointerdown the picker refuses to reopen. The gesture that closes it can
ask for it again a few events later (pointerdown → click), which would look like nothing happened.
*/
export const DISMISS_GUARD_MS = 350;

/**
Anchor a fixed popover under its trigger, flipping above when there is no room below and clamping
inside the viewport horizontally. `fixed` means no scroll arithmetic is needed at all.
*/
export function placePopover(popover: HTMLElement, anchor: ColorPickerAnchor): void {
    const size = popover.getBoundingClientRect();
    const maxLeft = Math.max(VIEWPORT_MARGIN, globalThis.innerWidth - size.width - VIEWPORT_MARGIN);
    const isRoomBelow =
        anchor.bottom + TRIGGER_GAP + size.height <= globalThis.innerHeight - VIEWPORT_MARGIN;
    const below = anchor.bottom + TRIGGER_GAP;
    const above = anchor.top - size.height - TRIGGER_GAP;
    const top = isRoomBelow || above < VIEWPORT_MARGIN ? below : above;
    const maxTop = Math.max(
        VIEWPORT_MARGIN,
        globalThis.innerHeight - size.height - VIEWPORT_MARGIN
    );
    popover.style.left = `${String(Math.round(clampTo(anchor.left, VIEWPORT_MARGIN, maxLeft)))}px`;
    popover.style.top = `${String(Math.round(clampTo(top, VIEWPORT_MARGIN, maxTop)))}px`;
}

export interface PopoverDrag {
    /**
    True once the user has dragged it — a resize must not re-anchor a popover they placed.
    */
    readonly isMoved: () => boolean;
    /**
    Forget the move (every open starts anchored to the trigger again).
    */
    readonly reset: () => void;
}

/**
Wire the head's grip as a drag handle. The popover stays inside the viewport while it moves, and the
offset is measured from the popover's own box so the grab point is kept.
*/
export function createPopoverDrag(popover: HTMLElement, handle: HTMLElement): PopoverDrag {
    let dragOffset: { readonly x: number; readonly y: number } | undefined;
    let isMoved = false;

    handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }
        const box = popover.getBoundingClientRect();
        dragOffset = { x: event.clientX - box.left, y: event.clientY - box.top };
        handle.setPointerCapture(event.pointerId);
        popover.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', (event) => {
        if (dragOffset === undefined || !handle.hasPointerCapture(event.pointerId)) {
            return;
        }
        const box = popover.getBoundingClientRect();
        const maxLeft = Math.max(
            VIEWPORT_MARGIN,
            globalThis.innerWidth - box.width - VIEWPORT_MARGIN
        );
        const maxTop = Math.max(
            VIEWPORT_MARGIN,
            globalThis.innerHeight - box.height - VIEWPORT_MARGIN
        );
        popover.style.left = `${String(
            Math.round(clampTo(event.clientX - dragOffset.x, VIEWPORT_MARGIN, maxLeft))
        )}px`;
        popover.style.top = `${String(
            Math.round(clampTo(event.clientY - dragOffset.y, VIEWPORT_MARGIN, maxTop))
        )}px`;
        isMoved = true;
    });
    handle.addEventListener('pointerup', (event) => {
        if (handle.hasPointerCapture(event.pointerId)) {
            handle.releasePointerCapture(event.pointerId);
        }
        dragOffset = undefined;
        popover.classList.remove('is-dragging');
    });

    return {
        isMoved: () => isMoved,
        reset: () => {
            isMoved = false;
        },
    };
}
