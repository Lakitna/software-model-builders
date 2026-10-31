/**
 * The "apply a preset" select both toolbars open.
 *
 * One implementation because the accessible name is a contract: `Use preset` is how every suite
 * finds this control, and it was written twice. It also owns the two behaviours the copies shared —
 * the placeholder option that represents "nothing picked yet", and resetting to it afterwards,
 * because the select is a command rather than a stored value.
 *
 * The picker knows nothing about presets beyond their names: choosing one is the app's business
 * (clone into the live model, or replace the whole model) and arrives as `onPick`.
 */

import { makeElement } from './ui';

/**
One entry of the list. An app passes its own presets; only the label is read here.
*/
export interface PresetPickerEntry {
    readonly name: string;
}

export interface PresetPickerOptions {
    readonly presets: readonly PresetPickerEntry[];
    readonly title: string;
    /**
    The empty option shown before anything is picked.
    */
    readonly placeholder: string;
    /**
    Accessible name. Defaults to `Use preset` — locators must use the name, never the tag, because a
    second `<select>` in the toolbar once broke six of them.
    */
    readonly ariaLabel?: string;
    /**
    Extra class, for an app whose sheet styles its own selects. Omitted by an app that styles
    `select` directly, so no rule starts applying where it did not before.
    */
    readonly className?: string;
    /**
    A preset was chosen, by index. Runs once per change; the select resets afterwards.
    */
    readonly onPick: (index: number) => void;
}

export function createPresetPicker(options: PresetPickerOptions): HTMLSelectElement {
    const select = document.createElement('select');
    if (options.className !== undefined) {
        select.className = options.className;
    }
    select.title = options.title;
    select.setAttribute('aria-label', options.ariaLabel ?? 'Use preset');
    select.append(makeElement('option', '', options.placeholder));
    for (const [index, preset] of options.presets.entries()) {
        select.append(makeElement('option', String(index), preset.name));
    }
    select.addEventListener('change', () => {
        const { value } = select;
        if (value === '') {
            return;
        }
        options.onPick(Number(value));
        // Back to the placeholder: the select is a command, not a stored value.
        select.value = '';
    });
    return select;
}
