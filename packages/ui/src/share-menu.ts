/**
 * The share control both shells use: the dropdown, plus the copy-link button inside it.
 *
 * Copying a link is always the same three steps — make the URL current, put it on the clipboard,
 * report the outcome on the button — so they live here. What "make the URL current" means stays in
 * the app: both builders flush their debounced hash write, which is a `urlSync.flush()` away.
 */

import { type DropdownMenu, createDropdownMenu } from './chrome';
import { flashButton } from './ui';

export interface ShareMenuOptions {
    readonly button: HTMLElement;
    readonly menu: HTMLElement;
    readonly copyButton: HTMLButtonElement;
    /**
    Runs before the clipboard write — the app flushes its pending URL write so the copied link is
    the current model, not the one from the last debounce tick.
    */
    prepare(): Promise<void>;
}

/**
 * Wire the share dropdown and its copy button. The menu closes after a copy attempt either way:
 * the button itself reports success or failure, so leaving it open only hides the page.
 */
export function createShareMenu(options: ShareMenuOptions): DropdownMenu {
    const dropdown = createDropdownMenu({
        button: options.button,
        menu: options.menu,
        wrapperSelector: '.share-wrap',
    });

    options.copyButton.addEventListener('click', () => {
        void (async () => {
            await options.prepare();
            try {
                await navigator.clipboard.writeText(globalThis.location.href);
                flashButton(options.copyButton, 'Copied!');
            } catch {
                flashButton(options.copyButton, 'Copy failed');
            }
            dropdown.setOpen(false);
        })();
    });

    return dropdown;
}
