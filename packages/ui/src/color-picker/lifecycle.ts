/**
When the picker is on screen — and the four rules that keep that honest.

1. **Only one popover exists at a time.** It is appended to `<body>` on open (never inside a toolbar:
   the pyramid clears its toolbar with `textContent = ''`) and *removed* on close, not merely hidden,
   so a locator is unambiguous by construction and closed pickers leave nothing behind.
2. **Every listener it adds is removed on the same close path.** A picker that leaves a capture-phase
   `pointerdown` on `document` will dismiss the next picker on its first click.
3. **A dismissal is remembered.** A legend swatch commits the open picker (outside press) and asks for
   a new one in the same gesture; without the guard window it would reopen instantly.
4. **Focus comes back only when a person would expect it.** `Escape`/outside press restore it (never
   scrolling the page); `Enter` in a field must not, or the same key press activates the button and
   reopens the picker.
*/

import { DISMISS_GUARD_MS, placePopover, type ColorPickerAnchor } from './placement';

export interface PopoverLifecycleDependencies {
    readonly popover: HTMLElement;
    readonly trigger: HTMLButtonElement;
    /**
    Where the popover points: the caller's anchor when it supplied one, else the trigger's rect.
    */
    anchor(): ColorPickerAnchor;
    /**
    True when the user has dragged the popover — it then stays where they put it on resize.
    */
    isDragMoved(): boolean;
    /**
    Forget a previous drag, so a freshly opened popover starts from its anchor.
    */
    resetDrag(): void;
    /**
    Put the right content in before the popover becomes visible (alpha, presets, fill tabs).
    */
    beforeOpen(): void;
    /**
    Paint the picker once it is visible.
    */
    afterOpen(): void;
    /**
    `Escape` in the popover: applies the pending edit and closes. It must also stop the event, or
    the app's own window-level Escape clears the selection this picker belongs to.
    */
    onEscape(): void;
    /**
    A pointer press outside the popover and its trigger.
    */
    onOutsidePress(target: EventTarget | null): void;
}

export interface PopoverLifecycle {
    readonly isOpen: () => boolean;
    readonly open: () => void;
    readonly close: (options?: { readonly restoreFocus?: boolean }) => void;
    /**
    Record "this popped over was just dismissed" so the guard window applies.
    */
    readonly markDismissed: () => void;
}

/**
Bind the visibility state, the listener set and the focus rules to one popover.
*/
export function createPopoverLifecycle(
    dependencies: PopoverLifecycleDependencies
): PopoverLifecycle {
    const { popover, trigger } = dependencies;
    let isOpen = false;
    /**
    When the popover was last dismissed by an outside pointerdown.
    */
    let dismissedAt = 0;

    function onDocumentPointerDown(event: PointerEvent): void {
        const { target } = event;
        if (target instanceof Node && (popover.contains(target) || trigger.contains(target))) {
            return;
        }
        dependencies.onOutsidePress(target);
    }

    function onDocumentKeyDown(event: KeyboardEvent): void {
        if (event.key !== 'Escape') {
            return;
        }
        event.preventDefault();
        // Consume it: the app listens for Escape on the window to clear its selection, and closing
        // the picker must not also deselect the shape the picker belongs to.
        event.stopPropagation();
        // Applies, not reverts: Escape means "get this out of the way" here, not "undo".
        dependencies.onEscape();
    }

    function onWindowResize(): void {
        // A picker the user has dragged belongs where they put it, not where the trigger is.
        if (dependencies.isDragMoved()) {
            return;
        }
        placePopover(popover, dependencies.anchor());
    }

    function open(): void {
        if (isOpen || Date.now() - dismissedAt < DISMISS_GUARD_MS) {
            return;
        }
        isOpen = true;
        dependencies.beforeOpen();
        dependencies.afterOpen();
        popover.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        document.body.append(popover);
        placePopover(popover, dependencies.anchor());
        document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true });
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('resize', onWindowResize);
        dependencies.resetDrag();
        // No input is focused: focusing the hex field on every open fought tab navigation, and the
        // dialog itself takes focus so Escape/typing keeps a sensible starting point.
        popover.focus({ preventScroll: true });
    }

    /**
     * Close the popover. `restoreFocus` puts focus back on the trigger — right for a pointer press or
     * `Escape`, wrong for `Enter`: focusing the button there would let the same key press activate it
     * and immediately reopen the picker.
     */
    function close(closeOptions?: { readonly restoreFocus?: boolean }): void {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        popover.hidden = true;
        // Removed rather than left hidden: only one picker is ever open, so one popover in the
        // document keeps locators unambiguous and leaves nothing behind for closed pickers.
        popover.remove();
        trigger.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', onDocumentPointerDown, true);
        document.removeEventListener('keydown', onDocumentKeyDown);
        window.removeEventListener('resize', onWindowResize);
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        if (closeOptions?.restoreFocus === false) {
            return;
        }
        // A pyramid repaint may have replaced the trigger; only restore focus to a live node. Never
        // scroll: closing a popover the user opened while scrolled down must not jump the page.
        if (trigger.isConnected) {
            trigger.focus({ preventScroll: true });
        }
    }

    return {
        isOpen: () => isOpen,
        open,
        close,
        markDismissed: () => {
            dismissedAt = Date.now();
        },
    };
}
