/**
 * The shared toolbar composer.
 *
 * A toolbar is data-driven: each segment declares when it is visible, and each control registers a
 * `sync` closure that refreshes its enabled/checked state. `update()` only runs the registrations and
 * toggles segment visibility, so adding a control is a local change at its call site.
 *
 * This is the one implementation behind all three builders' toolbars. It knows segments, groups,
 * buttons, checks, dividers and syncs — nothing about layers, curves or regions.
 */

import { makeCheck, makeElement } from './ui';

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

export interface ToolbarComposerOptions {
    readonly element: HTMLElement;
    /**
    One `sync` closure per control; `update()` runs them.
    */
    readonly syncs?: (() => void)[];
}

export interface ToolbarComposer {
    /**
    A segment with the divider that hides with it.
    */
    segment(isVisible?: () => boolean): HTMLElement;
    group(parent: HTMLElement): HTMLElement;
    button(
        parent: HTMLElement,
        label: string,
        title: string,
        onClick: () => void,
        isEnabled?: () => boolean
    ): void;
    check(
        parent: HTMLElement,
        caption: string,
        isChecked: () => boolean,
        set: (isChecked: boolean) => void
    ): void;
    divider(parent: HTMLElement): HTMLElement;
    sync(update: () => void): void;
    /**
    Run every sync and hide the segments (and their dividers) whose `isVisible` is false.
    */
    update(): void;
}

/**
A grouped row of related controls inside a segment. It touches nothing from the composer, so it is
module-level.
*/
function group(parent: HTMLElement): HTMLElement {
    const element = makeElement('div', 'tool-group');
    parent.append(element);
    return element;
}

/**
A divider inside a segment or appended flat between controls.
*/
function divider(parent: HTMLElement): HTMLElement {
    const element = makeElement('div', 'tool-divider');
    parent.append(element);
    return element;
}

export function createToolbarComposer(options: ToolbarComposerOptions): ToolbarComposer {
    const { element: toolbarElement } = options;
    const segments: ToolbarSegment[] = [];
    const syncs: (() => void)[] = options.syncs ? [...options.syncs] : [];

    const segment = (isVisible: () => boolean = () => true): HTMLElement => {
        let segmentDivider: HTMLElement | undefined;
        if (segments.length > 0) {
            segmentDivider = makeElement('div', 'tool-divider');
            toolbarElement.append(segmentDivider);
        }
        const element = makeElement('div', 'tool-segment');
        toolbarElement.append(element);
        segments.push({ element, divider: segmentDivider, visible: isVisible });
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
        b.className = 'tool';
        parent.append(b);
        syncs.push(() => {
            b.disabled = !isEnabled();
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

    const sync = (update: () => void): void => {
        syncs.push(update);
    };

    const update = (): void => {
        for (const seg of segments) {
            const isVisible = seg.visible();
            seg.element.hidden = !isVisible;
            if (seg.divider !== undefined) {
                seg.divider.hidden = !isVisible;
            }
        }
        for (const run of syncs) {
            run();
        }
    };

    return { segment, group, button, check, divider, sync, update };
}
