/**
 * Inline text editing: click a text on the canvas and type over it.
 *
 * One implementation serves every editable text in every builder — the app supplies only a resolver
 * that turns a `data-edit-field` element into its current text plus a writer. That keeps the awkward
 * parts (focus timing, blur, `stopPropagation`, commit-before-rebuild) in one place instead of one
 * copy per builder, which is how the two copies drifted apart in the first place.
 *
 * Keyboard contract, identical for every field in every builder:
 *
 * - `Enter` commits a single-line field.
 * - `Enter` inserts a line break in a multi-line field; `Ctrl`/`Cmd` + `Enter` commits it. A textarea
 *   that submitted on plain `Enter` could not hold a paragraph, which is the whole point of the
 *   multi-line fields (notes, descriptor, callouts, legend blocks).
 * - `Escape` cancels and leaves the model untouched.
 * - Losing focus commits: an edit is never silently dropped.
 *
 * The input is centred on the text it edits, so the value never appears to jump. Focus is deferred by
 * a timeout ON PURPOSE: the mousedown that opened the editor is still dispatching, and a synchronous
 * `focus()` would be blurred immediately by that event's default action.
 */

/**
 * The text behind an element: what it says now, whether it is multi-line, and how to store a change.
 */
export interface InlineTextField {
    readonly value: string;
    readonly multiline: boolean;
    readonly write: (next: string) => void;
}

export interface InlineTextEditorOptions {
    /**
     * Where the input is absolutely positioned — the canvas host that contains the text element.
     */
    readonly canvas: HTMLElement;
    /**
     * Resolve a clicked element to its field, or `undefined` when it is not editable.
     */
    resolve(element: SVGElement): InlineTextField | undefined;
    /**
     * Repaint after a cancel (a commit repaints through `onCommit`).
     */
    render(): void;
    /**
     * A value was written: push history and repaint.
     */
    onCommit(): void;
}

export interface InlineTextEditor {
    /**
     * Open an input over `element` when it resolves to a field; otherwise do nothing. Only one
     * editor is ever open, so callers commit the pending one before hit-testing a new press.
     */
    start(element: SVGElement): void;
    /**
     * Commit the open editor, if any. Call before anything rebuilds the canvas.
     */
    commitActive(): void;
    hasActive(): boolean;
}

/**
 * Narrower than a layer label needs, wide enough that a short label is not clipped.
 */
const MIN_SINGLE_LINE_WIDTH = 160;
/**
 * Multi-line blocks (notes, callouts) need room to wrap.
 */
const MIN_MULTILINE_WIDTH = 240;
const MIN_MULTILINE_ROWS = 2;
const MAX_MULTILINE_ROWS = 8;

export function createInlineTextEditor(options: InlineTextEditorOptions): InlineTextEditor {
    let active: { readonly commit: () => void } | undefined;

    function start(element: SVGElement): void {
        // One at a time. A second editor over a rebuilt canvas would fight the first for focus.
        if (active !== undefined) {
            return;
        }
        const field = options.resolve(element);
        if (field !== undefined) {
            open(element, field);
        }
    }

    function open(element: SVGElement, field: InlineTextField): void {
        const canvasRect = options.canvas.getBoundingClientRect();
        const targetRect = element.getBoundingClientRect();
        const input = document.createElement(field.multiline ? 'textarea' : 'input');
        input.className = field.multiline ? 'inline-editor multiline' : 'inline-editor';
        input.value = field.value;
        input.style.width = `${String(
            Math.max(
                field.multiline ? MIN_MULTILINE_WIDTH : MIN_SINGLE_LINE_WIDTH,
                targetRect.width + 60
            )
        )}px`;
        // Centre on the text; the sheet's `translate(-50%, -50%)` completes the centring.
        input.style.left = `${String(
            targetRect.left + targetRect.width / 2 - canvasRect.left + options.canvas.scrollLeft
        )}px`;
        input.style.top = `${String(
            targetRect.top + targetRect.height / 2 - canvasRect.top + options.canvas.scrollTop
        )}px`;
        if (field.multiline && input instanceof HTMLTextAreaElement) {
            input.rows = Math.max(
                MIN_MULTILINE_ROWS,
                Math.min(MAX_MULTILINE_ROWS, field.value.split('\n').length + 1)
            );
        }

        let isDone = false;
        function finish(isCommit: boolean): void {
            if (isDone) {
                return;
            }
            isDone = true;
            active = undefined;
            const { value } = input;
            // Listeners first: removing a focused element fires `blur`, which would commit a cancel.
            input.removeEventListener('blur', onBlur);
            input.removeEventListener('keydown', onKeyDown);
            input.remove();
            if (isCommit) {
                field.write(value);
                options.onCommit();
            } else {
                options.render();
            }
        }

        function onBlur(): void {
            finish(true);
        }

        function onKeyDown(event: Event): void {
            // `input` is an input/textarea union, so the listener sees a plain `Event`.
            if (!(event instanceof KeyboardEvent)) {
                return;
            }
            // The canvas listens for shortcuts (delete, arrows, undo); typing must not reach it.
            event.stopPropagation();
            if (event.key === 'Escape') {
                event.preventDefault();
                finish(false);
                return;
            }
            if (event.key !== 'Enter') {
                return;
            }
            // A multi-line field commits only with the modifier; a plain Enter inserts a line break.
            if (field.multiline && !event.ctrlKey && !event.metaKey) {
                return;
            }
            event.preventDefault();
            finish(true);
        }

        active = {
            commit: () => {
                finish(true);
            },
        };
        input.addEventListener('blur', onBlur);
        input.addEventListener('keydown', onKeyDown);
        options.canvas.append(input);

        globalThis.setTimeout(() => {
            input.focus();
            if (!field.multiline) {
                // A label is short and usually replaced wholesale.
                input.select();
                return;
            }
            // Caret at the end: the reader clicked to append, not to replace the block.
            input.setSelectionRange(input.value.length, input.value.length);
        }, 0);
    }

    return {
        start,
        commitActive(): void {
            if (active !== undefined) {
                active.commit();
            }
        },
        hasActive: () => active !== undefined,
    };
}
