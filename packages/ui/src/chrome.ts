/**
 * The chrome every builder shares: a toolbar dropdown and its dismissal behaviour. The style menu
 * and the share menu in the two apps were the same code — toggle `hidden`, mirror `aria-expanded`,
 * close when a pointer lands outside the wrapper — with only their contents differing. That
 * difference stays in the app: it supplies the entries (id, caption, already-resolved swatch
 * colors) and what selecting one does.
 */

/**
A dropdown and the wrapper element that counts as "inside" for dismissal.
*/
export interface MenuTrigger {
    readonly button: HTMLElement;
    readonly menu: HTMLElement;
    /**
    Selector of the element around the trigger; a pointerdown outside it closes the menu.
    */
    readonly wrapperSelector: string;
}

export interface DropdownMenu extends MenuTrigger {
    isOpen(): boolean;
    setOpen(isOpen: boolean): void;
}

/**
Wire a trigger button to its menu: click toggles it and `aria-expanded` follows. The menu starts
closed by whatever `hidden` state the markup shipped.
*/
export function createDropdownMenu(trigger: MenuTrigger): DropdownMenu {
    const menu: DropdownMenu = {
        button: trigger.button,
        menu: trigger.menu,
        wrapperSelector: trigger.wrapperSelector,
        isOpen: () => trigger.menu.hidden === false,
        setOpen(isOpen: boolean) {
            trigger.menu.hidden = !isOpen;
            trigger.button.setAttribute('aria-expanded', String(isOpen));
        },
    };
    trigger.button.addEventListener('click', () => {
        // `Boolean(…)`: the DOM types allow `boolean | "until-found"` for `hidden`; any truthy hidden
        // state (including "until-found") means "not visible yet", so the menu should open.
        menu.setOpen(Boolean(trigger.menu.hidden));
    });
    return menu;
}

/**
One document-level pointerdown handler for every registered menu: a pointer outside a menu's
wrapper closes it, and an open menu never survives a click elsewhere on the page.
*/
export function dismissMenusOnOutsidePointer(menus: readonly DropdownMenu[]): void {
    document.addEventListener('pointerdown', (event: PointerEvent) => {
        const { target } = event;
        for (const menu of menus) {
            if (!menu.isOpen()) {
                continue;
            }
            const isInside =
                target instanceof Element && target.closest(menu.wrapperSelector) !== null;
            if (!isInside) {
                menu.setOpen(false);
            }
        }
    });
}

/**
One entry of a dropdown. The app resolves everything that depends on the active style or the
current theme — the shared code only lays the rows out and reports clicks.
*/
export interface MenuEntry {
    readonly id: string;
    readonly name: string;
    /**
    Colors shown as chips before the name; an empty list omits the chip row.
    */
    readonly swatches: readonly string[];
}

/**
Rebuild a menu's rows from scratch, mark `activeId`, and report the clicked entry's id. Rebuilding
from `textContent = ''` is what keeps style and theme changes in sync — the swatches are theme
dependent, so there is nothing worth patching in place.
*/
export function renderMenuEntries(
    menu: HTMLElement,
    entries: readonly MenuEntry[],
    activeId: string,
    onSelect: (id: string) => void
): void {
    menu.textContent = '';
    for (const entry of entries) {
        const button = document.createElement('button');
        button.type = 'button';
        if (entry.id === activeId) {
            button.classList.add('active');
        }
        if (entry.swatches.length > 0) {
            const swatches = document.createElement('span');
            swatches.className = 'style-swatches';
            for (const color of entry.swatches) {
                const swatch = document.createElement('span');
                swatch.className = 'style-swatch';
                swatch.style.background = color;
                swatches.append(swatch);
            }
            button.append(swatches);
        }
        const name = document.createElement('span');
        name.textContent = entry.name;
        button.append(name);
        button.addEventListener('click', () => {
            onSelect(entry.id);
        });
        menu.append(button);
    }
}
