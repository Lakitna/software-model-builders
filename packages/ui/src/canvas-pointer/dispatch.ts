/**
 * The canvas-pointer kit's DOM-free core: the ordered press candidates and the inline-editor
 * deferral.
 *
 * It holds no hit rules, no drag math, no model operations, no selection chrome and no app
 * actions: the app supplies every candidate and the action it consumes the press with.
 */

import type { CaptureDragHandlers } from './capture-drag';

/**
 * The slice of the inline editor the press skeleton defers to and commits.
 */
export interface PressEditor {
    hasActive(): boolean;
    commitActive(): void;
}

/**
 * What a consuming candidate can ask the kit's canvas pointer to do.
 */
export interface PressControl {
    /**
     * Start a capture-based drag from this press: captures the pointer on the canvas, owns the
     * move/up/cancel listeners, detaches them on release and commits once on pointerup.
     */
    startDrag(down: PointerEvent, handlers: CaptureDragHandlers): void;
}

/**
 * One press candidate, highest priority first. `match` is the app's hit test and must not change
 * state; `consume` performs the press's action for the candidate that matched.
 */
export interface PointerCandidate {
    match(target: Element, event: PointerEvent): boolean;
    consume(target: Element, event: PointerEvent, control: PressControl): void;
}

/**
 * Build a press candidate from one hit test and its action, so `match` and `consume` share one
 * selector and can never disagree. `hit` receives the target and the pointer event, so a
 * target-only hit test is assignable too.
 */
export function pressCandidate<Hit>(
    hit: (target: Element, event: PointerEvent) => Hit | undefined,
    action: (matched: Hit, target: Element, event: PointerEvent) => void
): PointerCandidate {
    return {
        match: (target, event) => hit(target, event) !== undefined,
        consume: (target, event) => {
            const matched = hit(target, event);
            if (matched !== undefined) {
                action(matched, target, event);
            }
        },
    };
}

/**
 * Hand the press to the first candidate whose `match` returns true and stop there. Returns whether
 * a candidate consumed it; `false` is the caller's fallthrough (the empty canvas).
 */
export function didDispatchPointer(
    candidates: readonly PointerCandidate[],
    target: Element,
    event: PointerEvent,
    control: PressControl
): boolean {
    for (const candidate of candidates) {
        if (candidate.match(target, event)) {
            candidate.consume(target, event, control);
            return true;
        }
    }
    return false;
}

/**
 * The press skeleton's inline-editor rule. A press inside the open `.inline-editor` is left to the
 * browser (caret placement, text selection); any other press with an editor open commits it first,
 * so the press acts on the canvas the commit rebuilds.
 *
 * Returns whether the press must be left to the browser (`deferred`) and whether the commit ran
 * (`committed`): `{ deferred: true, committed: false }` for an active editor and an inside press,
 * `{ deferred: false, committed: true }` after committing an active editor for an outside press,
 * `{ deferred: false, committed: false }` when no editor is active.
 */
export function didDeferPressToEditor(
    editor: PressEditor,
    isPressInEditor: boolean
): { deferred: boolean; committed: boolean } {
    if (!editor.hasActive()) {
        return { deferred: false, committed: false };
    }
    if (isPressInEditor) {
        return { deferred: true, committed: false };
    }
    editor.commitActive();
    return { deferred: false, committed: true };
}
