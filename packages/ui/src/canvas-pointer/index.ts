/**
 * The canvas-pointer kit: the shared press-dispatch skeleton around an app's own canvas editor.
 *
 * It owns the ordered `{ match, consume }` candidate list, the inline-editor deferral (a press
 * inside `.inline-editor` is left to the browser; any other press commits the open editor before
 * dispatch), the canvas `pointerdown` attach point, and the capture-based drag lifecycle (capture,
 * move/up/cancel listeners, detach on release, commit once on pointerup). It owns no domain: no hit
 * rules, drag math, model operations, selection chrome or app actions.
 *
 * It adds no gesture shape of its own: a resolved drag stays on `startGesture`, and a drag whose
 * state serves selection or double-click keeps its per-editor capture loop; `startDrag` owns only
 * the capture/listener lifecycle around what the app supplies (`agent_memory/chrome-ui.md`, "The
 * drag loop is per editor").
 */

import { type CaptureDragHandlers, startCaptureDrag } from './capture-drag';
import {
    type PointerCandidate,
    type PressControl,
    type PressEditor,
    didDeferPressToEditor,
    didDispatchPointer,
} from './dispatch';

export type { CaptureDragHandlers } from './capture-drag';
export { pressCandidate } from './dispatch';
export type { PointerCandidate, PressControl, PressEditor } from './dispatch';

export interface CanvasPointerOptions {
    /**
     * The canvas that carries the `pointerdown` listener and captures drag pointers.
     */
    readonly canvas: HTMLElement;
    /**
     * The inline editor the press skeleton defers to and commits before dispatch.
     */
    readonly editor: PressEditor;
    /**
     * Ordered press candidates: the first whose `match` returns true consumes the press.
     */
    readonly candidates: readonly PointerCandidate[];
    /**
     * Resolve the element the press acts on. `isCommitted` is true only when `commitActive()` ran
     * before this call, and the commit may have rebuilt the canvas, so the caller can re-resolve
     * from coordinates. Defaults to the event's target element.
     */
    readonly resolveTarget?: (event: PointerEvent, isCommitted: boolean) => Element | undefined;
    /**
     * The fallthrough when no candidate matched the press (the app's empty-canvas behaviour).
     */
    readonly onUnhandled?: (target: Element, event: PointerEvent) => void;
}

export interface CanvasPointer {
    /**
     * Attach the canvas `pointerdown` listener; called once at editor construction.
     */
    attach(): void;
    /**
     * Handle one press; the listener `attach` wires to the canvas.
     */
    onPointerDown(event: PointerEvent): void;
    /**
     * Start a capture-based drag from a press: captures the pointer on the canvas, owns the
     * move/up/cancel listeners, detaches them when it ends and commits once on pointerup.
     */
    startDrag(down: PointerEvent, handlers: CaptureDragHandlers): void;
}

function targetElement(event: PointerEvent): Element | undefined {
    return event.target instanceof Element ? event.target : undefined;
}

export function createCanvasPointer(options: CanvasPointerOptions): CanvasPointer {
    const { canvas, editor, candidates } = options;

    function startDrag(down: PointerEvent, handlers: CaptureDragHandlers): void {
        startCaptureDrag(canvas, down, handlers);
    }

    const control: PressControl = { startDrag };

    function onPointerDown(event: PointerEvent): void {
        const pressed = targetElement(event);
        const isPressInEditor = pressed !== undefined && pressed.closest('.inline-editor') !== null;
        const { deferred, committed } = didDeferPressToEditor(editor, isPressInEditor);
        if (deferred) {
            return;
        }
        const target =
            options.resolveTarget === undefined ? pressed : options.resolveTarget(event, committed);
        if (target === undefined) {
            return;
        }
        if (
            !didDispatchPointer(candidates, target, event, control) &&
            options.onUnhandled !== undefined
        ) {
            options.onUnhandled(target, event);
        }
    }

    return {
        attach(): void {
            canvas.addEventListener('pointerdown', onPointerDown);
        },
        onPointerDown,
        startDrag,
    };
}
