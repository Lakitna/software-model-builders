/**
 * The canvas-pointer kit's capture-based drag lifecycle: captures the pointer on the canvas, owns
 * the move/up/cancel listeners, detaches every one when the drag ends and commits once on
 * pointerup.
 *
 * The drag state, threshold and math stay in the app: this module only holds the listener and
 * capture bookkeeping a per-editor drag loop shares. A drag whose target is already resolved stays
 * on `startGesture`, and a per-editor capture loop whose state serves selection or double-click
 * keeps its shape (`agent_memory/chrome-ui.md`, "The drag loop is per editor").
 */

export interface CaptureDragHandlers {
    /**
     * Called for every pointermove while the drag is held.
     */
    onMove(event: PointerEvent): void;
    /**
     * Called exactly once on pointerup, after the capture is released and the listeners detach.
     */
    onCommit(event: PointerEvent): void;
    /**
     * Called on pointercancel after the listeners detach and the capture is released; a cancelled
     * drag never commits.
     */
    onCancel?(event: PointerEvent): void;
}

export function startCaptureDrag(
    canvas: HTMLElement,
    down: PointerEvent,
    handlers: CaptureDragHandlers
): void {
    const { pointerId } = down;
    canvas.setPointerCapture(pointerId);

    function finish(event: PointerEvent, isCommit: boolean): void {
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerCancel);
        if (canvas.hasPointerCapture(pointerId)) {
            canvas.releasePointerCapture(pointerId);
        }
        if (isCommit) {
            handlers.onCommit(event);
        } else if (handlers.onCancel !== undefined) {
            handlers.onCancel(event);
        }
    }

    function onPointerMove(event: PointerEvent): void {
        handlers.onMove(event);
    }

    function onPointerUp(event: PointerEvent): void {
        finish(event, true);
    }

    function onPointerCancel(event: PointerEvent): void {
        finish(event, false);
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
}
