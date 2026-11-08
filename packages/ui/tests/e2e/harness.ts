/**
 * The component harness: ONE colour picker and nothing else.
 *
 * A package GUI suite exists to prove a *component*'s contract, so this page deliberately has no app
 * shell, no toolbar and no canvas — just the picker, a fixed style's fill data and a log of the
 * callbacks it made. Tests drive it exactly like a user (click, drag, type) and read the DOM back;
 * there are no globals and no test-only API.
 *
 * Two invariants, both learned in the app suites:
 * - the chrome custom properties must exist, because the popover's sizes, borders and track gradients
 *   come from the chrome sheets and would otherwise resolve to nothing. The apps write them per style
 *   (`applyChromeVars`); here they are the fixed light theme in `./chrome.ts`, which is what makes the
 *   assertions deterministic.
 * - no fonts are loaded, so nothing here (or in the spec) may assert on text width.
 *
 * The fixture's state is one object rather than a set of module-level `let`s: the suites' convention
 * (and `unicorn/no-top-level-assignment-in-function`) is that state a function reassigns lives inside
 * a factory — a fixture object keeps that spirit without a factory.
 */

import { type PatternName, type StyleFills, fillChipsFor, isPatternName } from '@repo/styles';

import { type ColorPicker, type ColorPickerFills, createColorPicker } from '../../src/index';
import { applyChromeVariables } from './chrome';

applyChromeVariables();

/**
A style with a coloured hatch AND a gradient, so all three fill tabs have something real to show.
*/
const STYLE_FILLS: StyleFills = {
    mode: 'pattern',
    patterns: [{ name: 'diag45', color: '#b3455a' }, { name: 'cross' }],
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'], angle: 90 }],
    patternSpacing: 10,
    patternStroke: 2,
    patternOpacity: 0.75,
};

interface Fixture {
    color: string;
    colorCustom?: boolean;
    fillPattern?: PatternName;
    patternColor?: string;
    patternScale?: number;
    gradientColors?: string[];
    gradientAngle?: number;
}

/**
The colour the page boots with, so the reset control can put the fixture back.
*/
const INITIAL_COLOUR = '#3366cc';

const shape: Fixture = { color: INITIAL_COLOUR };

/**
The fill menu's state, kept the way an app keeps it on its model — plus the two callback counters the
page shows and the spec reads.
*/
const state: {
    value: string;
    stop: number;
    input: number;
    change: number;
} = { value: '', stop: 0, input: 0, change: 0 };

const events = document.querySelector('#events');
const log = (): void => {
    if (events !== null) {
        events.textContent = `input:${String(state.input)} change:${String(state.change)}`;
    }
};

const stopsOf = (): readonly string[] =>
    shape.gradientColors ?? STYLE_FILLS.gradients?.[0]?.stops ?? [shape.color, shape.color];

const chips = () =>
    fillChipsFor({
        fills: STYLE_FILLS,
        shape,
        color: shape.color,
        index: 0,
        ink: '#000000',
    });

const fills: ColorPickerFills = {
    get value() {
        return state.value;
    },
    get chips() {
        return chips();
    },
    select(next, colour) {
        state.value = next;
        shape.color = colour;
        const patternName = next.startsWith('pat:') ? next.slice('pat:'.length) : undefined;
        if (patternName !== undefined && isPatternName(patternName)) {
            shape.fillPattern = patternName;
            shape.patternColor = colour;
            delete shape.colorCustom;
        } else if (next.startsWith('grad:')) {
            shape.gradientColors = [...stopsOf()];
            delete shape.colorCustom;
        } else if (next === '') {
            delete shape.colorCustom;
            delete shape.fillPattern;
            delete shape.gradientColors;
        } else {
            shape.colorCustom = true;
            delete shape.fillPattern;
            delete shape.gradientColors;
        }
        return chips();
    },
    selectStop(index) {
        // The picker owns "the stop being edited"; this harness keeps one gradient, so it only has to
        // remember the index (an app writes the colour onto that stop).
        state.stop = index;
    },
    pattern: {
        setScale(scale) {
            shape.patternScale = scale;
            return chips();
        },
    },
    gradient: {
        setAngle(angle) {
            shape.gradientAngle = angle;
            return chips();
        },
        addStop() {
            if (stopsOf().length < 8) {
                shape.gradientColors = [...stopsOf(), '#123456'];
            }
            return chips();
        },
        removeStop() {
            if (stopsOf().length > 2) {
                shape.gradientColors = stopsOf().slice(0, -1);
            }
            return chips();
        },
    },
};

function create(): ColorPicker {
    return createColorPicker({
        ariaLabel: 'Layer colour',
        value: shape.color,
        alpha: { min: 0.05, max: 1, read: () => 1 },
        presets: [{ color: '#ff9a9e', label: 'Preset one' }],
        fills,
        // The apps' own editable fields are outside this harness; one element stands in for them so
        // the "a press on an editable target closes without committing" rule can still be proven.
        isEditableTarget: (target) =>
            target instanceof Element && target.closest('#editable') !== null,
        onInput: () => {
            state.input += 1;
            log();
        },
        onChange: () => {
            state.change += 1;
            log();
        },
    });
}

/**
The fixture's boot state. `shape` and `state` are mutated in place, so a reset has to undo each
field rather than swap an object.
*/
function resetFixture(): void {
    shape.color = INITIAL_COLOUR;
    delete shape.colorCustom;
    delete shape.fillPattern;
    delete shape.patternColor;
    delete shape.patternScale;
    delete shape.gradientColors;
    delete shape.gradientAngle;
    state.value = '';
    state.stop = 0;
    state.input = 0;
    state.change = 0;
}

/**
The picker, behind one reference the reset control can replace — a module-level `let` assigned inside
a function would trip `unicorn/no-top-level-assignment-in-function`, which is why the fixture keeps a
holder object (see the header).
*/
const view: { picker: ColorPicker } = { picker: create() };

const host = document.querySelector('#host');
const resetButton = document.querySelector('#reset');

host?.append(view.picker.element);
log();

/**
Put the page back to its boot state **without a reload**: the spec opens one page for the whole file
and resets it between tests, because a browser context per test is the expensive part of a component
suite. Recents are the one thing this cannot clear — they are module state in `presets.ts` — so no
test may assume the recent row starts empty.
*/
resetButton?.addEventListener('click', () => {
    view.picker.destroy();
    // An open picker dismissed by this press commits on the NEXT task (`dismiss` defers it so the
    // press can still reach an app's inline editor). Reset on the task after that, or the commit lands
    // on a fixture that was just zeroed.
    globalThis.setTimeout(() => {
        resetFixture();
        // The stored model tab is the only thing the picker persists; a reset starts from the default.
        localStorage.clear();
        view.picker = create();
        host?.append(view.picker.element);
        log();
    }, 0);
});
