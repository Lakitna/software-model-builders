/**
 * The pointer-gesture harness: one drag surface, one log, and `startGesture` wired exactly as the
 * apps wire it — pointerdown starts tracking, and the callback order is what the spec asserts.
 *
 * No globals and no test-only API: the log is the page's own output, and `#reset` clears it.
 */

import { type GestureState, startGesture } from '../../src/index';

import { applyChromeVariables } from './chrome';

applyChromeVariables();

const target = document.querySelector('#target');
const events = document.querySelector('#events');
const resetButton = document.querySelector('#reset');
if (
    !(target instanceof HTMLElement) ||
    !(events instanceof HTMLElement) ||
    !(resetButton instanceof HTMLElement)
) {
    throw new TypeError('the harness page is missing #target, #events or #reset');
}

const DRAG_THRESHOLD = 5;

/**
One line per callback, so the spec can assert both the values and their order.
*/
const record = (kind: string, state: GestureState): void => {
    const dx = String(Math.round(state.dx));
    const dy = String(Math.round(state.dy));
    events.textContent += `${kind} ${dx} ${dy} ${String(state.hasMoved)}\n`;
};

target.addEventListener('pointerdown', (event) => {
    startGesture(event, {
        threshold: DRAG_THRESHOLD,
        onMove: (state) => {
            record('move', state);
        },
        onEnd: (state) => {
            record('end', state);
        },
    });
});

resetButton.addEventListener('click', () => {
    events.textContent = '';
});
