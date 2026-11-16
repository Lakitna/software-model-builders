/**
 * The chrome harness: the two dropdowns a builder shell owns, wired through `createDropdownMenu`,
 * `dismissMenusOnOutsidePointer` and `createShareMenu`.
 *
 * The style menu's *contents* are the app's (ids, captions, swatches); what is shared — and what this
 * page exercises — is the disclosure behaviour and the copy-link dance. The clipboard is stubbed so
 * a rejection is reproducible without permissions.
 */

import {
    type DropdownMenu,
    createDropdownMenu,
    createShareMenu,
    dismissMenusOnOutsidePointer,
} from '../../src/index';

import { applyChromeVariables } from './chrome';
import { required } from './dom';

applyChromeVariables();

const events = required(
    '#events',
    (element): element is HTMLElement => element instanceof HTMLElement
);
const failCopy = required(
    '#fail-copy',
    (element): element is HTMLInputElement => element instanceof HTMLInputElement
);
const copyButton = required(
    '#btn-copy-link',
    (element): element is HTMLButtonElement => element instanceof HTMLButtonElement
);

const log = (line: string): void => {
    events.textContent += `${line}\n`;
};

/**
The two labels `flashButton` writes. They expire on a 1200 ms timer, so a spec that polls the
button's text can miss one; the observer reports them as they are written, through `log()`, whose
line does not expire. Only these two are logged: the restore writes `Copy link` (and so does the
`#reset` handler), which must never reach `#events` — the harness's reset assertion expects it to
end empty.

Each mutation record is read for *its own* new text rather than the button's current text, so a
label overwritten in a later task (a `flashButton` timer left over from an earlier test) cannot
erase the report of the label that was written.
*/
const FLASH_LABELS = new Set(['Copied!', 'Copy failed']);

new MutationObserver((records) => {
    for (const record of records) {
        const text =
            record.type === 'characterData'
                ? (record.target.textContent ?? '')
                : [...record.addedNodes].map((node) => node.textContent).join('');
        if (FLASH_LABELS.has(text)) {
            log(`label:${text}`);
        }
    }
}).observe(copyButton, { characterData: true, childList: true, subtree: true });

/**
A clipboard that reports instead of writing: the real one needs a permission this page does not ask
for, and the point is what the button does with either answer.
*/
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
        writeText: async (text: string): Promise<void> => {
            log(`write ${text}`);
            // Yield a microtask, as the real clipboard does before it answers.
            await Promise.resolve();
            if (failCopy.checked) {
                throw new Error('clipboard denied');
            }
        },
    },
});

const styleMenu = createDropdownMenu({
    button: required(
        '#btn-style',
        (element): element is HTMLElement => element instanceof HTMLElement
    ),
    menu: required(
        '#style-menu',
        (element): element is HTMLElement => element instanceof HTMLElement
    ),
    wrapperSelector: '.style-wrap',
});

const shareMenu = createShareMenu({
    button: required(
        '#btn-share',
        (element): element is HTMLElement => element instanceof HTMLElement
    ),
    menu: required(
        '#share-menu',
        (element): element is HTMLElement => element instanceof HTMLElement
    ),
    copyButton,
    // Stands in for the app's debounced hash write: it must land before the clipboard is touched.
    prepare: async (): Promise<void> => {
        log('prepare');
        await Promise.resolve();
    },
});

const menus: readonly DropdownMenu[] = [styleMenu, shareMenu];
dismissMenusOnOutsidePointer(menus);

required(
    '#reset',
    (element): element is HTMLElement => element instanceof HTMLElement
).addEventListener('click', () => {
    for (const menu of menus) {
        menu.setOpen(false);
    }
    copyButton.disabled = false;
    copyButton.textContent = 'Copy link';
    failCopy.checked = false;
    events.textContent = '';
});
