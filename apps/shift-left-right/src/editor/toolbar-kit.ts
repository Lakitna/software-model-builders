/**
 * The toolbar's widget plumbing.
 *
 * The toolbar is data-driven: each segment declares when it is visible, and each control registers
 * a `sync` closure that refreshes its enabled/checked/value state. `updateToolbar` only runs the
 * registrations, so adding a control is a local change at its call site.
 *
 * Moved verbatim out of `editor.ts`; the registries arrive as options so the editor keeps owning
 * them (`updateToolbar` iterates the same arrays).
 */

import { makeCheck, makeElement } from '@repo/ui';

/**
One segment of the toolbar, with the divider that hides with it.
*/
interface ToolbarSegment {
    readonly element: HTMLElement;
    /**
    Divider rendered before this segment (undefined for the first).
    */
    readonly divider: HTMLElement | undefined;
    visible(): boolean;
}

export interface ToolbarKitOptions {
    readonly element: HTMLElement;
    /**
    Segments in build order, appended to as the toolbar is built.
    */
    readonly segments: ToolbarSegment[];
    /**
    One `sync` closure per control, run by `updateToolbar`.
    */
    readonly syncs: (() => void)[];
}

interface RangeSpec {
    readonly caption: string;
    readonly title: string;
    readonly min: number;
    readonly max: number;
    readonly step: string;
    get(): number;
    setLive(value: number): void;
    commit(): void;
    enabled(): boolean;
}

export interface ToolbarKit {
    segment(isVisible?: () => boolean): HTMLElement;
    group(parent: HTMLElement): HTMLElement;
    button(
        parent: HTMLElement,
        label: string,
        title: string,
        onClick: () => void,
        isEnabled?: () => boolean
    ): void;
    range(parent: HTMLElement, spec: RangeSpec): void;
    check(
        parent: HTMLElement,
        caption: string,
        isChecked: () => boolean,
        set: (isChecked: boolean) => void
    ): void;
}

/**
A grouped row of related controls inside a segment. It touches nothing from the factory, so it is
module-level.
*/
function group(parent: HTMLElement): HTMLElement {
    const element = makeElement('div', 'tool-group');
    parent.append(element);
    return element;
}

export function createToolbarKit(options: ToolbarKitOptions): ToolbarKit {
    const { element: toolbarElement, segments, syncs } = options;

    const segment = (isVisible: () => boolean = () => true): HTMLElement => {
        let divider: HTMLElement | undefined;
        if (segments.length > 0) {
            divider = makeElement('div', 'tool-divider');
            toolbarElement.append(divider);
        }
        const element = makeElement('div', 'tool-segment');
        toolbarElement.append(element);
        segments.push({ element, divider, visible: isVisible });
        return element;
    };

    const button = (
        parent: HTMLElement,
        label: string,
        title: string,
        onClick: () => void,
        isEnabled: () => boolean = () => true
    ): void => {
        const b = makeElement('button', { label, title, onClick });
        b.type = 'button';
        parent.append(b);
        syncs.push(() => {
            b.disabled = !isEnabled();
        });
    };

    const range = (parent: HTMLElement, spec: RangeSpec): void => {
        const wrap = makeElement('label', 'tool-range');
        const span = makeElement('span');
        span.textContent = spec.caption;
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(spec.min);
        input.max = String(spec.max);
        input.step = spec.step;
        input.title = spec.title;
        input.addEventListener('input', () => {
            spec.setLive(Number(input.value));
        });
        input.addEventListener('change', () => {
            spec.commit();
        });
        wrap.append(span, input);
        parent.append(wrap);
        syncs.push(() => {
            input.value = String(spec.get());
            input.disabled = !spec.enabled();
        });
    };

    /**
    A toolbar checkbox: `makeCheck` owns the label/input pair and the registered sync keeps the
    input's checked state in step with the model.
    */
    const check = (
        parent: HTMLElement,
        caption: string,
        isChecked: () => boolean,
        set: (isChecked: boolean) => void
    ): void => {
        const { label, input } = makeCheck(caption, set);
        parent.append(label);
        syncs.push(() => {
            input.checked = isChecked();
        });
    };

    return { segment, group, button, range, check };
}
