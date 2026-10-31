/**
 * The preset row and the session-only "recently used" row.
 *
 * Recents are deliberately module-level and in memory only: one list is what a person means by
 * "recent", every picker on the page should show it, and nothing here touches `localStorage` — the
 * picker's own stored state is its model tab (`model.ts`).
 */

import type { PresetSwatch } from '@repo/styles';

const RECENT_LIMIT = 8;

const recentColours: string[] = [];

/**
Record a committed colour at the head of the shared recent list, de-duplicated and capped.
*/
export function rememberRecent(colour: string): readonly string[] {
    const index = recentColours.indexOf(colour);
    if (index !== -1) {
        recentColours.splice(index, 1);
    }
    recentColours.unshift(colour);
    recentColours.splice(RECENT_LIMIT);
    return recentColours;
}

export interface PresetRow {
    /**
    The presets group. The assembly appends it next to the recents wrapper.
    */
    readonly presets: HTMLElement;
    readonly recentsWrap: HTMLElement;
    /**
    Rebuild both rows from the given presets and the shared recent list.
    */
    render(next: readonly PresetSwatch[]): void;
}

/**
One clickable preset. A preset is a starting point, not a decision: picking one never commits, so the
popover stays open and the colour can be explored from there.
*/
function swatchButton(
    colour: string,
    label: string,
    onPick: (colour: string) => void
): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-preset';
    button.style.backgroundColor = colour;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
        onPick(colour);
    });
    return button;
}

export function createPresetRow(onPick: (colour: string) => void): PresetRow {
    const presetsRow = document.createElement('div');
    presetsRow.className = 'color-presets';
    presetsRow.setAttribute('role', 'group');
    presetsRow.setAttribute('aria-label', 'Preset colours');

    const recentLabel = document.createElement('span');
    recentLabel.className = 'color-recent-label';
    recentLabel.textContent = 'Recently used';
    const recentsRow = document.createElement('div');
    recentsRow.className = 'color-presets';
    recentsRow.setAttribute('role', 'group');
    recentsRow.setAttribute('aria-label', 'Recently used');
    const recentsWrap = document.createElement('div');
    recentsWrap.className = 'color-recents';
    recentsWrap.hidden = true;
    recentsWrap.append(recentLabel, recentsRow);

    return {
        presets: presetsRow,
        recentsWrap,
        render(next) {
            presetsRow.textContent = '';
            for (const preset of next) {
                presetsRow.append(swatchButton(preset.color, preset.label, onPick));
            }
            presetsRow.hidden = next.length === 0;

            recentsRow.textContent = '';
            for (const colour of recentColours) {
                recentsRow.append(swatchButton(colour, `Recently used ${colour}`, onPick));
            }
            recentsWrap.hidden = recentColours.length === 0;
        },
    };
}
