/**
 * Keys as data.
 *
 * Every builder hand-rolled the same small things around its own keys: the typing guard, the modal
 * guard, "preventDefault only when something happened", and "stop at the first match". Declaring the
 * bindings lets one dispatcher own those rules, so a builder only states *which* key does *what*.
 *
 * `bindKeymap` returns the handler the shell calls from its own key listener, which is why the
 * typing and dialog guards stay here instead of being repeated per builder.
 */

export interface KeyBinding<TEditor> {
    /**
    `KeyboardEvent.key` values this binding answers to.
    */
    readonly keys: readonly string[];
    /**
    Extra guard; the binding is skipped when this returns false.
    */
    when?(editor: TEditor): boolean;
    /**
    Return `false` to decline and let the next binding try; `true` or nothing consumes the key.
    */
    run(editor: TEditor, event: KeyboardEvent): boolean | undefined;
}

/**
Identity helper: declares a keymap with the editor type inferred from its bindings.
*/
export function defineKeymap<TEditor>(
    bindings: readonly KeyBinding<TEditor>[]
): readonly KeyBinding<TEditor>[] {
    return bindings;
}

/**
Whether the event comes from somewhere that owns typing: a field, an editable region, or an open
dialog. The shell applies the same guard before it hands an event over; the duplication is
deliberate, so a keymap used on its own cannot swallow a keystroke meant for a field.
*/
function isTypingTarget(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable ||
            target.closest('dialog[open]') !== null)
    );
}

/**
A keydown handler for one builder's keymap. Consumes the first binding whose `keys` match and whose
`when` passes; `preventDefault()` follows consumption unless the binding declined by returning
`false`. Returns whether a key was handled.
*/
export function bindKeymap<TEditor>(
    keymap: readonly KeyBinding<TEditor>[] | undefined,
    getEditor: () => TEditor
): (event: KeyboardEvent) => boolean {
    const bindings = keymap ?? [];
    return (event: KeyboardEvent): boolean => {
        if (isTypingTarget(event.target)) {
            return false;
        }
        for (const binding of bindings) {
            if (!binding.keys.includes(event.key)) {
                continue;
            }
            const editor = getEditor();
            if (binding.when !== undefined && !binding.when(editor)) {
                continue;
            }
            const isDeclined = binding.run(editor, event) === false;
            if (isDeclined) {
                return false;
            }
            event.preventDefault();
            return true;
        }
        return false;
    };
}
