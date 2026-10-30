/**
 * The inline-text editor's harness: ONE scrollable canvas, the texts it owns, and a log of what the
 * editor did to them.
 *
 * A package GUI suite exists to prove a *component*'s contract, so this page deliberately has no app
 * shell, no toolbar and no model: `write` stores a string, and the two counters the page shows
 * (`commit`, `render`) plus the canvas's own keydown count are the only things the spec reads. The
 * texts and the canvas chrome live in `inline.html`; there are no globals and no test-only API.
 *
 * The canvas mirrors an app's: `position: relative` (the editor's containing block), padding like the
 * pyramid's `#pyramid-container`, and content bigger than the box so a test can prove the editor's
 * `scrollLeft`/`scrollTop` compensation.
 */

import { type InlineTextField, createInlineTextEditor } from '../../src/index';

import { applyChromeVariables } from './chrome';

applyChromeVariables();

interface Field {
    text: string;
    multiline: boolean;
}

/**
Two fields is the whole vocabulary the editor has: one single line and one multi-line. `BOOT_FIELDS` is
also what the reset control restores.
*/
const BOOT_FIELDS: readonly (readonly [string, Field])[] = [
    ['label', { text: 'Single application', multiline: false }],
    ['notes', { text: 'First line\nSecond line', multiline: true }],
];

const fields = new Map<string, Field>(BOOT_FIELDS);

const counters = { commit: 0, render: 0, keys: 0 };

/**
One element the page must provide, narrowed once here so the helpers below need no guards of their
own — a narrowing done at the top level is not visible inside a callback.
*/
function required<T extends Element>(
    selector: string,
    isExpected: (element: Element) => element is T
): T {
    const element = document.querySelector(selector);
    if (element === null || !isExpected(element)) {
        throw new TypeError(`the harness page has no ${selector}`);
    }
    return element;
}

const canvas = required(
    '#canvas',
    (element): element is HTMLElement => element instanceof HTMLElement
);
const sheet = required(
    '#sheet',
    (element): element is SVGSVGElement => element instanceof SVGSVGElement
);
const events = required(
    '#events',
    (element): element is HTMLElement => element instanceof HTMLElement
);
const resetButton = required(
    '#reset',
    (element): element is HTMLElement => element instanceof HTMLElement
);

/**
What an app renders from the stored value. Newlines are the editor's to report and the app's to draw.
*/
function textFor(field: Field): string {
    return field.text.replaceAll('\n', ' / ');
}

function paint(): void {
    for (const element of sheet.querySelectorAll<SVGElement>('[data-field]')) {
        const field = fields.get(element.dataset.field ?? '');
        if (field !== undefined) {
            element.textContent = textFor(field);
        }
    }
}

const log = (): void => {
    events.textContent = `commit:${String(counters.commit)} render:${String(counters.render)} keys:${String(counters.keys)}`;
};

function resolve(element: SVGElement): InlineTextField | undefined {
    const field = fields.get(element.dataset.field ?? '');
    if (field === undefined) {
        return undefined;
    }
    return {
        value: field.text,
        multiline: field.multiline,
        write: (next) => {
            field.text = next;
        },
    };
}

const editor = createInlineTextEditor({
    canvas,
    resolve,
    // Asked for by a cancel: repaint and count it, so a spec can tell a cancel from a commit.
    render: () => {
        counters.render += 1;
        paint();
        log();
    },
    onCommit: () => {
        counters.commit += 1;
        paint();
        log();
    },
});

// The app's job: hit-test a press to a `data-edit-field` element and hand it to the editor.
sheet.addEventListener('pointerdown', (event) => {
    const { target } = event;
    if (!(target instanceof SVGElement)) {
        return;
    }
    const hit = target.closest('[data-field]');
    if (hit instanceof SVGElement) {
        editor.start(hit);
    }
});

// The canvas listens for shortcuts (delete, arrows, undo) in the apps; typing must never reach it.
canvas.addEventListener('keydown', () => {
    counters.keys += 1;
    log();
});

paint();
log();

/**
Put the page back to its boot state **without a reload**: the spec opens one page for the whole file
and resets it between tests, because a browser context per test is the expensive part of a component
suite.
*/
resetButton.addEventListener('click', () => {
    // Commit rather than cancel, so a reset never leaves an editor open over a rebuilt fixture.
    editor.commitActive();
    for (const [name, field] of BOOT_FIELDS) {
        fields.set(name, { ...field });
    }
    canvas.scrollLeft = 0;
    canvas.scrollTop = 0;
    counters.commit = 0;
    counters.render = 0;
    counters.keys = 0;
    paint();
    log();
});
